'use client';

import { useEffect, useRef } from 'react';
import styles from './nino.module.css';

/**
 * The living picture behind the page: a city of systems at night, drawn live by one fragment shader. Data runs
 * along the streets, a network of nodes drifts overhead and sends pulses between them, and the towers' windows
 * switch on and off. Scrolling drives forward. Pauses when the tab is hidden; one still frame with reduced motion.
 * Without WebGL the plain gradient behind it shows.
 */
const VERT = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uT;
uniform float uGo;    // screens scrolled
uniform float uDim;   // 0 at the top, 1 behind content
uniform vec2 uLook;

float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
const vec3 RED = vec3(1.00, 0.30, 0.24);
const vec3 CYAN = vec3(0.36, 0.90, 1.00);

float seg(vec2 p, vec2 a, vec2 b){ vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h); }
vec2 node(vec2 id){ float a = hash(id), b = hash(id + 7.3); return id + 0.5 + 0.34 * vec2(sin(uT * (0.25 + 0.4 * a) + 6.28 * b), cos(uT * (0.22 + 0.4 * b) + 6.28 * a)); }

// one link between two nodes, with a pulse travelling along it now and then
vec3 link(vec2 p, vec2 a, vec2 b, float seed, float px){
  float len = length(a - b);
  float near = smoothstep(1.45, 0.75, len);
  if (near <= 0.0) return vec3(0.0);
  float line = smoothstep(px * 1.6, 0.0, seg(p, a, b)) * near;
  vec3 c = mix(CYAN, vec3(0.5, 0.6, 0.9), 0.5) * line * 0.38;
  if (seed > 0.45) {
    float t = fract(uT * (0.22 + 0.35 * seed) + seed * 9.0);
    float d = length(p - mix(a, b, t));
    c += mix(CYAN, RED, step(0.78, seed)) * exp(-d * d / (px * px * 22.0)) * near * 1.1;
  }
  return c;
}

void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  float asp = uRes.x / uRes.y;
  float px = 1.0 / uRes.y;
  // low enough that the words above stay on quiet sky, lower still on an upright phone
  float hz = mix(0.23, 0.31, smoothstep(0.6, 1.4, asp)) + uLook.y * 0.012;
  float cx = 0.5 + uLook.x * 0.012;
  vec2 c = vec2((uv.x - cx) * asp, uv.y - hz);

  // sky: ink above, a red dawn of light where the streets meet
  vec3 col = mix(vec3(0.055, 0.040, 0.085), vec3(0.012, 0.018, 0.040), smoothstep(0.0, 0.5, c.y));
  float breathe = 0.92 + 0.08 * sin(uT * 0.7);
  col += RED * 0.34 * exp(-length(c * vec2(0.85, 2.6)) * 3.4) * breathe;
  col += CYAN * 0.07 * exp(-length((c - vec2(-0.42, 0.05)) * vec2(1.0, 2.2)) * 3.0);

  if (c.y > 0.0) {
    // stars
    vec2 sg = vec2(uv.x * asp, uv.y) * 120.0;
    vec2 sid = floor(sg);
    float sh = hash(sid);
    col += vec3(0.75, 0.85, 1.0) * step(0.987, sh) * smoothstep(0.35, 0.0, length(fract(sg) - 0.5)) * (0.4 + 0.6 * sin(uT * (1.0 + 3.0 * hash(sid + 3.0)) + sh * 40.0)) * smoothstep(0.02, 0.2, c.y);

    // the network
    float scale = 5.2;
    vec2 p = vec2(c.x + uLook.x * 0.03 + uT * 0.008, c.y - uGo * 0.035) * scale;
    float npx = px * scale;
    vec2 id = floor(p);
    vec3 net = vec3(0.0);
    vec2 n0 = node(id);
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 o = id + vec2(float(x), float(y));
      vec2 n = node(o);
      float d = length(p - n);
      float tw = 0.6 + 0.4 * sin(uT * 1.7 + hash(o) * 30.0);
      net += mix(CYAN, RED, step(0.86, hash(o + 2.0))) * (exp(-d * d / (npx * npx * 9.0)) + 0.12 * exp(-d * 12.0)) * tw;
      if (x != 0 || y != 0) net += link(p, n0, n, hash(id * 3.1 + o * 1.7), npx);
    }
    net += link(p, node(id + vec2(-1.0, 0.0)), node(id + vec2(0.0, 1.0)), hash(id + 11.0), npx);
    net += link(p, node(id + vec2(0.0, 1.0)), node(id + vec2(1.0, 0.0)), hash(id + 17.0), npx);
    net += link(p, node(id + vec2(1.0, 0.0)), node(id + vec2(0.0, -1.0)), hash(id + 23.0), npx);
    net += link(p, node(id + vec2(0.0, -1.0)), node(id + vec2(-1.0, 0.0)), hash(id + 29.0), npx);
    col += net * 0.62 * smoothstep(0.03, 0.22, c.y);

    // two rows of towers on the horizon, windows switching on and off
    for (int k = 0; k < 2; k++) {
      float f = float(k);
      float w = mix(34.0, 19.0, f);
      float x = (c.x + uLook.x * 0.02 * (f + 1.0)) * w + f * 17.0;
      float i = floor(x);
      float r = hash(vec2(i, f + 4.0));
      float mid = 0.45 + 0.55 * smoothstep(0.0, 0.55, abs(c.x));
      float top = (mix(0.018, 0.030, f) + mix(0.060, 0.115, f) * r * r) * mid;
      float body = step(abs(fract(x) - 0.5), 0.42) * step(c.y, top);
      if (body > 0.0) {
        vec3 tower = mix(vec3(0.050, 0.044, 0.085), vec3(0.014, 0.018, 0.038), f);
        vec2 win = vec2(fract(x) * 4.0, c.y * 190.0);
        vec2 wid = floor(win) + vec2(i * 13.0, f * 31.0);
        float lit = step(0.80, hash(wid + floor(uT * 0.25 + hash(wid) * 7.0)));
        float shape = step(0.28, fract(win.x)) * step(0.35, fract(win.y)) * step(c.y, top - 0.004);
        tower += mix(mix(CYAN, vec3(1.0, 0.72, 0.38), step(0.45, hash(wid + 5.0))), RED, step(0.9, hash(wid + 9.0))) * lit * shape * mix(0.35, 0.62, f);
        tower += RED * 0.35 * smoothstep(0.003, 0.0, abs(c.y - top)) * step(0.72, r);
        col = tower;
      }
    }
  } else {
    // the streets: a grid running to the horizon, carrying data
    float d = -c.y;
    float z = 0.30 / (d + 0.0025);
    vec2 g = vec2(c.x * z * 3.0 + uLook.x * 0.6, z * 3.0 + uT * 0.9 + uGo * 5.0);
    float fog = exp(-z * 0.16);
    vec3 ground = vec3(0.010, 0.014, 0.030);
    float wx = z * 3.0 * px * 1.2, wz = z * z * 10.0 * px * 1.2;
    vec2 cell = floor(g);
    float ex = abs(fract(g.x + 0.5) - 0.5), ez = abs(fract(g.y + 0.5) - 0.5);
    float lx = 1.0 - smoothstep(0.0, max(wx, 0.012) * 1.6, ex);
    float lz = 1.0 - smoothstep(0.0, max(wz, 0.012) * 1.6, ez);
    ground += vec3(0.22, 0.30, 0.55) * (lx * min(1.0, 0.05 / max(wx, 0.05) + 0.35) + lz * min(1.0, 0.06 / max(wz, 0.06))) * 0.42;
    // packets along the avenues
    float lane = floor(g.x + 0.5);
    float h = hash(vec2(lane, 2.0));
    if (h > 0.45) {
      float run = fract(g.y * 0.055 - uT * (0.12 + 0.35 * hash(vec2(lane, 5.0))) * sign(h - 0.72) + h * 8.0);
      ground += mix(CYAN, RED, step(0.8, h)) * (1.0 - smoothstep(0.0, max(wx, 0.02) * 2.6, ex)) * pow(run, 9.0) * 1.5;
    }
    float street = floor(g.y + 0.5);
    float h2 = hash(vec2(street, 9.0));
    if (h2 > 0.8) {
      float run = fract(g.x * 0.05 * sign(h2 - 0.9) - uT * 0.3 + h2 * 5.0);
      ground += mix(CYAN, RED, step(0.92, h2)) * (1.0 - smoothstep(0.0, max(wz, 0.02) * 2.4, ez)) * pow(run, 12.0) * 1.2;
    }
    // some blocks are busy
    float busy = hash(cell + 3.0);
    if (busy > 0.93) {
      vec2 q = abs(fract(g) - 0.5);
      ground += mix(CYAN, RED, step(0.975, busy)) * smoothstep(0.42, 0.30, max(q.x, q.y)) * (0.10 + 0.09 * sin(uT * 1.6 + busy * 90.0));
    }
    col = mix(col * 0.75, ground, fog);
    col += RED * 0.22 * exp(-d * 26.0) * exp(-abs(c.x) * 1.6) * breathe;
  }

  vec2 v = uv - 0.5;
  col *= 1.0 - dot(v, v) * 0.55;
  col = mix(col, col * 0.40 + vec3(0.004, 0.006, 0.016), uDim);
  col += (hash(gl_FragCoord.xy + uT) - 0.5) / 255.0;
  gl_FragColor = vec4(col, 1.0);
}`;

export function TechWorld() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
    if (!gl) return;
    const compile = (type: number, source: string) => {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (process.env.NODE_ENV !== 'production' && !gl.getShaderParameter(shader, gl.COMPILE_STATUS)) console.error('TechWorld shader:', gl.getShaderInfoLog(shader));
      return shader;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    const U = (name: string) => gl.getUniformLocation(prog, name);
    const uRes = U('uRes'), uT = U('uT'), uGo = U('uGo'), uDim = U('uDim'), uLook = U('uLook');

    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const touch = window.matchMedia('(pointer: coarse)').matches;
    let budget = touch ? 520_000 : 900_000;
    const size = () => {
      const w = canvas.clientWidth, h = canvas.clientHeight;
      const k = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(budget / Math.max(1, w * h)));
      const cw = Math.max(2, Math.round(w * k)), ch = Math.max(2, Math.round(h * k));
      if (canvas.width !== cw || canvas.height !== ch) {
        canvas.width = cw;
        canvas.height = ch;
        gl.viewport(0, 0, cw, ch);
      }
      gl.uniform2f(uRes, cw, ch);
    };

    let go = 0, dim = 0, t = 7;
    const look = [0, 0], lookTo = [0, 0];
    const draw = (dt: number) => {
      t += dt;
      const screens = window.scrollY / Math.max(1, window.innerHeight);
      const ease = still ? 1 : 1 - Math.exp(-dt * 4);
      go += (screens - go) * ease;
      dim += (Math.min(1, Math.max(0, (screens - 0.15) / 0.7)) - dim) * ease;
      // A phone has no pointer, so there the view sways by itself.
      if (touch && !still) {
        lookTo[0] = 1.6 * Math.sin(t * 0.31) + 0.5 * Math.sin(t * 0.77);
        lookTo[1] = 0.7 * Math.sin(t * 0.43);
      }
      look[0] += (lookTo[0] - look[0]) * ease;
      look[1] += (lookTo[1] - look[1]) * ease;
      gl.uniform1f(uT, t);
      gl.uniform1f(uGo, go);
      gl.uniform1f(uDim, dim);
      gl.uniform2f(uLook, look[0], look[1]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      canvas.dataset.live = 'true';
    };
    let raf = 0, last = 0, counted = 0, spent = 0;
    const frame = (time: number) => {
      raf = requestAnimationFrame(frame);
      if (time - last < 31) return;
      // A device that cannot keep up paints half as many pixels from then on.
      if (last && counted < 60 && time - last < 500) {
        counted += 1;
        spent += time - last;
        if (counted === 60 && spent / counted > 46) {
          budget /= 2;
          size();
        }
      }
      const dt = Math.min(0.1, (time - (last || time)) / 1000);
      last = time;
      draw(dt);
    };
    const redraw = () => {
      if (still) draw(0);
    };
    const onResize = () => {
      size();
      redraw();
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      lookTo[0] = (e.clientX / window.innerWidth) * 2 - 1;
      lookTo[1] = (e.clientY / window.innerHeight) * 2 - 1;
    };
    const onVisible = () => {
      cancelAnimationFrame(raf);
      last = 0;
      if (!document.hidden && !still) raf = requestAnimationFrame(frame);
    };
    size();
    if (still) draw(0);
    else raf = requestAnimationFrame(frame);
    window.addEventListener('resize', onResize);
    window.addEventListener('scroll', redraw, { passive: true });
    if (!still) window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('scroll', redraw);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  return (
    <div aria-hidden className={styles.world}>
      <canvas ref={ref} />
    </div>
  );
}
