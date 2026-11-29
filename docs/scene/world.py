"""The staff sign-in scene for Go Away Tours & Travel, rendered as a looping film.

The same method as the JADEL and ZELab sign-in worlds and the same small renderer (r3d.py):
a low-poly world, drawn frame by frame with PIL, saved as an animated WebP.

The story is the company's own world on one evening at the foot of Kilimanjaro:
  * Kilimanjaro on the horizon with its snow, the sun going down over a turquoise bay,
    dhows under sail, palms on the shore, the first stars;
  * a tented camp with a fire and guests round it; the small office hut with the company sign
    and a safari vehicle parked beside it;
  * a second vehicle, roof up and guests looking out, coming home along the track;
  * elephants walking in file across the plain, giraffes at an acacia, zebra at the waterhole;
  * a hot air balloon drifting, a bush plane crossing high up, birds going to roost.

    python3 docs/scene/world.py --preview landscape          one frame, to look at
    python3 docs/scene/world.py --preview portrait --t 0.6
    python3 docs/scene/world.py --loop landscape             the full loop
    python3 docs/scene/world.py --loop portrait

Writes into public/scene/: landscape.webp + landscape-poster.webp, portrait.webp + portrait-poster.webp
(previews go to docs/scene/preview/ unless --out says otherwise). See README.md beside this file.

Everything periodic divides the loop exactly, so it joins without a seam.
Units: a grown-up is ~146 tall. X runs left to right, Z comes toward the camera, Y is up.
"""

import math, os, sys, argparse, time, random
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageChops

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import r3d
from r3d import add, sub, mul, norm, cross, dot, mix

OUT = os.path.normpath(os.path.join(HERE, "..", "..", "public", "scene"))
TAU = 2 * math.pi
SERIF = "/System/Library/Fonts/Supplemental/Georgia Bold.ttf"
SANS = "/System/Library/Fonts/Supplemental/Arial Bold.ttf"
serif = lambda size: ImageFont.truetype(SERIF, size)
sans = lambda size: ImageFont.truetype(SANS, size)

# ── colour: the brand leads (deep teal, sun gold, ivory), the land is dry grass at dusk ──
NIGHT, DEEP, TEAL, LAGOON = (3, 26, 26), (6, 43, 43), (1, 89, 90), (31, 138, 133)
SAND, PAPER, SUN, EMBER = (243, 234, 219), (251, 247, 240), (232, 162, 60), (210, 98, 44)
BODY = (6, 112, 112)             # the brand teal as paint in evening light
GROUND = (104, 98, 60)
GRASS = ((118, 108, 62), (92, 94, 58), (128, 114, 66), (84, 90, 58), (110, 102, 60))
GREEN = (70, 96, 60)
TRACK, RUT, YARD = (158, 128, 88), (126, 100, 70), (140, 118, 80)
TRUNK, LEAF, LEAF_D = (74, 54, 40), (86, 112, 58), (62, 90, 52)
BUSH, TUFT, ROCK = (78, 98, 56), (168, 146, 84), (122, 112, 104)
CANVAS, CANVAS_D, KHAKI = (236, 224, 200), (196, 180, 150), (164, 144, 104)
THATCH, THATCH_D, WALL = (156, 124, 76), (118, 92, 58), (238, 226, 206)
WOOD, WOOD_D, DARK = (112, 80, 54), (70, 50, 36), (26, 30, 32)
ELE, ELE_D, IVORY = (126, 118, 114), (100, 94, 92), (244, 236, 216)
GIR, GIR_L, GIR_P = (222, 178, 104), (236, 208, 150), (136, 86, 46)
ZEB, ZEB_K = (232, 226, 212), (36, 34, 36)
SKIN, SKIN2 = (120, 82, 58), (88, 58, 42)
LAMP, FLAME, FLAME2 = (255, 232, 176), (255, 150, 44), (255, 214, 110)
GLASS = (32, 58, 64)
PALM, PALM_D, PALM_T = (66, 120, 74), (44, 92, 62), (132, 104, 76)
SEA_NEAR, SEA_FAR, BEACH = (24, 150, 146), (238, 190, 120), (226, 204, 160)
POOL_NEAR, POOL_FAR = (40, 112, 112), (242, 190, 118)
HAZE = (206, 150, 98)
DUST, DUST_D = (196, 166, 122), (176, 146, 106)
SHIRTS = ((214, 96, 60), (238, 228, 206), (232, 162, 60), (60, 132, 128), (176, 190, 150))


# ── solids ──────────────────────────────────────────────────────────────────
def uni(c):
    return {k: c for k in ("front", "back", "right", "left", "top", "bottom")}


def lbox(L, H, Wd, col, x=0, y=0, z=0, yaw=0, tex=None, shade=None, skip=("bottom",), bias=0.0):
    """A box in an object's own space: L along x (forward), Wd along z, standing on y."""
    t = uni(col)
    if tex: t.update(tex)
    q = r3d.box_quads(L, H, Wd, t, pos=(x, 0, z), yaw=yaw, y0=y, skip=skip, shade=shade)
    if bias:
        for f_ in q: f_.bias = bias
    return q


def face(pts, col, centre, tex=None, twosided=False, shade=None, bias=0.0):
    """A flat face (three or four corners), turned to look away from `centre`."""
    if len(pts) == 3: pts = [pts[0], pts[1], pts[2], pts[2]]
    q = r3d.Quad(pts, color=None if tex else col, tex=tex, twosided=twosided, shade=shade, bias=bias)
    if not twosided and dot(q.n, sub(q.center, centre)) < 0:
        q = r3d.Quad([pts[1], pts[0], pts[3], pts[2]], color=None if tex else col, tex=tex, shade=shade, bias=bias)
    return q


def beam(a, b, w, d, col, taper=1.0, tex=None, shade=None, bias=0.0):
    """A bar from a to b. For a bar lying down, w is its height and d its breadth; tex paints the two broad sides."""
    ax = norm(sub(b, a))
    ref = (0, 0, 1) if abs(ax[2]) < 0.9 else (1, 0, 0)
    s1 = norm(cross(ax, ref)); s2 = cross(ax, s1)
    def ring(p, k):
        return [add(p, add(mul(s1, i * w / 2 * k), mul(s2, j * d / 2 * k))) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    A, B = ring(a, 1.0), ring(b, taper)
    c = mul(add(a, b), 0.5)
    q = []
    for i in range(4):
        j = (i + 1) % 4
        side_tex = tex if (tex is not None and i in (0, 2)) else None
        q.append(face([B[i], B[j], A[j], A[i]], col, c, tex=side_tex, shade=shade, bias=bias))
    q.append(face([A[0], A[1], A[2], A[3]], col, c, shade=shade, bias=bias))
    q.append(face([B[0], B[1], B[2], B[3]], col, c, shade=shade, bias=bias))
    return q


def lathe(profile, n, colour, turn=0.0):
    """A turned shape about the y axis: profile is (radius, y) pairs, bottom to top; colour(i, j) picks each facet."""
    q = []
    for j in range(len(profile) - 1):
        (r0, y0), (r1, y1) = profile[j], profile[j + 1]
        c = (0, (y0 + y1) / 2, 0)
        for i in range(n):
            a0, a1 = TAU * i / n + turn, TAU * (i + 1) / n + turn
            pts = [(r1 * math.cos(a0), y1, r1 * math.sin(a0)), (r1 * math.cos(a1), y1, r1 * math.sin(a1)),
                   (r0 * math.cos(a1), y0, r0 * math.sin(a1)), (r0 * math.cos(a0), y0, r0 * math.sin(a0))]
            q.append(face(pts, colour(i, j), c))
    return q


def heading(dx, dz):
    """The yaw that turns an object's forward (+x) to face along (dx, dz)."""
    return math.degrees(math.atan2(-dz, dx))


def wave(t, cycles, phase=0.0):
    """A sine that fits the loop a whole number of times."""
    return math.sin(TAU * (t * cycles + phase))


# ── painted panels ──────────────────────────────────────────────────────────
def spaced(d, xy, text, fnt, fill, gap):
    """Letter-spaced capitals, centred on xy."""
    w = sum(d.textlength(ch, font=fnt) for ch in text) + gap * (len(text) - 1)
    x = xy[0] - w / 2
    for ch in text:
        d.text((x, xy[1]), ch, font=fnt, fill=fill, anchor="lm")
        x += d.textlength(ch, font=fnt) + gap


def panel_body(w=1720, h=340):
    """The vehicle's side: brand teal, the company name, a gold line, the wheel arches."""
    im = Image.new("RGBA", (w, h), BODY + (255,))
    d = ImageDraw.Draw(im)
    d.rectangle([0, h - 84, w, h - 66], fill=SUN + (255,))
    d.rectangle([0, h - 58, w, h - 52], fill=PAPER + (255,))
    for cx in (320, 1400):
        d.ellipse([cx - 196, h - 176, cx + 196, h + 216], fill=(16, 26, 28, 255))
    d.text((860, 104), "GO AWAY", font=serif(150), fill=PAPER + (255,), anchor="mm")
    spaced(d, (860, 214), "TOURS & TRAVEL", sans(54), SUN + (255,), 14)
    d.line([(0, 3), (w, 3)], fill=(0, 70, 72, 255), width=6)
    return im


def panel_cabin(w=1200, h=380):
    """The cabin: three windows in teal pillars."""
    im = Image.new("RGBA", (w, h), BODY + (255,))
    d = ImageDraw.Draw(im)
    for x0, x1 in ((40, 400), (440, 800), (840, 1160)):
        d.rounded_rectangle([x0, 44, x1, 318], radius=26, fill=GLASS + (255,))
        d.polygon([(x0 + 40, 318), (x0 + 150, 44), (x0 + 230, 44), (x0 + 120, 318)], fill=(52, 86, 92, 255))
    return im


def panel_sign(w=1080, h=820):
    """The company sign: the real logo on brand teal, the trade underneath in gold."""
    im = Image.new("RGBA", (w, h), TEAL + (255,))
    d = ImageDraw.Draw(im)
    d.rectangle([18, 18, w - 19, h - 19], outline=(255, 255, 255, 110), width=6)
    logo = Image.open(os.path.join(HERE, "logo-white.png")).convert("RGBA")
    logo = logo.crop(logo.getbbox())
    lh = int(h * 0.66); lw = int(logo.width * lh / logo.height)
    if lw > w - 120: lw = w - 120; lh = int(logo.height * lw / logo.width)
    im.alpha_composite(logo.resize((lw, lh), Image.LANCZOS), ((w - lw) // 2, 56))
    spaced(d, (w / 2, h - 122), "TOURS & TRAVEL", sans(84), SUN + (255,), 20)
    return im


def panel_hut_front(w=1040, h=340):
    im = Image.new("RGBA", (w, h), WALL + (255,))
    d = ImageDraw.Draw(im)
    d.rectangle([0, h - 96, w, h], fill=TEAL + (255,))
    d.rectangle([0, h - 104, w, h - 96], fill=SUN + (255,))
    d.rectangle([430, 70, 610, h], fill=(255, 214, 140, 255))                       # the open door, lit
    d.rectangle([430, 70, 610, h], outline=(92, 64, 44, 255), width=10)
    for x0 in (110, 730):
        d.rectangle([x0, 96, x0 + 200, 226], fill=(255, 226, 164, 255))
        d.rectangle([x0, 96, x0 + 200, 226], outline=(92, 64, 44, 255), width=10)
        d.line([(x0 + 100, 96), (x0 + 100, 226)], fill=(92, 64, 44, 255), width=8)
    return im


def panel_hut_side(w=720, h=340):
    im = Image.new("RGBA", (w, h), WALL + (255,))
    d = ImageDraw.Draw(im)
    d.rectangle([0, h - 96, w, h], fill=TEAL + (255,))
    d.rectangle([0, h - 104, w, h - 96], fill=SUN + (255,))
    d.rectangle([250, 96, 470, 226], fill=(255, 226, 164, 255))
    d.rectangle([250, 96, 470, 226], outline=(92, 64, 44, 255), width=10)
    return im


def panel_zebra(w=600, h=256, seed=1):
    rnd = random.Random(seed)
    im = Image.new("RGBA", (w, h), ZEB + (255,))
    d = ImageDraw.Draw(im)
    x = -20
    while x < w + 40:
        bw = rnd.randint(26, 40); lean = rnd.randint(-34, 10)
        d.polygon([(x, 0), (x + bw, 0), (x + bw + lean, h), (x + lean, h)], fill=ZEB_K + (255,))
        x += bw + rnd.randint(30, 44)
    return im


def panel_giraffe(w=480, h=300, seed=2):
    rnd = random.Random(seed)
    im = Image.new("RGBA", (w, h), GIR_L + (255,))
    d = ImageDraw.Draw(im)
    step = 62
    for gy in range(-step, h + step, step):
        for gx in range(-step, w + step, step):
            ox, oy = gx + rnd.randint(-8, 8) + (step // 2 if (gy // step) % 2 else 0), gy + rnd.randint(-8, 8)
            s = rnd.randint(40, 50)
            pts = [(ox + rnd.randint(-5, 5), oy + rnd.randint(-5, 5)), (ox + s, oy + rnd.randint(-6, 6)),
                   (ox + s + rnd.randint(-6, 6), oy + s), (ox + rnd.randint(-6, 6), oy + s + rnd.randint(-5, 5))]
            d.polygon(pts, fill=GIR_P + (255,))
    return im


def panel_balloon_band(w=256, h=64):
    im = Image.new("RGBA", (w, h), SUN + (255,))
    return im


TEX = {}


def textures():
    if not TEX:
        TEX.update(body=panel_body(), cabin=panel_cabin(), sign=panel_sign(), hut_front=panel_hut_front(),
                   hut_side=panel_hut_side(), zebra=panel_zebra(), zebra2=panel_zebra(seed=5),
                   giraffe=panel_giraffe(), giraffe2=panel_giraffe(seed=9))
    return TEX


# ── the things in the world, each built in its own space (forward is +x) ────
def person(shirt, legs=KHAKI, skin=SKIN, k=1.0, phase=None, hat=None, sit=False, raise_arm=0.0, hair=DARK):
    q = []
    sw = math.sin(TAU * phase) * 15 * k if phase is not None else 0
    if sit:
        seat = 44 * k
        q += lbox(34 * k, seat - 4 * k, 34 * k, WOOD_D, -4 * k, 0, 0)
        for s in (-1, 1):
            q += lbox(46 * k, 16 * k, 18 * k, legs, 22 * k, seat, s * 11 * k)
            q += lbox(16 * k, seat, 18 * k, legs, 40 * k, 0, s * 11 * k)
        base = seat + 4 * k
    else:
        q += lbox(18 * k, 56 * k, 20 * k, legs, sw, 0, -11 * k)
        q += lbox(18 * k, 56 * k, 20 * k, legs, -sw, 0, 11 * k)
        q += lbox(26 * k, 20 * k, 44 * k, legs, 0, 44 * k, 0)
        base = 62 * k
    q += lbox(34 * k, 54 * k, 42 * k, shirt, 0, base, 0)
    q += lbox(12 * k, 44 * k, 12 * k, skin, -sw * 0.8, base + 8 * k, -27 * k)
    if raise_arm > 0:
        a = math.radians(30 + 110 * raise_arm)
        sh_ = (4 * k, base + 48 * k, 27 * k)
        q += beam(sh_, (sh_[0] + 44 * k * math.sin(a), sh_[1] - 44 * k * math.cos(a), sh_[2]), 12 * k, 12 * k, skin)
    else:
        q += lbox(12 * k, 44 * k, 12 * k, skin, sw * 0.8, base + 8 * k, 27 * k)
    q += lbox(26 * k, 26 * k, 26 * k, skin, 0, base + 56 * k, 0)
    if hat:
        q += lbox(46 * k, 5 * k, 46 * k, hat, 0, base + 80 * k, 0)
        q += lbox(28 * k, 13 * k, 28 * k, hat, 0, base + 85 * k, 0)
    else:
        q += lbox(28 * k, 8 * k, 28 * k, hair, 0, base + 80 * k, 0)
    return q


def elephant(k=1.0, ph=0.0, ear=0.0, trunk=0.0):
    q = []
    L, HB, WD, LEG = 250 * k, 150 * k, 132 * k, 112 * k
    s, c = math.sin(TAU * ph), math.cos(TAU * ph)
    for lx, lz, sg in ((82, 40, 1), (82, -40, -1), (-82, 40, -1), (-82, -40, 1)):
        q += beam((lx * k, LEG + 14 * k, lz * k), (lx * k + sg * s * 34 * k, max(0.0, sg * c) * 12 * k, lz * k), 52 * k, 52 * k, ELE_D)
    q += lbox(L, HB, WD, ELE, 0, LEG, 0)
    q += lbox(L * 0.62, 22 * k, WD * 0.8, ELE, -6 * k, LEG + HB, 0)
    hx, hy = L / 2 + 34 * k, LEG + 52 * k
    q += lbox(92 * k, 118 * k, 104 * k, ELE, hx, hy, 0)
    q += lbox(60 * k, 24 * k, 80 * k, ELE, hx - 8 * k, hy + 118 * k, 0)
    for sd in (1, -1):
        a = math.radians(26 + 34 * ear)
        hinge = (hx - 30 * k, hy + 60 * k, sd * 54 * k)
        tip = (hinge[0] - 96 * k * math.cos(a), hinge[1] - 8 * k, hinge[2] + sd * 96 * k * math.sin(a))
        q += beam(hinge, tip, 116 * k, 12 * k, ELE_D)
        q += beam((hx + 38 * k, hy + 28 * k, sd * 30 * k), (hx + 96 * k, hy + 2 * k, sd * 40 * k), 12 * k, 12 * k, IVORY, taper=0.5)
    p = (hx + 46 * k, hy + 50 * k, 0)
    ang = math.radians(-6 + 10 * trunk)
    for i, ln in enumerate((62, 54, 44)):
        ang += math.radians((5 + 16 * trunk) * (i + 0.3))
        nx = (p[0] + ln * k * math.sin(ang), p[1] - ln * k * math.cos(ang), 0)
        q += beam(p, nx, (34 - 7 * i) * k, (34 - 7 * i) * k, ELE)
        p = nx
    q += beam((-L / 2, LEG + HB - 18 * k, 0), (-L / 2 - 16 * k, LEG + 36 * k, 0), 9 * k, 9 * k, ELE_D)
    return q


def giraffe(k=1.0, neck=0.0, tail=0.0, ph=None, tex="giraffe"):
    """neck: 0 reaches up into the tree, 1 lowers it forward."""
    T = textures()[tex]
    q = []
    LEG = 208 * k
    sw = math.sin(TAU * ph) * 30 * k if ph is not None else 0
    for lx, lz, sg in ((68, 20, 1), (68, -20, -1), (-70, 20, -1), (-70, -20, 1)):
        q += beam((lx * k, LEG + 20 * k, lz * k), (lx * k + sg * sw, 0, lz * k), 30 * k, 28 * k, GIR_L, taper=0.6)
    q += beam((-98 * k, LEG + 48 * k, 0), (98 * k, LEG + 80 * k, 0), 104 * k, 72 * k, GIR, tex=T)
    th = math.radians(14 + 46 * neck)
    base = (86 * k, LEG + 104 * k, 0)
    ln = 250 * k
    end = (base[0] + ln * math.sin(th), base[1] + ln * math.cos(th), 0)
    q += beam((base[0] - 8 * k, base[1] - 34 * k, 0), end, 56 * k, 44 * k, GIR, taper=0.58, tex=T)
    q += beam((base[0] - 30 * k, base[1] + 6 * k, 0), (end[0] - 20 * k, end[1] - 6 * k, 0), 9 * k, 12 * k, GIR_P)       # mane
    ph_ = math.radians(8 + 34 * neck)
    h0 = (end[0] - 10 * k, end[1] + 8 * k, 0)
    h1 = (h0[0] + 84 * k * math.cos(ph_), h0[1] - 84 * k * math.sin(ph_), 0)
    q += beam(h0, h1, 38 * k, 34 * k, GIR_L, taper=0.6)
    for sd in (1, -1):
        q += beam((h0[0] + 6 * k, h0[1] + 12 * k, sd * 9 * k), (h0[0] + 2 * k, h0[1] + 40 * k, sd * 10 * k), 7 * k, 7 * k, GIR_P)
        q += beam((h0[0] - 4 * k, h0[1] + 8 * k, sd * 14 * k), (h0[0] - 12 * k, h0[1] + 14 * k, sd * 40 * k), 12 * k, 6 * k, GIR_L)
    t0 = (-100 * k, LEG + 92 * k, 0)
    t1 = (-112 * k - 26 * k * abs(tail), LEG - 6 * k, 22 * k * tail)
    q += beam(t0, t1, 8 * k, 8 * k, GIR)
    q += lbox(12 * k, 26 * k, 12 * k, GIR_P, t1[0], t1[1] - 24 * k, t1[2])
    return q


def zebra(k=1.0, graze=1.0, tail=0.0, ph=None, tex="zebra"):
    T = textures()[tex]
    q = []
    LEG = 84 * k
    sw = math.sin(TAU * ph) * 20 * k if ph is not None else 0
    for lx, lz, sg in ((54, 17, 1), (54, -17, -1), (-56, 17, -1), (-56, -17, 1)):
        q += beam((lx * k, LEG + 8 * k, lz * k), (lx * k + sg * sw, 9 * k, lz * k), 19 * k, 19 * k, ZEB, taper=0.8)
        q += lbox(18 * k, 10 * k, 18 * k, ZEB_K, lx * k + sg * sw, 0, lz * k)
    q += lbox(152 * k, 66 * k, 56 * k, ZEB, 0, LEG, 0, tex={"front": T, "back": T})
    th = math.radians(34 + 82 * graze)
    base = (62 * k, LEG + 46 * k, 0)
    ln = 84 * k
    end = (base[0] + ln * math.sin(th), base[1] + ln * math.cos(th), 0)
    q += beam((base[0] - 6 * k, base[1] - 8 * k, 0), end, 42 * k, 34 * k, ZEB, taper=0.78, tex=T)
    hd = th + math.radians(24 - 14 * graze)
    h1 = (end[0] + 56 * k * math.sin(hd), end[1] + 56 * k * math.cos(hd), 0)
    q += beam(end, h1, 30 * k, 28 * k, ZEB, taper=0.72)
    q += beam(mul(add(end, mul(h1, 3)), 0.25), add(h1, mul(sub(h1, end), 0.14)), 23 * k, 22 * k, ZEB_K)             # muzzle
    up = (-math.cos(th), math.sin(th), 0)                                                                                # the top of the neck
    q += beam(add(base, mul(up, 22 * k)), add(end, mul(up, 20 * k)), 8 * k, 10 * k, ZEB_K)                               # mane
    for sd in (1, -1):
        q += beam(add(end, mul(up, 10 * k)), add(add(end, mul(up, 30 * k)), (0, 0, sd * 12 * k)), 9 * k, 5 * k, ZEB)
    t0 = (-76 * k, LEG + 56 * k, 0)
    t1 = (-88 * k - 14 * k * abs(tail), LEG + 4 * k, 18 * k * tail)
    q += beam(t0, t1, 7 * k, 7 * k, ZEB_K)
    return q


def acacia(h, spread, rnd):
    """An umbrella thorn: a leaning trunk, a fork, flat pads of leaf."""
    q = []
    top = (h * rnd.uniform(-0.14, 0.14), h * 0.56, rnd.uniform(-12, 12))
    q += beam((0, 0, 0), top, h * 0.09, h * 0.09, TRUNK, taper=0.68)
    tips = []
    n = rnd.choice((2, 3, 3))
    a0 = rnd.uniform(0, TAU)
    for i in range(n):
        a = a0 + TAU * i / n + rnd.uniform(-0.4, 0.4)
        r_ = spread * rnd.uniform(0.26, 0.4)
        tip = (top[0] + r_ * math.cos(a), h * rnd.uniform(0.86, 0.96), top[2] + r_ * math.sin(a) * 0.8)
        q += beam(top, tip, h * 0.05, h * 0.05, TRUNK, taper=0.6)
        tips.append(tip)
    for (px, py, pz) in tips:
        w = spread * rnd.uniform(0.5, 0.68)
        q += lbox(w, h * 0.075, w * 0.74, LEAF_D, px, py - h * 0.02, pz, yaw=rnd.uniform(-22, 22), skip=())
        q += lbox(w * 0.6, h * 0.06, w * 0.5, LEAF, px + rnd.uniform(-20, 20), py + h * 0.055, pz, yaw=rnd.uniform(-22, 22))
    q += lbox(spread * 0.84, h * 0.075, spread * 0.62, LEAF, top[0], h * 0.99, top[2], yaw=rnd.uniform(-15, 15), skip=())
    q += lbox(spread * 0.5, h * 0.06, spread * 0.38, (100, 124, 62), top[0] + rnd.uniform(-20, 20), h * 1.065, top[2], yaw=rnd.uniform(-15, 15))
    return q


def palm(h, rnd, lean=0.25, sway=0.0):
    q = []
    p = (0.0, 0.0, 0.0)
    for i in range(4):
        nx = (p[0] + h / 4 * lean * (i + 0.5) * 0.6, p[1] + h / 4, p[2])
        q += beam(p, nx, h * 0.055 * (1 - 0.13 * i), h * 0.055 * (1 - 0.13 * i), PALM_T)
        p = nx
    for i in range(8):
        a = TAU * i / 8 + rnd.uniform(-0.2, 0.2)
        dr = 1 + 0.08 * sway * math.cos(a)
        mid = (p[0] + math.cos(a) * h * 0.2 * dr, p[1] + h * (0.08 + 0.015 * sway * math.sin(a * 2)), p[2] + math.sin(a) * h * 0.2)
        tip = (p[0] + math.cos(a) * h * 0.42 * dr, p[1] - h * (0.12 - 0.03 * sway * math.sin(a)), p[2] + math.sin(a) * h * 0.42)
        q += beam(p, mid, h * 0.022, h * 0.085, PALM)
        q += beam(mid, tip, h * 0.018, h * 0.075, PALM_D, taper=0.35)
    q += lbox(h * 0.07, h * 0.05, h * 0.07, (150, 110, 60), p[0], p[1] - h * 0.05, p[2])
    return q


def bush(rnd, s=1.0):
    w = rnd.uniform(70, 130) * s
    q = lbox(w, w * 0.5, w * 0.8, BUSH, 0, 0, 0, yaw=rnd.uniform(0, 90))
    q += lbox(w * 0.6, w * 0.34, w * 0.5, LEAF, rnd.uniform(-10, 10), w * 0.44, rnd.uniform(-10, 10), yaw=rnd.uniform(0, 90))
    return q


def tuft(rnd):
    q = []
    for _ in range(rnd.randint(2, 4)):
        q += lbox(rnd.uniform(8, 14), rnd.uniform(22, 46), rnd.uniform(8, 14), rnd.choice((TUFT, (150, 132, 78), (186, 160, 92))),
                  rnd.uniform(-20, 20), 0, rnd.uniform(-14, 14), yaw=rnd.uniform(0, 60))
    return q


def rocks(rnd, s=1.0):
    q = []
    for i in range(rnd.randint(2, 4)):
        w = rnd.uniform(50, 120) * s
        q += lbox(w, w * rnd.uniform(0.4, 0.8), w * rnd.uniform(0.6, 1.0), mix(ROCK, (92, 86, 82), rnd.random()),
                  rnd.uniform(-70, 70) * s, 0, rnd.uniform(-40, 40) * s, yaw=rnd.uniform(0, 90))
    return q


def termite(rnd):
    h = rnd.uniform(90, 150)
    q = beam((0, 0, 0), (rnd.uniform(-10, 10), h, 0), h * 0.5, h * 0.45, (150, 96, 64), taper=0.3)
    q += beam((h * 0.2, 0, 10), (h * 0.24, h * 0.5, 6), h * 0.3, h * 0.28, (138, 88, 58), taper=0.3)
    return q


def tent(W=250, D=310, wall=72, ridge=190, glow=1.0):
    """A safari tent: canvas walls, a pitched roof with the ridge running back, the doorway lit from inside."""
    q = lbox(W, wall, D, CANVAS_D, 0, 0, 0, skip=("bottom", "top"))
    ov, e = 22, wall - 6
    c = (0, wall, 0)
    A, B = (-W / 2 - ov, e, -D / 2 - ov), (-W / 2 - ov, e, D / 2 + ov)
    C, E = (W / 2 + ov, e, D / 2 + ov), (W / 2 + ov, e, -D / 2 - ov)
    R0, R1 = (0, ridge, -D / 2 - ov), (0, ridge, D / 2 + ov)
    q.append(face([R0, R1, B, A], CANVAS, c))
    q.append(face([R1, R0, E, C], CANVAS, c))
    for z in (D / 2, -D / 2):
        q.append(face([(0, ridge - 10, z), (W / 2, wall - 2, z), (-W / 2, wall - 2, z)], CANVAS_D, c))
    z = D / 2 + 2
    warm = (255, 208, 132)
    q.append(face([(-44, 132, z), (44, 132, z), (44, 0, z), (-44, 0, z)], warm, c, shade=glow, bias=30))
    q.append(face([(-44, 132, z + 1), (-12, 132, z + 1), (-44, 30, z + 1)], CANVAS, c, bias=34))
    q.append(face([(44, 132, z + 1), (12, 132, z + 1), (44, 30, z + 1)], CANVAS, c, bias=34))
    for sx in (-1, 1):                                                              # the awning poles and its cloth
        q += beam((sx * (W / 2 + 4), 0, D / 2 + 96), (sx * (W / 2 + 4), 122, D / 2 + 96), 7, 7, WOOD)
    q.append(face([(-W / 2 - 12, e + 26, D / 2 + ov), (W / 2 + 12, e + 26, D / 2 + ov), (W / 2 + 12, 122, D / 2 + 104), (-W / 2 - 12, 122, D / 2 + 104)],
                  (214, 200, 172), (0, 0, D / 2 + 60), twosided=True))
    return q


def hut():
    """The office: ivory walls with a teal skirting, a thatched hipped roof, a small veranda."""
    T = textures()
    W, H, D = 520, 170, 350
    q = lbox(W, H, D, WALL, 0, 0, 0, tex={"front": T["hut_front"], "left": T["hut_side"], "right": T["hut_side"]}, skip=("bottom", "top"))
    ov, rh, rl = 62, 170, 120
    c = (0, H, 0)
    A, B = (-W / 2 - ov, H - 8, -D / 2 - ov), (-W / 2 - ov, H - 8, D / 2 + ov + 70)
    C, E = (W / 2 + ov, H - 8, D / 2 + ov + 70), (W / 2 + ov, H - 8, -D / 2 - ov)
    R0, R1 = (-rl, H + rh, 0), (rl, H + rh, 0)
    q.append(face([R0, R1, C, B], THATCH, c))
    q.append(face([R1, R0, A, E], THATCH, c))
    q.append(face([R0, B, A], THATCH_D, c))
    q.append(face([R1, E, C], THATCH_D, c))
    q += lbox(2 * rl + 40, 14, 34, THATCH_D, 0, H + rh - 6, 0)
    q += lbox(W + 60, 10, 96, WOOD, 0, 0, D / 2 + 62)                              # veranda floor
    for x in (-W / 2 - 14, -90, 90, W / 2 + 14):
        q += beam((x, 10, D / 2 + 104), (x, H - 4, D / 2 + 104), 10, 10, WOOD)
    return q


def signboard():
    T = textures()["sign"]
    q = []
    for x in (-150, 150):
        q += beam((x, 0, 0), (x, 300, 0), 12, 12, WOOD)
    q += lbox(350, 266, 12, TEAL, 0, 70, 6, tex={"front": T, "back": T}, bias=260)     # the board hangs in front of its posts
    q += lbox(380, 14, 30, THATCH_D, 0, 336, 6, bias=280)
    return q


def cruiser(guests=2, roof_up=True, lights=True):
    """A safari Land Cruiser in company colours, the roof popped for game viewing."""
    T = textures()
    q = []
    for wx in (-135, 135):
        for wz in (-74, 74):
            q += lbox(72, 72, 28, DARK, wx, 0, wz, bias=6 if wz > 0 else 0)
            q += lbox(30, 30, 30, (150, 150, 144), wx, 21, wz, bias=8 if wz > 0 else 0)
    q += lbox(430, 86, 160, BODY, 0, 38, 0, tex={"front": T["body"], "back": T["body"]})
    q += lbox(118, 30, 152, BODY, 154, 124, 0)                                      # bonnet
    q += lbox(300, 96, 156, BODY, -56, 124, 0, tex={"front": T["cabin"], "back": T["cabin"], "right": GLASS})
    q += lbox(310, 8, 162, PAPER, -56, 220, 0)                                      # roof rim
    if roof_up:
        for px in (-188, 68):
            for pz in (-70, 70):
                q += beam((px, 226, pz), (px, 286, pz), 7, 7, DARK)
        q += lbox(284, 10, 158, PAPER, -60, 284, 0, skip=())
        cols = (SHIRTS[0], SHIRTS[2], SHIRTS[1])
        for i in range(guests):
            gx = -150 + i * 112
            q += lbox(34, 26, 44, cols[i % 3], gx, 226, 12 - 24 * (i % 2))
            q += lbox(24, 24, 24, SKIN if i % 2 else SKIN2, gx + 2, 252, 12 - 24 * (i % 2))
            q += lbox(26, 7, 26, DARK if i % 2 else KHAKI, gx + 2, 276, 12 - 24 * (i % 2))
    else:
        q += lbox(284, 10, 158, PAPER, -60, 228, 0)
    q += lbox(18, 70, 70, DARK, -226, 76, 0)                                        # the spare wheel
    q += lbox(10, 40, 40, (150, 150, 144), -234, 91, 0)
    q += lbox(16, 26, 170, DARK, 222, 52, 0)                                        # bull bar
    q += beam((98, 124, 82), (98, 226, 82), 10, 10, DARK)                           # snorkel
    for sz in (-54, 54):
        q += lbox(8, 20, 30, LAMP, 217, 92, sz, shade=1.0 if lights else 0.7)
        q += lbox(6, 18, 22, (220, 60, 44), -217, 92, sz, shade=0.9 if lights else 0.6)
    return q


def balloon(turn=0.0):
    """Brand colours: teal and ivory gores, a gold belt, the basket hanging under the burner."""
    prof = [(34, 0), (120, 120), (214, 270), (262, 430), (240, 560), (160, 660), (50, 712)]
    def col(i, j):
        if j == 2: return SUN if i % 2 else (246, 190, 96)
        return (10, 118, 118) if i % 2 else PAPER
    q = lathe(prof, 12, col, turn=turn)
    q += lbox(64, 46, 64, WOOD, 0, -130, 0, skip=())
    q += lbox(70, 8, 70, WOOD_D, 0, -86, 0, skip=())
    for sx in (-1, 1):
        for sz in (-1, 1):
            q += beam((sx * 28, -84, sz * 28), (sx * 26, 4, sz * 26), 4, 4, DARK)
    return q


def bush_plane(prop=0.0):
    q = []
    q += beam((120, 0, 0), (-190, 14, 0), 50, 46, PAPER, taper=0.34)
    q += lbox(46, 40, 42, TEAL, 132, -20, 0, skip=())
    q += beam((40, 30, -290), (40, 30, 290), 10, 74, PAPER)
    q += beam((40, 30, -290), (40, 30, -210), 11, 76, TEAL)
    q += beam((40, 30, 210), (40, 30, 290), 11, 76, TEAL)
    q += beam((-176, 18, -96), (-176, 18, 96), 7, 44, PAPER)
    q += beam((-170, 16, 0), (-196, 96, 0), 52, 8, TEAL, taper=0.6)
    for sz in (-1, 1):
        q += beam((36, 26, sz * 120), (20, -18, sz * 22), 5, 5, DARK)               # wing struts
        q += lbox(26, 26, 10, DARK, 30, -52, sz * 44, skip=())                      # wheels
    return q


def bird(span, flap, col=(24, 34, 36)):
    up = flap * span * 0.34
    q = []
    for s in (1, -1):
        q.append(r3d.Quad([(span * 0.16, 0, 0), (span * 0.02, up, s * span / 2), (-span * 0.12, up, s * span / 2), (-span * 0.16, 0, 0)],
                          color=col, twosided=True, shade=1.0))
    q += beam((span * 0.2, 0, 0), (-span * 0.2, 0, 0), span * 0.06, span * 0.06, col, shade=1.0)
    return q


def dhow(roll=0.0):
    q = []
    q += beam((-160, 18, 0), (120, 18, 0), 48, 78, WOOD_D)
    q += beam((120, 18, 0), (226, 64, 0), 40, 60, WOOD_D, taper=0.25)
    q += lbox(70, 34, 74, WOOD, -128, 40, 0)
    q += lbox(280, 8, 70, WOOD, -10, 40, 0)
    q += beam((30, 40, 0), (58 + 20 * roll, 350, 0), 10, 10, WOOD)
    a, b = (190, 96, 10), (-110 + 30 * roll, 440, 10)
    q += beam(a, b, 8, 8, WOOD_D)
    q.append(r3d.Quad([b, a, (-176, 70, 10), (-176, 70, 10)], color=IVORY, twosided=True))
    q += lbox(22, 44, 26, SHIRTS[1], -120, 74, 0)
    q += lbox(18, 18, 18, SKIN2, -120, 118, 0)
    return q


def fire(t):
    """Logs, flames that never hold still, sparks going up."""
    q = []
    for a in (20, 80, 140):
        r = math.radians(a)
        q += beam((-46 * math.cos(r), 8, -46 * math.sin(r)), (46 * math.cos(r), 8, 46 * math.sin(r)), 14, 14, WOOD_D)
    for i, (dx, dz, base, cyc, ph) in enumerate(((0, 0, 70, 9, 0.0), (-16, 8, 46, 13, 0.3), (16, -6, 52, 11, 0.6), (4, 14, 34, 17, 0.1))):
        h = base * (0.72 + 0.28 * abs(wave(t, cyc, ph))) + 8 * wave(t, cyc * 2 + 1, ph)
        w = 30 - i * 3
        q += lbox(w, h, w, FLAME if i % 2 == 0 else EMBER, dx, 12, dz, yaw=45 * i, shade=1.0)
        q += lbox(w * 0.5, h * 0.6, w * 0.5, FLAME2, dx, 14, dz, yaw=45 * i + 20, shade=1.0, bias=4)
    for i in range(6):
        u = (t * (2 + i % 2) + i * 0.17) % 1.0
        q += lbox(5, 5, 5, FLAME2, 22 * math.sin(i * 2.1 + u * 5), 60 + u * 230, 16 * math.cos(i * 1.7 + u * 4), shade=max(0.2, 1.0 - u))
    return q


def lantern(h=150):
    q = beam((0, 0, 0), (0, h, 0), 7, 7, WOOD_D)
    q += lbox(22, 24, 22, LAMP, 0, h, 0, shade=1.0, skip=())
    q += lbox(28, 5, 28, DARK, 0, h + 24, 0)
    return q


def camp_table():
    q = lbox(120, 6, 70, WOOD, 0, 58, 0)
    for sx in (-52, 52):
        for sz in (-28, 28):
            q += beam((sx, 0, sz), (sx, 58, sz), 6, 6, WOOD_D)
    q += lbox(16, 22, 16, LAMP, 20, 64, 0, shade=1.0)
    q += lbox(14, 14, 14, (200, 90, 60), -26, 64, 10)
    return q


# ── the lie of the land ─────────────────────────────────────────────────────
FIRE = (300, 0, -60)
TENTS = (((-190, 0, -430), 24), ((290, 0, -640), 2), ((800, 0, -470), -26))
HUT, HUT_YAW = (1660, 0, -780), -20
SIGN, SIGN_YAW = (1210, 0, 130), -14
PARKED, PARKED_YAW = (1030, 0, -330), 14
POOL = (640, 0, -1650)
TREE = (-420, 0, -1900)                     # the giraffes' acacia
HERD_Z = -3300
# The sea: a bay with the near shore along the bottom and the western shore running out to the horizon,
# so the water goes all the way to the sunset.
SHORE = [(2380, -3700), (2800, -5000), (3700, -6800), (5200, -9200), (9000, -15000), (45850, -70000)]
BAY = [(2500, -2500), (3000, -2380), (3700, -2300), (4600, -2180), (6200, -2050), (60000, -1900),
       (120000, -70000)] + SHORE[::-1]


def herd_z(x):
    """The elephants' path: far out across the plain, then swinging nearer to pass on the landward side of the bay."""
    k = max(0.0, min(1.0, (x - 500) / 2300.0))
    return HERD_Z + 60 * math.sin(x / 900) + k * k * (3 - 2 * k) * 1780


def track_z(x):
    return 650 + 70 * math.sin(x / 760 + 0.5) + 36 * math.sin(x / 310 + 1.3)


def track_yaw(x, direction=1):
    dz = (track_z(x + 10) - track_z(x - 10)) / 20
    return heading(direction, direction * dz)


class Obj:
    """Something that is drawn whole, in its place among the others (far to near by its anchor)."""
    __slots__ = ("at", "quads", "depth", "steps")
    def __init__(self, at, quads):
        self.at = at; self.quads = quads; self.depth = 0.0; self.steps = None


def put(local, pos, yaw=0, at=None):
    return Obj(at or pos, r3d.transform(local, pos=pos, yaw=yaw))


def near_any(x, z, spots, r):
    return any((x - sx) ** 2 + (z - sz) ** 2 < r * r for sx, sz in spots)


def still_world(name):
    """Everything that does not move: objects, their shadows, the pools of light on the ground, the glows."""
    rnd = random.Random(12)
    objs, sh, lights, glows = [], [], [], []
    # the camp: three tents in an arc, each turned to the fire
    for (p, yaw) in TENTS:
        objs.append(put(tent(), p, yaw))
        sh.append((-135, 135, -165, 165, 150, p, yaw, 0.8))
        door = add(p, r3d.roty((0, 0, 230), yaw))
        lights.append((door, 150, 110, (255, 196, 120), 0.34))
        glows.append((add(p, r3d.roty((0, 70, 160), yaw)), 70, (255, 200, 120), 0.5))
    for (dx, dz) in ((-420, 60), (560, 150)):
        p = (FIRE[0] + dx, 0, FIRE[2] + dz)
        objs.append(put(lantern(), p))
        lights.append((p, 130, 90, (255, 214, 150), 0.3))
        glows.append(((p[0], 162, p[2]), 46, (255, 226, 170), 0.7))
    tb = (FIRE[0] + 250, 0, FIRE[2] - 170)
    objs.append(put(camp_table(), tb, 18))
    sh.append((-60, 60, -35, 35, 60, tb, 18, 0.6))
    glows.append(((tb[0] + 20, 78, tb[2]), 36, (255, 226, 170), 0.6))
    # the office, the sign by the track, the parked vehicle
    objs.append(put(hut(), HUT, HUT_YAW))
    sh.append((-300, 300, -220, 260, 250, HUT, HUT_YAW, 0.85))
    door = add(HUT, r3d.roty((0, 0, 330), HUT_YAW))
    lights.append((door, 260, 150, (255, 206, 130), 0.4))
    glows.append((add(HUT, r3d.roty((0, 90, 180), HUT_YAW)), 80, (255, 206, 130), 0.45))
    objs.append(put(signboard(), SIGN, SIGN_YAW))
    sh.append((-175, 175, -8, 14, 330, SIGN, SIGN_YAW, 0.7))
    objs.append(put(cruiser(guests=0, roof_up=False, lights=False), PARKED, PARKED_YAW))
    sh.append((-215, 222, -82, 82, 220, PARKED, PARKED_YAW, 0.85))
    # the giraffes' tree and other acacias: a few with presence, many small ones far out
    objs.append(put(acacia(470, 520, random.Random(3)), TREE, 0))
    sh.append((-200, 200, -150, 150, 470, TREE, 0, 0.55))
    keep_clear = [(FIRE[0], FIRE[2]), (HUT[0], HUT[2]), (POOL[0], POOL[2]), (TREE[0], TREE[2]), (PARKED[0], PARKED[2]),
                  (TENTS[0][0][0], TENTS[0][0][2]), (TENTS[1][0][0], TENTS[1][0][2]), (TENTS[2][0][0], TENTS[2][0][2])]
    for (x, z, h, s) in ((-1650, -820, 400, 460), (2250, -1250, 430, 480), (1350, -2500, 380, 420), (-2500, -2300, 420, 460),
                         (3300, 420, 360, 400), (-900, -4200, 400, 440), (2100, 250, 300, 330), (-3300, -700, 380, 420)):
        objs.append(put(acacia(h, s, rnd), (x, 0, z), rnd.uniform(0, 360)))
        sh.append((-s * 0.38, s * 0.38, -s * 0.3, s * 0.3, h, (x, 0, z), 0, 0.5))
    for _ in range(46):
        x, z = rnd.uniform(-9000, 9000), rnd.uniform(-12500, -3900)
        if in_bay(x, z, 260): continue
        h = rnd.uniform(240, 400)
        objs.append(put(acacia(h, h * rnd.uniform(1.0, 1.25), rnd), (x, 0, z), rnd.uniform(0, 360)))
    r3 = random.Random(52)
    for _ in range(170):                                                             # and smaller and smaller, out to the foot of the hills
        z = -r3.uniform(12500, 46000)
        x = r3.uniform(-0.75, 0.75) * -z
        if in_bay(x, z, 400): continue
        h = r3.uniform(300, 460)
        objs.append(put(acacia(h, h * r3.uniform(1.0, 1.3), r3), (x, 0, z), r3.uniform(0, 360)))
    # bushes, tufts of grass, stones, termite mounds
    for _ in range(90):
        x, z = rnd.uniform(-4200, 4600), rnd.uniform(-3600, 1100)
        if near_any(x, z, keep_clear, 420) or abs(z - track_z(x)) < 170 or in_bay(x, z, 120): continue
        objs.append(put(bush(rnd), (x, 0, z), rnd.uniform(0, 360)))
    for _ in range(260):
        x, z = rnd.uniform(-4200, 4600), rnd.uniform(-2600, 1400)
        if near_any(x, z, keep_clear[:2], 300) or abs(z - track_z(x)) < 120 or in_bay(x, z, 60) or in_pool(x, z, 1.0): continue
        objs.append(put(tuft(rnd), (x, 0, z), rnd.uniform(0, 360)))
    for (x, z) in ((-1250, -330), (1900, -1750), (-2700, -1300), (2500, 760), (60, -2900)):
        objs.append(put(rocks(rnd, 1.3), (x, 0, z), rnd.uniform(0, 360)))
        sh.append((-90, 90, -60, 60, 70, (x, 0, z), 0, 0.5))
    for (x, z) in ((-2150, -260), (1950, -2500), (-1100, -2700)):
        objs.append(put(termite(rnd), (x, 0, z), rnd.uniform(0, 360)))
        sh.append((-30, 30, -30, 30, 120, (x, 0, z), 0, 0.5))
    # reeds at the waterhole
    for k in range(26):
        a = rnd.uniform(0, TAU)
        if 0.15 < math.sin(a) < 0.95 and rnd.random() < 0.75: continue             # keep the near bank open for the zebra
        x, z = POOL[0] + math.cos(a) * 700 * rnd.uniform(0.98, 1.1), POOL[2] + math.sin(a) * 330 * rnd.uniform(0.98, 1.12)
        q = []
        for _ in range(4):
            q += lbox(7, rnd.uniform(40, 86), 7, (112, 132, 70), rnd.uniform(-24, 24), 0, rnd.uniform(-12, 12))
        objs.append(put(q, (x, 0, z)))
    # the coast: palms along the near shore of the bay and up its side
    for i, (x, z) in enumerate(((2620, -2330), (2900, -2230), (3260, -2190), (3750, -2120), (4300, -2040), (5100, -1960),
                                (2420, -3000), (2380, -3500), (2700, -4700), (3150, -6300), (6100, -1900), (7300, -1850))):
        h = rnd.uniform(300, 400)
        objs.append(put(palm(h, rnd, lean=rnd.uniform(0.1, 0.4)), (x, 0, z), rnd.uniform(-40, 220)))
        sh.append((-40, 40, -40, 40, h, (x, 0, z), 0, 0.4))
    return objs, sh, lights, glows


def in_pool(x, z, k=1.0):
    return ((x - POOL[0]) / (700 * k)) ** 2 + ((z - POOL[2]) / (330 * k)) ** 2 < 1.0


def in_bay(x, z, margin=0.0):
    """Roughly: is this spot in the sea (or within `margin` of it)?"""
    if z > -1900 + margin or x < 2380 - margin: return False
    edge = 2380 + max(0.0, (z + 3700)) * 0.1
    for (x0, z0), (x1, z1) in zip(SHORE, SHORE[1:]):
        if z < z0: edge = x0 + (x1 - x0) * min(1.0, (z0 - z) / (z0 - z1))
    return x > edge - margin and z < -2000 + (x - 2500) * 0.07 + margin


# ── what moves ──────────────────────────────────────────────────────────────
HERD = ((0, 1.0, 0.0), (330, 0.46, 0.4), (560, 0.92, 0.2), (930, 0.66, 0.6))       # offset along the file, size, step phase
HERD_SPAN = 2800.0
ZEBRAS = ((250, -1160, 20, 1.0, 0.0, "zebra"), (520, -1230, 160, 0.96, 0.3, "zebra2"), (820, -1140, 200, 1.0, 0.55, "zebra"),
          (1010, -1290, -10, 0.9, 0.8, "zebra2"), (380, -1010, 185, 0.62, 0.15, "zebra"))
GUESTS = ((205, SHIRTS[1], True, None), (150, SHIRTS[3], True, None), (95, SHIRTS[2], False, None), (-20, SHIRTS[0], True, None),
          (-75, KHAKI, False, (150, 132, 96)))


def moving_world(S, t):
    cam = S.cam
    objs, sh, lights, glows = [], [], [], []
    # the fire, and the people round it
    objs.append(put(fire(t), FIRE))
    flick = 0.5 + 0.5 * (0.6 * wave(t, 9) + 0.4 * wave(t, 13, 0.3))
    lights.append((FIRE, 400 + 30 * flick, 250 + 20 * flick, (255, 160, 70), 0.36 + 0.08 * flick))
    lights.append((FIRE, 190, 120, (255, 206, 120), 0.3 + 0.1 * flick))
    glows.append(((FIRE[0], 60, FIRE[2]), 120 + 20 * flick, (255, 170, 80), 0.75))
    for i, (ang, shirt, sit, hat) in enumerate(GUESTS):
        a = math.radians(ang)
        r = 170 if sit else 215
        p = (FIRE[0] + r * math.cos(a), 0, FIRE[2] - r * math.sin(a))
        yaw = heading(FIRE[0] - p[0], FIRE[2] - p[2])
        arm = max(0.0, wave(t, 2, i * 0.23)) ** 3 if i in (1, 4) else 0.0
        objs.append(put(person(shirt, skin=SKIN if i % 2 else SKIN2, sit=sit, hat=hat, raise_arm=arm), p, yaw))
        sh.append((-20, 20, -22, 22, 120 if sit else 146, p, yaw, 0.75))
    # the herd, in file across the plain: the file repeats, so the loop joins
    for m in range(-3, 4):
        for (off, k, ph) in HERD:
            x = -1400 + (t + m) * HERD_SPAN - off
            z = herd_z(x)
            if abs(cam.project((x, 0, z))[0] - cam.W / 2) > cam.W * 0.62: continue
            ear = 0.5 + 0.5 * wave(t, 6, ph)
            objs.append(put(elephant(k, ph=t * 14 + ph, ear=ear, trunk=0.5 + 0.5 * wave(t, 4, ph * 2)), (x, 0, z), heading(1, (herd_z(x + 20) - herd_z(x - 20)) / 40)))
            sh.append((-150 * k, 190 * k, -66 * k, 66 * k, 260 * k, (x, 0, z), heading(1, (herd_z(x + 20) - herd_z(x - 20)) / 40), 0.7))
    # giraffes at their acacia: one reaching into the crown, one lower, a calf
    gx, gz = TREE[0], TREE[2]
    objs.append(put(giraffe(1.0, neck=0.10 + 0.08 * wave(t, 2), tail=wave(t, 5)), (gx - 330, 0, gz + 90), 6))
    sh.append((-110, 150, -40, 40, 420, (gx - 330, 0, gz + 90), 6, 0.65))
    objs.append(put(giraffe(0.9, neck=0.52 + 0.3 * wave(t, 1, 0.2), tail=wave(t, 4, 0.4), tex="giraffe2"), (gx + 400, 0, gz + 170), 172))
    sh.append((-110, 150, -40, 40, 380, (gx + 400, 0, gz + 170), 172, 0.65))
    objs.append(put(giraffe(0.55, neck=0.34 + 0.2 * wave(t, 3, 0.6), tail=wave(t, 7, 0.1)), (gx + 130, 0, gz + 330), 28))
    sh.append((-60, 90, -24, 24, 230, (gx + 130, 0, gz + 330), 28, 0.6))
    # zebra at the waterhole: heads down, one looking up now and then, tails going
    for i, (x, z, yaw, k, ph, tx) in enumerate(ZEBRAS):
        look = max(0.0, wave(t, 1, ph)) ** 2 if i in (1, 3) else 0.0
        graze = 1.0 - 0.9 * look + 0.05 * wave(t, 6, ph)
        objs.append(put(zebra(k, graze=graze, tail=wave(t, 5 + i, ph), tex=tx), (x, 0, z), yaw))
        sh.append((-80 * k, 110 * k, -30 * k, 30 * k, 150 * k, (x, 0, z), yaw, 0.7))
    # the vehicle coming home along the track
    cx = 4300 - ((t + S.c["cruiser"]) % 1.0) * 8600
    cz = track_z(cx)
    cyaw = track_yaw(cx, -1)
    bump = 3 * wave(t, 21) + 2 * wave(t, 34, 0.2)
    objs.append(put(cruiser(guests=3), (cx, bump + 3, cz), cyaw, at=(cx, 0, cz)))
    sh.append((-215, 222, -82, 82, 240, (cx, 0, cz), cyaw, 0.85))
    ahead = add((cx, 0, cz), r3d.roty((470, 0, 0), cyaw))
    lights.append((ahead, 290, 110, (255, 236, 190), 0.34))
    for sz in (-54, 54):
        glows.append((add((cx, 95, cz), r3d.roty((224, 0, sz), cyaw)), 30, (255, 240, 200), 0.8))
    # dust off the back wheels: small hard puffs that swell, lift and are gone. (A soft haze would look better
    # in one frame and worse in the film: the encoder leaves a faint stain wherever something soft has passed.)
    puffs = []
    for i in range(7):
        u = (t * 24 + i / 7.0) % 1.0
        back = 230 + 420 * u
        size = (16 + 58 * u) * (1 - u ** 3)
        px = cx + back
        pz = track_z(px) + (52 if i % 2 else -52) + 18 * math.sin(i * 2.4)
        puffs += lbox(size, size * 0.7, size, DUST if i % 3 else DUST_D, px - cx, 4 + 46 * u, pz - cz, yaw=37 * i, skip=())
    objs.append(Obj((cx + 420, 0, cz), r3d.transform(puffs, pos=(cx, 0, cz))))
    S.dust = []
    # the balloon: a slow drift and a slower turn, the burner breathing
    bx = S.c["balloon"][0] + S.c["balloon"][3] * wave(t, 1)
    by = S.c["balloon"][1] + 0.018 * wave(t, 2, 0.15)
    bp = unproject(cam, bx, by, S.c["balloon"][2])
    objs.append(Obj(bp, r3d.transform(balloon(turn=TAU * t / 6), pos=bp)))
    burn = max(0.0, wave(t, 3, 0.1)) ** 2                                           # the burner: a small hard flame, no haze round it
    if burn > 0.04:
        objs.append(Obj((bp[0], bp[1], bp[2] + 300), r3d.transform(lbox(26, 30 + 70 * burn, 26, FLAME2, 0, -64, 0, shade=1.0, skip=()), pos=bp)))
    # the bush plane, high, left to right
    u = ((t + S.c["plane_at"]) % 1.0) / 0.62
    if u < 1.0:
        (x0, y0), (x1, y1), dep = S.c["plane"]
        p0 = unproject(cam, x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, dep)
        p1 = unproject(cam, x0 + (x1 - x0) * (u + 0.01), y0 + (y1 - y0) * (u + 0.01), dep)
        objs.append(Obj(p0, r3d.transform(bush_plane(), pos=p0, yaw=heading(p1[0] - p0[0], p1[2] - p0[2]))))
    # birds going to roost: a skein across the sky, and a pair low over the water
    (x0, y0), (x1, y1), dep = S.c["birds"]
    for i in range(7):
        rank = (i + 1) // 2
        side = 1 if i % 2 else -1
        u = ((t + 0.1) % 1.0) * 1.3 - 0.15 + rank * 0.022
        bx_, by_ = x0 + (x1 - x0) * u, y0 + (y1 - y0) * u + side * rank * 0.012 + 0.006 * wave(t, 3, i * 0.2)
        p0 = unproject(cam, bx_, by_, dep)
        objs.append(Obj(p0, r3d.transform(bird(120, wave(t, 24, i * 0.13)), pos=p0, yaw=heading(x1 - x0, 0.2))))
    # dhows working the bay: in along the shore, about at the western end, and out again further off.
    # Four on one course, each taking the next one's place over a loop, so it joins.
    for i in range(4):
        dp, dyaw = dhow_course((t + i) / 4.0)
        dp = (dp[0], 6 * wave(t, 5), dp[2])
        objs.append(put(dhow(roll=0.4 * wave(t, 5, 0.2)), dp, dyaw, at=(dp[0], 0, dp[2])))
    return objs, sh, lights, glows


def dhow_course(u, cx=5700.0, cz=-3520.0, a=2800.0, r=520.0):
    """A place and a heading on the dhows' course, a long oval; u runs 0..1 round it at an even speed."""
    L = 4 * a + TAU * r
    s_ = (u % 1.0) * L
    if s_ < 2 * a: return (cx + a - s_, 0, cz + r), heading(-1, 0)                  # the near leg, westward
    s_ -= 2 * a
    if s_ < math.pi * r:
        th = s_ / r
        return (cx - a - r * math.sin(th), 0, cz + r * math.cos(th)), heading(-math.cos(th), -math.sin(th))
    s_ -= math.pi * r
    if s_ < 2 * a: return (cx - a + s_, 0, cz - r), heading(1, 0)                   # the far leg, back east
    th = (s_ - 2 * a) / r
    return (cx + a + r * math.sin(th), 0, cz - r * math.cos(th)), heading(math.cos(th), math.sin(th))


def unproject(cam, sx, sy, depth):
    """The point `depth` away that sits at this fraction of the picture."""
    x, y = sx * cam.W, sy * cam.H
    p = add(cam.eye, mul(cam.fwd, depth))
    p = add(p, mul(cam.right, (x - cam.cx) / cam.f * depth))
    return add(p, mul(cam.up, (cam.cy - y) / cam.f * depth))


# ── sky, mountain, ground ───────────────────────────────────────────────────
# Away from the sun the horizon is already dusk; the gold is laid over this round the sun itself (paint_sky).
SKY = ((0.0, (3, 20, 24)), (0.30, (3, 46, 50)), (0.56, (8, 88, 90)), (0.72, (54, 126, 116)), (0.84, (128, 156, 124)),
       (0.93, (190, 156, 104)), (1.0, (198, 130, 84)))


def ramp(stops, k):
    k = max(0.0, min(1.0, k))
    for (k0, c0), (k1, c1) in zip(stops, stops[1:]):
        if k <= k1: return mix(c0, c1, (k - k0) / (k1 - k0))
    return stops[-1][1]


def soft_disc(w, h, power=1.6, peak=255):
    # PIL's radial gradient only reaches white in the corners (about 181 half way along an edge),
    # so it is stretched here: a glow has to be fully clear at the edge of its box, or the box shows.
    g = Image.radial_gradient("L").resize((max(2, w), max(2, h)), Image.BILINEAR)
    return g.point(lambda v: int(peak * (max(0.0, 1 - v / 178.0) ** power)))


def glow_at(canvas, x, y, rx, ry, colour, peak, power=1.6):
    rx, ry = int(rx), int(ry)
    if rx < 2 or ry < 2: return
    layer = Image.new("RGBA", (rx * 2, ry * 2), colour + (0,))
    layer.putalpha(soft_disc(rx * 2, ry * 2, power, peak))
    x0, y0 = int(x - rx), int(y - ry)
    if x0 >= canvas.width or y0 >= canvas.height or x0 + rx * 2 <= 0 or y0 + ry * 2 <= 0: return
    canvas.alpha_composite(layer, (max(x0, 0), max(y0, 0)), (max(-x0, 0), max(-y0, 0)))


def paint_sky(W, H, hz, sun_x, clouds_below=0.0):
    im = Image.new("RGB", (W, H), SKY[0][1])
    d = ImageDraw.Draw(im)
    for y in range(int(hz) + 4):
        d.line([(0, y), (W, y)], fill=tuple(int(v) for v in ramp(SKY, y / hz)))
    im = im.convert("RGBA")
    sx = sun_x * W
    glow_at(im, sx, hz, max(W, hz * 2.2) * 0.9, hz * 1.3, (255, 170, 84), 205, 1.45)
    glow_at(im, sx, hz - hz * 0.02, W * 0.28, hz * 0.46, (255, 222, 150), 210, 1.4)
    d = ImageDraw.Draw(im)
    r = W * 0.021
    d.ellipse([sx - r, hz - r * 1.9, sx + r, hz + r * 0.1], fill=(255, 244, 206, 255))
    rnd = random.Random(7)
    for _ in range(int(W * H / 30000)):                                              # the first stars, away from the sun
        x, y = rnd.uniform(0, W), rnd.uniform(0, hz * 0.55)
        if abs(x - sx) < W * 0.25 and rnd.random() < 0.8: continue
        b = rnd.randint(120, 235); s = rnd.choice((2, 2, 3, 4))
        d.rectangle([x, y, x + s, y + s], fill=(b, b, min(255, b + 10), 255))
    # thin bars of cloud near the sun, lit from underneath
    for (cx, cy, w, h, col) in ((sun_x - 0.20, 0.80, 0.22, 0.020, (250, 170, 98)), (sun_x + 0.05, 0.70, 0.17, 0.016, (226, 156, 108)),
                                (sun_x - 0.36, 0.63, 0.19, 0.016, (120, 150, 134)), (sun_x - 0.08, 0.90, 0.26, 0.016, (255, 206, 132))
                                ):
        if cy < clouds_below: continue                                              # the words on the page sit in the upper sky
        x, y, ww, hh = cx * W, cy * hz, w * W, h * W * 0.58
        d.polygon([(x - ww / 2, y), (x - ww * 0.2, y - hh), (x + ww * 0.34, y - hh * 0.7), (x + ww / 2, y + hh * 0.1), (x + ww * 0.1, y + hh * 0.5),
                   (x - ww * 0.3, y + hh * 0.4)], fill=col + (255,))
    return im


def paint_mountain(canvas, cam, sx, size=1.0):
    """Kilimanjaro from the south: Kibo's broad dome with its level, snow-covered rim, the saddle,
    and Mawenzi's teeth to the east. The sun is low on the right, so the western faces are in shade."""
    W = canvas.width
    f, r = cam.flat()
    D, R, HK = 17000.0, 7200.0 * size, 3300.0 * size
    off = (sx * W - cam.cx) / cam.f * (D * math.cos(cam.el))
    C = add(add((cam.eye[0], 0, cam.eye[2]), mul(f, D)), mul(r, off))
    rnd = random.Random(31)
    NU, NV = 52, 12

    def height(u, v):
        rk = math.hypot((u + 0.14) / 1.0, v / 0.80)
        hk = 1.0 if rk < 0.19 else max(0.0, 1 - ((rk - 0.19) / 0.81) ** 0.78)
        rm = math.hypot((u - 0.44) / 0.9, v / 0.7)
        hm = 0.70 * max(0.0, 1 - (rm / 0.36) ** 0.8)
        return max(hk, hm), hm > hk

    V = []
    for j in range(NV + 1):
        row = []
        for i in range(NU + 1):
            u = -1.12 + 2.24 * (i + (rnd.uniform(-0.26, 0.26) if 0 < i < NU else 0)) / NU
            v = -0.82 + 1.64 * (j + (rnd.uniform(-0.3, 0.3) if 0 < j < NV else 0)) / NV
            h, maw = height(u, v)
            h *= 1 + rnd.uniform(-0.04, 0.04) + (rnd.uniform(-0.18, 0.2) if maw else 0)
            if h > 0.90 and not maw: h = 0.95 + rnd.uniform(-0.012, 0.014)          # the crater rim is nearly level
            row.append((add(add(C, mul(r, u * R)), add(mul(f, v * R), (0, h * HK, 0))), h, maw))
        V.append(row)
    Lm = norm(add(add(mul(r, 0.85), (0, 0.42, 0)), mul(f, -0.42)))
    tris = []
    for j in range(NV):
        for i in range(NU):
            a, b, c, d_ = V[j][i], V[j][i + 1], V[j + 1][i + 1], V[j + 1][i]
            for tri in ((a, b, c), (a, c, d_)) if (i + j) % 2 else ((a, b, d_), (b, c, d_)):
                hm = sum(p[1] for p in tri) / 3
                if hm < 0.012: continue
                n = norm(cross(sub(tri[1][0], tri[0][0]), sub(tri[2][0], tri[0][0])))
                if n[1] < 0: n = mul(n, -1)
                lit = max(0.0, dot(n, Lm)) ** 0.8
                snow = hm > 0.79 + rnd.uniform(-0.06, 0.07) and not any(p[2] for p in tri)
                col = mix((150, 190, 198), (255, 242, 222), lit) if snow else mix((26, 66, 76), (204, 132, 100), lit)
                k = (0.04 if snow else 0.10) + 0.62 * (1 - min(1.0, hm)) ** 1.7
                col = mix(col, HAZE, k)
                pr = [cam.project(p[0]) for p in tri]
                tris.append((sum(p[2] for p in pr), [(p[0], p[1]) for p in pr], tuple(int(v) for v in col) + (255,)))
    tris.sort(key=lambda t_: -t_[0])
    d = ImageDraw.Draw(canvas)
    for _, pts, col in tris:
        d.polygon(pts, fill=col)


def paint_hills(canvas, hz):
    """Two low ranges under the mountain, facets catching the last light on their sunward side."""
    W = canvas.width
    d = ImageDraw.Draw(canvas)
    for seed, amp, base, lit in ((5, 0.026, (156, 122, 96), (212, 150, 100)), (9, 0.015, (128, 108, 80), (176, 132, 86))):
        rnd = random.Random(seed)
        x, pts = -40.0, []
        while x < W + 80:
            pts.append((x, hz - rnd.uniform(0.25, 1.0) * amp * hz * 3.2))
            x += rnd.uniform(0.03, 0.075) * W
            pts.append((x, hz - rnd.uniform(0.0, 0.3) * amp * hz * 3.2))
            x += rnd.uniform(0.02, 0.06) * W
        d.polygon([(pts[0][0], hz + 3)] + pts + [(pts[-1][0], hz + 3)], fill=base + (255,))
        for i in range(0, len(pts) - 1, 2):
            peak, valley = pts[i], pts[i + 1]
            d.polygon([peak, valley, (peak[0] + (valley[0] - peak[0]) * 0.25, hz + 3)], fill=lit + (255,))


def row_colours(cam, light, y0, y1, col, far=None, d0=0.0, d1=1.0, fog=1.0):
    """One colour per canvas row: the ground's own colour (or a near-to-far blend), then the air."""
    out = Image.new("RGB", (1, max(1, y1 - y0)))
    for y in range(y0, y1):
        dpt = cam.row_depth(y + 0.5)
        c = col
        if far is not None:
            k = max(0.0, min(1.0, (dpt - d0) / (d1 - d0)))
            c = mix(col, far, k * k * (3 - 2 * k))
        c = mix(c, light.fog_colour, light.fog(dpt) * fog)
        out.putpixel((0, y - y0), tuple(int(v) for v in c))
    return out


def clip_near(pts3, cam, near=60.0):
    out = []
    n = len(pts3)
    for i in range(n):
        a, b = pts3[i], pts3[(i + 1) % n]
        da, db = cam.depth(a) - near, cam.depth(b) - near
        if da >= 0: out.append(a)
        if (da >= 0) != (db >= 0):
            k = da / (da - db)
            out.append(add(a, mul(sub(b, a), k)))
    return out


def ground_poly(canvas, cam, light, pts, col, far=None, d0=0.0, d1=1.0, fog=1.0):
    """A flat patch of ground given as (x, z) corners, coloured row by row so it sits back with distance."""
    pts3 = clip_near([(x, 0.0, z) for x, z in pts], cam)
    if len(pts3) < 3: return
    pr = [cam.project(p)[:2] for p in pts3]
    hz = int(cam.horizon()) + 1
    x0 = max(0, int(min(p[0] for p in pr)) - 1); x1 = min(canvas.width, int(max(p[0] for p in pr)) + 2)
    y0 = max(hz, int(min(p[1] for p in pr)) - 1); y1 = min(canvas.height, int(max(p[1] for p in pr)) + 2)
    if x1 - x0 < 1 or y1 - y0 < 1: return
    mask = Image.new("L", (x1 - x0, y1 - y0), 0)
    ImageDraw.Draw(mask).polygon([(x - x0, y - y0) for x, y in pr], fill=255)
    fill = row_colours(cam, light, y0, y1, col, far, d0, d1, fog).resize((x1 - x0, y1 - y0), Image.NEAREST)
    canvas.paste(fill, (x0, y0), mask)


def blob(cx, cz, rx, rz, n, rnd, wob=0.12, turn=0.0):
    pts = []
    for i in range(n):
        a = TAU * i / n
        k = 1 + rnd.uniform(-wob, wob)
        x, z = rx * k * math.cos(a), rz * k * math.sin(a)
        pts.append((cx + x * math.cos(turn) - z * math.sin(turn), cz + x * math.sin(turn) + z * math.cos(turn)))
    return pts


def paint_ground(canvas, cam, light, name):
    W, H = canvas.size
    hz = int(cam.horizon())
    rows = row_colours(cam, light, hz, H, GROUND).resize((W, H - hz), Image.NEAREST)
    canvas.paste(rows, (0, hz))
    rnd = random.Random(40)
    # big soft-edged fields of drier and greener grass, far out; smaller ones near
    r3 = random.Random(41)
    for _ in range(150):                                                             # long strips a long way off, so the plain keeps going
        z = -r3.uniform(13000, 62000)
        x = r3.uniform(-0.8, 0.8) * -z
        ground_poly(canvas, cam, light, blob(x, z, r3.uniform(1800, 6000) * (-z / 20000) ** 0.5, r3.uniform(500, 1500) * (-z / 20000), 7, r3, 0.3),
                    r3.choice(GRASS + ((70, 88, 56), (60, 80, 60))))
    for _ in range(46):
        x, z = rnd.uniform(-9000, 9000), rnd.uniform(-13000, -3000)
        ground_poly(canvas, cam, light, blob(x, z, rnd.uniform(700, 1900), rnd.uniform(300, 700), 7, rnd, 0.3), rnd.choice(GRASS))
    for _ in range(90):
        x, z = rnd.uniform(-4600, 4800), rnd.uniform(-3200, 1500)
        ground_poly(canvas, cam, light, blob(x, z, rnd.uniform(160, 520), rnd.uniform(90, 260), 6, rnd, 0.3, rnd.uniform(-0.4, 0.4)), rnd.choice(GRASS))
    # the bay: beach, shallows, deep water running out to the sunset
    grow = lambda pts, k: [(x - k if (i == 0 or i > 6) else x, z + k if i < 6 else z) for i, (x, z) in enumerate(pts)]
    ground_poly(canvas, cam, light, grow(BAY, 150), BEACH)
    ground_poly(canvas, cam, light, grow(BAY, 40), (150, 206, 186))
    d_sea = cam.depth((3600, 0, -2400))
    ground_poly(canvas, cam, light, BAY, SEA_NEAR, far=SEA_FAR, d0=d_sea + 1200, d1=d_sea + 12000, fog=0.35)
    # the waterhole: a green margin, a rim of mud, water holding the sky
    r2 = random.Random(8)
    ground_poly(canvas, cam, light, blob(POOL[0], POOL[2], 980, 500, 14, r2, 0.1), GREEN)
    ground_poly(canvas, cam, light, blob(POOL[0], POOL[2], 770, 372, 16, r2, 0.06), (120, 100, 72))
    pool = blob(POOL[0], POOL[2], 700, 330, 18, r2, 0.05)
    d_near, d_far = cam.depth((POOL[0], 0, POOL[2] + 330)), cam.depth((POOL[0], 0, POOL[2] - 330))
    ground_poly(canvas, cam, light, pool, POOL_NEAR, far=POOL_FAR, d0=d_near, d1=d_far)
    # bare earth where people live: the camp, the office yard
    ground_poly(canvas, cam, light, blob(FIRE[0] + 20, FIRE[2] - 180, 900, 560, 12, r2, 0.1), YARD)
    ground_poly(canvas, cam, light, blob(HUT[0] - 120, HUT[2] + 260, 720, 440, 12, r2, 0.1), YARD)
    ground_poly(canvas, cam, light, blob(FIRE[0], FIRE[2], 150, 110, 10, r2, 0.08), (96, 78, 60))
    # the track: sand, two ruts, a spur up to the office
    xs = list(range(-6000, 6001, 150))
    ground_poly(canvas, cam, light, [(x, track_z(x) - 100) for x in xs] + [(x, track_z(x) + 100) for x in reversed(xs)], TRACK)
    for o in (-50, 50):
        ground_poly(canvas, cam, light, [(x, track_z(x) + o - 13) for x in xs] + [(x, track_z(x) + o + 13) for x in reversed(xs)], RUT)
    sx0 = SIGN[0] + 330
    ground_poly(canvas, cam, light, [(sx0 - 120, track_z(sx0) - 60), (sx0 + 120, track_z(sx0) - 60), (HUT[0] + 40, HUT[2] + 420), (HUT[0] - 260, HUT[2] + 420)], TRACK)


def paint_lights(canvas, cam, lights):
    """Pools of light on the ground, projected through the same camera."""
    for (p, rx, rz, colour, alpha) in lights:
        pr = [cam.project((p[0] + rx * math.cos(a), 0, p[2] + rz * math.sin(a))) for a in [k * math.pi / 8 for k in range(16)]]
        if any(pt[2] <= 1 for pt in pr): continue
        xs = [pt[0] for pt in pr]; ys = [pt[1] for pt in pr]
        blur = max(6, int(min(max(xs) - min(xs), max(ys) - min(ys)) // 4))
        pad = blur * 3
        x0, y0 = max(int(min(xs)) - pad, 0), max(int(min(ys)) - pad, 0)
        x1, y1 = min(int(max(xs)) + pad, canvas.width), min(int(max(ys)) + pad, canvas.height)
        if x1 - x0 < 2 or y1 - y0 < 2: continue
        m = Image.new("L", (x1 - x0, y1 - y0), 0)
        ImageDraw.Draw(m).polygon([(x - x0, y - y0) for x, y, _ in pr], fill=int(255 * alpha))
        m = m.filter(ImageFilter.GaussianBlur(blur))
        glow = Image.new("RGBA", (x1 - x0, y1 - y0), colour + (0,)); glow.putalpha(m)
        canvas.alpha_composite(glow, (x0, y0))


def paint_glows(canvas, cam, glows):
    """The soft bloom round a flame, a lamp, a headlight."""
    for (p, radius, colour, strength) in glows:
        x, y, z = cam.project(p)
        if z <= 1: continue
        r = cam.f * radius / z
        glow_at(canvas, x, y, r * 2.7, r * 2.7, colour, int(255 * strength), 1.8)


def paint_dust(canvas, cam, dust):
    for (x, z, radius, alpha) in dust:
        px, py, pz = cam.project((x, radius * 0.5, z))
        if pz <= 1 or alpha <= 0: continue
        r = cam.f * radius / pz
        glow_at(canvas, px, py, r * 3.0, r * 1.8, (214, 184, 140), int(255 * alpha), 1.2)


def sparkles(S, t):
    """Light moving on the water: short strokes that come and go."""
    cam, d = S.cam, None
    out = []
    for (x, z, w, cyc, ph, col, hw) in S.glints:
        k = wave(t, cyc, ph)
        if k < 0.25: continue
        w2 = w * (0.5 + 0.5 * k)
        rt = cam.flat()[1]
        pr = [cam.project((x + rt[0] * a_ * w2, 0, z + rt[2] * a_ * w2 + b_ * hw)) for a_, b_ in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        if any(p[2] <= 1 for p in pr): continue
        out.append(([(p[0], p[1]) for p in pr], col + (255,)))
    return out


# ── cameras, and where each one wants the things in the sky ─────────────────
CAMS = {
    # A computer: a tall evening sky on the left for the words, the mountain right of centre, the camp below it,
    # the office and the bay on the right. balloon = (x, y, how far, how far it drifts sideways).
    "landscape": dict(size=(1440, 810), target=(0, 0, 170), dist=3700, az=-14, el=18, fov=38, shift=0.385,
                      mountain=(0.60, 1.0), sun=0.905, balloon=(0.80, 0.25, 7600, 0.022), plane=((-0.12, 0.13), (1.12, 0.06), 9000),
                      birds=((1.1, 0.26), (-0.1, 0.20), 5200), cruiser=0.60, plane_at=0.30),
    # A phone held upright: the same world seen along its length, so everything stacks.
    "portrait": dict(size=(900, 1440), target=(560, 0, -300), dist=5200, az=-28, el=17, fov=46, shift=0.26,
                     mountain=(0.50, 0.90), sun=0.78, balloon=(0.685, 0.345, 10500, 0.018), plane=((-0.2, 0.37), (1.2, 0.31), 9000),
                     birds=((1.15, 0.30), (-0.15, 0.27), 5200), cruiser=0.42, plane_at=0.14, clouds_below=0.76, tree=(660, 0, -2380)),
}
KEY = (0.55, 0.62, 0.48)                    # where the faces take their light from
SUNWARD = (0.72, 0.50, -0.28)               # where the shadows point away from


class Scene:
    pass


_SCENES = {}


def scene(name):
    """The still part of this camera's picture, worked out once and kept."""
    if name in _SCENES: return _SCENES[name]
    global TREE
    c = CAMS[name]
    W, H = c["size"]
    TREE = c.get("tree", TREE)                                                      # the upright picture is narrow: its giraffes stand nearer the middle
    S = Scene()
    S.c = c
    S.cam = cam = r3d.Camera(target=c["target"], dist=c["dist"], az=c["az"], el=c["el"], fov=c["fov"], W=W, H=H, shift=c["shift"])
    S.light = light = r3d.Light(KEY, ambient=0.6, fog_colour=HAZE, fog_start=3600.0, fog_length=9000.0, fog_max=0.86)
    hz = cam.horizon()
    base = paint_sky(cam.W, cam.H, hz, c["sun"], c.get("clouds_below", 0.0))
    paint_mountain(base, cam, *c["mountain"])
    paint_hills(base, hz)
    paint_ground(base, cam, light, name)
    objs, sh, lights, glows = still_world(name)
    base.alpha_composite(r3d.shadows(cam, sh, SUNWARD))
    paint_lights(base, cam, lights)
    for o in objs:
        o.depth = cam.depth(o.at)
        o.steps = r3d.ops(o.quads, cam, light)
        o.quads = None
    S.base, S.objs, S.glows, S.dust = base, [o for o in objs if o.steps], glows, []
    rnd = random.Random(77)
    S.glints = []
    sun_dir = add(mul(cam.flat()[0], 1.0), mul(cam.flat()[1], (c["sun"] * cam.W - cam.cx) / cam.f))
    for _ in range(150):                                                             # the sun's road on the sea
        d_ = rnd.uniform(0.0, 1.0) ** 1.6 * 44000 + 3600
        side = rnd.uniform(-1, 1) * (500 + d_ * 0.07)
        x = cam.eye[0] + sun_dir[0] * d_ + cam.flat()[1][0] * side
        z = cam.eye[2] + sun_dir[2] * d_ + cam.flat()[1][2] * side
        if in_bay(x, z, -160):
            S.glints.append((x, z, rnd.uniform(60, 190) * (1 + d_ / 9000), rnd.randint(3, 7), rnd.random(), (255, 232, 170), 7 * (1 + d_ / 5000)))
    for _ in range(12):
        a, k = rnd.uniform(0, TAU), rnd.uniform(0.1, 0.8)
        S.glints.append((POOL[0] + 700 * k * math.cos(a), POOL[2] + 330 * k * math.sin(a), rnd.uniform(30, 70), rnd.randint(2, 5), rnd.random(), (255, 232, 184), 7))
    _SCENES[name] = S
    return S


def frame(name, t):
    S = scene(name)
    cam, light = S.cam, S.light
    W, H = S.c["size"]
    canvas = S.base.copy()
    d = ImageDraw.Draw(canvas)
    for pts, col in sparkles(S, t):
        d.polygon(pts, fill=col)
    objs, sh, lights, glows = moving_world(S, t)
    canvas.alpha_composite(r3d.shadows(cam, sh, SUNWARD))
    paint_lights(canvas, cam, lights)
    for o in objs:
        o.depth = cam.depth(o.at)
        o.steps = r3d.ops(o.quads, cam, light)
    d = ImageDraw.Draw(canvas)
    for o in sorted(S.objs + objs, key=lambda o: -o.depth):
        r3d.paint(canvas, d, o.steps)
    paint_dust(canvas, cam, S.dust)
    paint_glows(canvas, cam, S.glows + glows)
    return canvas.convert("RGB").resize((W, H), Image.LANCZOS)


def _work(job):
    name, i, n = job
    return i, frame(name, i / n).tobytes()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--preview", choices=CAMS.keys())
    ap.add_argument("--loop", choices=CAMS.keys())
    ap.add_argument("--frames", type=int, default=132)
    ap.add_argument("--fps", type=int, default=11)
    ap.add_argument("--quality", type=int, default=56)
    ap.add_argument("--key", type=int, default=22, help="a full frame at least this often (see the note in main); 0 = never, smallest file")
    ap.add_argument("--method", type=int, default=4, help="how hard the encoder tries, 0 to 6")
    ap.add_argument("--jobs", type=int, default=max(1, (os.cpu_count() or 2) - 2))
    ap.add_argument("--t", type=float, default=0.0)
    ap.add_argument("--probe", default=None, help="x,y as fractions of the picture: prints the spot on the ground there")
    ap.add_argument("--out", default=None, help="where to write (default: public/scene for a loop, docs/scene/preview for a preview)")
    a = ap.parse_args()
    if a.probe and a.preview:
        S = scene(a.preview); cam = S.cam
        fx, fy = (float(v) for v in a.probe.split(","))
        far = unproject(cam, fx, fy, 1000.0)
        k = cam.eye[1] / (cam.eye[1] - far[1])
        print("ground at", a.probe, "->", tuple(round(v) for v in add(cam.eye, mul(sub(far, cam.eye), k))))
        return
    if a.preview:
        t0 = time.time()
        im = frame(a.preview, a.t)
        out = a.out or os.path.join(HERE, "preview")
        os.makedirs(out, exist_ok=True)
        p = os.path.join(out, f"{a.preview}-{a.t:.2f}.png")
        im.save(p)
        print(p, im.size, f"{time.time() - t0:.1f}s")
    if a.loop:
        out = a.out or OUT
        os.makedirs(out, exist_ok=True)
        t0 = time.time()
        W, H = CAMS[a.loop]["size"]
        frames = [None] * a.frames
        jobs = [(a.loop, i, a.frames) for i in range(a.frames)]
        if a.jobs > 1:
            import multiprocessing as mp
            with mp.Pool(a.jobs) as pool:
                for n, (i, raw) in enumerate(pool.imap_unordered(_work, jobs)):
                    frames[i] = Image.frombytes("RGB", (W, H), raw)
                    if n % 12 == 0: print(f"  {n}/{a.frames}  {time.time() - t0:.0f}s", flush=True)
        else:
            for i in range(a.frames):
                frames[i] = frame(a.loop, i / a.frames)
                if i % 12 == 0: print(f"  {i}/{a.frames}  {time.time() - t0:.0f}s", flush=True)
        poster = os.path.join(out, f"{a.loop}-poster.webp")
        frames[0].save(poster, "WEBP", quality=80, method=6)
        p = os.path.join(out, f"{a.loop}.webp")
        # Between full frames the encoder leaves a block alone when it has changed only a little, so anything
        # soft that moves (a shadow, a pool of light, dust) leaves a faint mark behind it until the next full
        # frame. A full frame every couple of seconds wipes them before they can be seen.
        frames[0].save(p, "WEBP", save_all=True, append_images=frames[1:], duration=int(1000 / a.fps),
                       loop=0, quality=a.quality, method=a.method, allow_mixed=True,
                       **(dict(kmin=a.key // 2 + 1, kmax=a.key) if a.key > 0 else dict(minimize_size=True, kmax=a.frames)))
        print(f"{p}  {os.path.getsize(p) / 1048576:.2f} MB   poster {os.path.getsize(poster) / 1024:.0f} KB   {time.time() - t0:.0f}s")


if __name__ == "__main__":
    main()
