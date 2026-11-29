"""A small perspective renderer, PIL only.

Taken from the renderer behind the JADEL and ZELab sign-in films (JADELFootball/docs/scene/r3d.py)
and adapted for an open-air scene with a sky:

  * the camera can shift its picture up or down (`shift`), so the horizon sits where the layout
    wants it without flattening the view of the ground;
  * faces are lit by a warm key light over a cool ambient, and fade into the colour of the air
    with distance (`fog`), so far things sit back by themselves;
  * a plain face is one filled polygon (fast); only painted faces are warped;
  * the caller decides the drawing order, object by object (see world.py).

Quads carry world-space corners in TL, TR, BR, BL order as seen from outside, so a texture maps
with its top-left on TL. Everything is drawn at 2x and downsampled, so every edge is antialiased.
"""
import math
from PIL import Image, ImageDraw, ImageFilter, ImageChops

SS = 2

def sub(a, b): return (a[0]-b[0], a[1]-b[1], a[2]-b[2])
def add(a, b): return (a[0]+b[0], a[1]+b[1], a[2]+b[2])
def mul(a, s): return (a[0]*s, a[1]*s, a[2]*s)
def dot(a, b): return a[0]*b[0] + a[1]*b[1] + a[2]*b[2]
def cross(a, b): return (a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0])
def norm(a):
    l = math.sqrt(dot(a, a)) or 1.0
    return (a[0]/l, a[1]/l, a[2]/l)
def roty(p, deg):
    r = math.radians(deg); c, s = math.cos(r), math.sin(r)
    return (p[0]*c + p[2]*s, p[1], -p[0]*s + p[2]*c)
def mix(a, b, k): return tuple(a[i] + (b[i]-a[i])*k for i in range(len(a)))


class Camera:
    def __init__(self, target, dist, az, el, fov, W, H, shift=0.0):
        a, e = math.radians(az), math.radians(el)
        self.eye = add(target, (dist*math.sin(a)*math.cos(e), dist*math.sin(e), dist*math.cos(a)*math.cos(e)))
        self.fwd = norm(sub(target, self.eye))
        self.right = norm(cross(self.fwd, (0, 1, 0)))
        self.up = cross(self.right, self.fwd)
        self.W, self.H = W*SS, H*SS
        self.f = (self.H/2) / math.tan(math.radians(fov)/2)
        self.cx, self.cy = self.W/2, self.H/2 + shift*self.H
        self.el = e
    def project(self, p):
        d = sub(p, self.eye)
        z = dot(d, self.fwd)
        return (self.cx + self.f*dot(d, self.right)/z, self.cy - self.f*dot(d, self.up)/z, z)
    def depth(self, p):
        return dot(sub(p, self.eye), self.fwd)
    def horizon(self):
        """The row of the horizon, in canvas pixels."""
        return self.cy - self.f*math.tan(self.el)
    def row_depth(self, y):
        """How far away the ground is on canvas row y (below the horizon)."""
        dy = -math.sin(self.el)*self.f + math.cos(self.el)*(self.cy - y)
        if dy >= -1e-6: return 1e9
        return self.eye[1] / -dy * self.f
    def flat(self):
        """Forward and right, along the ground."""
        f = norm((self.fwd[0], 0, self.fwd[2]))
        return f, self.right


def _solve(M, b):
    n = len(b)
    for i in range(n):
        p = max(range(i, n), key=lambda r: abs(M[r][i]))
        M[i], M[p] = M[p], M[i]; b[i], b[p] = b[p], b[i]
        for r in range(i+1, n):
            f = M[r][i]/M[i][i]
            for c in range(i, n): M[r][c] -= f*M[i][c]
            b[r] -= f*b[i]
    x = [0.0]*n
    for i in range(n-1, -1, -1):
        x[i] = (b[i] - sum(M[i][c]*x[c] for c in range(i+1, n))) / M[i][i]
    return x

def _coeffs(dst, src):
    M, b = [], []
    for (dx, dy), (sx, sy) in zip(dst, src):
        M.append([dx, dy, 1, 0, 0, 0, -dx*sx, -dy*sx]); b.append(sx)
        M.append([0, 0, 0, dx, dy, 1, -dx*sy, -dy*sy]); b.append(sy)
    return _solve(M, b)


class Quad:
    def __init__(self, corners, tex=None, color=None, twosided=False, shade=None, bias=0.0):
        # shade: a fixed brightness (something that gives its own light). bias: drawn as if this much nearer.
        self.c = corners; self.tex = tex; self.color = color
        self.twosided = twosided; self.shade = shade; self.bias = bias
        tl, tr, br, bl = corners
        self.n = norm(cross(sub(bl, tl), sub(tr, tl)))
        self.center = mul(add(add(tl, tr), add(br, bl)), 0.25)


def box_quads(W, H, D, tex, pos=(0, 0, 0), yaw=0, y0=0, skip=(), shade=None):
    """A box standing on y0: W along x, D along z. tex maps a face name to a colour or an image."""
    w, d = W/2, D/2
    F = {
        "front":  [(-w, H, d), (w, H, d), (w, 0, d), (-w, 0, d)],
        "back":   [(w, H, -d), (-w, H, -d), (-w, 0, -d), (w, 0, -d)],
        "right":  [(w, H, d), (w, H, -d), (w, 0, -d), (w, 0, d)],
        "left":   [(-w, H, -d), (-w, H, d), (-w, 0, d), (-w, 0, -d)],
        "top":    [(-w, H, -d), (w, H, -d), (w, H, d), (-w, H, d)],
        "bottom": [(-w, 0, d), (w, 0, d), (w, 0, -d), (-w, 0, -d)],
    }
    out = []
    for k, cs in F.items():
        if k in skip or k not in tex: continue
        cs = [add(roty((p[0], p[1]+y0, p[2]), yaw), pos) for p in cs]
        t = tex[k]
        out.append(Quad(cs, tex=t if isinstance(t, Image.Image) else None,
                        color=None if isinstance(t, Image.Image) else t, shade=shade))
    return out


def transform(quads, pos=(0, 0, 0), yaw=0):
    """Place a finished set of quads somewhere else in the scene."""
    out = []
    for q in quads:
        cs = [add(roty(p, yaw), pos) for p in q.c]
        out.append(Quad(cs, tex=q.tex, color=q.color, twosided=q.twosided, shade=q.shade, bias=q.bias))
    return out


class Light:
    """A warm key over a cool ambient, and air that takes colour with distance."""
    def __init__(self, direction, ambient=0.6, key=(1.08, 0.98, 0.84), fill=(0.86, 0.96, 1.0),
                 fog_colour=(180, 130, 90), fog_start=3000.0, fog_length=14000.0, fog_max=0.9):
        self.L = norm(direction); self.ambient = ambient; self.key = key; self.fill = fill
        self.fog_colour = fog_colour; self.fog_start = fog_start; self.fog_length = fog_length; self.fog_max = fog_max
    def fog(self, depth):
        if depth <= self.fog_start: return 0.0
        return self.fog_max * (1 - math.exp(-(depth - self.fog_start) / self.fog_length))
    def shade(self, q):
        if q.shade is not None: return (q.shade, q.shade, q.shade)
        n = q.n
        d = dot(n, self.L)
        if q.twosided: d = abs(d)
        d = max(0.0, d)
        a = self.ambient
        return tuple(a*self.fill[i] + (1.06 - a)*d*self.key[i] for i in range(3))


def ops(quads, cam, light):
    """Turn quads into drawing steps, far to near: ('poly', points, colour) or ('img', image, (x, y))."""
    vis = []
    for q in quads:
        if not q.twosided and dot(q.n, sub(cam.eye, q.center)) <= 0: continue
        pr = [cam.project(p) for p in q.c]
        if any(p[2] <= 1 for p in pr): continue
        if max(p[0] for p in pr) < 0 or min(p[0] for p in pr) > cam.W or max(p[1] for p in pr) < 0 or min(p[1] for p in pr) > cam.H: continue
        depth = sum(p[2] for p in pr) / 4
        vis.append((depth - q.bias, depth, q, pr))
    vis.sort(key=lambda t: -t[0])
    out = []
    for _, depth, q, pr in vis:
        s = light.shade(q)
        k = light.fog(depth)
        fc = light.fog_colour
        if q.tex is None:
            col = tuple(max(0, min(255, int((q.color[i]*s[i])*(1-k) + fc[i]*k))) for i in range(3))
            out.append(("poly", [(p[0], p[1]) for p in pr], col + (255,)))
            continue
        xs = [p[0] for p in pr]; ys = [p[1] for p in pr]
        x0, y0 = max(int(math.floor(min(xs))) - 2, -4), max(int(math.floor(min(ys))) - 2, -4)
        x1, y1 = min(int(math.ceil(max(xs))) + 2, cam.W + 4), min(int(math.ceil(max(ys))) + 2, cam.H + 4)
        bw, bh = x1-x0, y1-y0
        if bw <= 1 or bh <= 1: continue
        dst = [(p[0]-x0, p[1]-y0) for p in pr]
        src = q.tex.convert("RGBA")
        sw, sh_ = src.size
        warped = src.transform((bw, bh), Image.PERSPECTIVE, _coeffs(dst, [(0, 0), (sw, 0), (sw, sh_), (0, sh_)]), Image.BICUBIC)
        r, g, b, a = warped.split()
        ch = []
        for i, c in enumerate((r, g, b)):
            ch.append(c.point(lambda v, i=i: max(0, min(255, int((v*s[i])*(1-k) + fc[i]*k)))))
        mask = Image.new("L", (bw, bh), 0)
        ImageDraw.Draw(mask).polygon(dst, fill=255)
        a = ImageChops.multiply(a, mask)
        out.append(("img", Image.merge("RGBA", (ch[0], ch[1], ch[2], a)), (x0, y0)))
    return out


def paint(canvas, draw, steps):
    for s in steps:
        if s[0] == "poly": draw.polygon(s[1], fill=s[2])
        else: canvas.alpha_composite(s[1], (max(s[2][0], 0), max(s[2][1], 0)), (max(-s[2][0], 0), max(-s[2][1], 0)))


def _hull(points):
    pts = sorted(set((round(x, 2), round(y, 2)) for x, y in points))
    if len(pts) <= 2: return pts
    def cr(o, a, b): return (a[0]-o[0])*(b[1]-o[1]) - (a[1]-o[1])*(b[0]-o[0])
    lower, upper = [], []
    for p in pts:
        while len(lower) >= 2 and cr(lower[-2], lower[-1], p) <= 0: lower.pop()
        lower.append(p)
    for p in reversed(pts):
        while len(upper) >= 2 and cr(upper[-2], upper[-1], p) <= 0: upper.pop()
        upper.append(p)
    return lower[:-1] + upper[:-1]


def shadows(cam, specs, toward_light, colour=(18, 30, 30), reach=6.0):
    """Soft shadows on the ground for a list of boxes: (xmin, xmax, zmin, zmax, height, pos, yaw, strength).

    Worked out at half size (a shadow has no edges worth keeping) and scaled back up.
    """
    SL = norm(toward_light)
    w, h = cam.W // 2, cam.H // 2
    long_ = Image.new("L", (w, h), 0); ld = ImageDraw.Draw(long_)
    foot = Image.new("L", (w, h), 0); fd = ImageDraw.Draw(foot)
    for (xmin, xmax, zmin, zmax, hh, pos, yaw, strength) in specs:
        pts, ok = [], True
        for p in [(x, y, z) for x in (xmin, xmax) for z in (zmin, zmax) for y in (0, hh)]:
            wp = add(roty(p, yaw), pos)
            t = min(wp[1] / max(SL[1], 1e-3), hh * reach)
            pr = cam.project((wp[0] - SL[0]*t, 0.0, wp[2] - SL[2]*t))
            if pr[2] <= 1: ok = False; break
            pts.append((pr[0]/2, pr[1]/2))
        if not ok: continue
        hull = _hull(pts)
        if len(hull) >= 3: ld.polygon(hull, fill=int(120*strength))
        base = []
        for (x, z) in ((xmin-3, zmin-3), (xmax+3, zmin-3), (xmax+3, zmax+3), (xmin-3, zmax+3)):
            pr = cam.project(add(roty((x, 0, z), yaw), pos))
            base.append((pr[0]/2, pr[1]/2))
        fd.polygon(base, fill=int(170*strength))
    long_ = long_.filter(ImageFilter.GaussianBlur(3.0*SS))
    foot = foot.filter(ImageFilter.GaussianBlur(1.6*SS))
    both = ImageChops.lighter(long_, foot).resize((cam.W, cam.H), Image.BILINEAR)
    layer = Image.new("RGBA", (cam.W, cam.H), colour + (0,))
    layer.putalpha(both)
    return layer
