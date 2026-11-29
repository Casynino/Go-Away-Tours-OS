'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from '@/i18n/navigation';

/**
 * The world behind the public site: a game drive across the plains at golden hour.
 *
 * The camera stands in an open safari vehicle on a dirt track. Long grass runs out to a hazy horizon,
 * acacias stand backlit against a low sun, Kilimanjaro rises ahead with its snow catching the last light,
 * a balloon hangs in the air and birds head home. It is drawn live by one fragment shader (the same
 * method as the Target Express sky and the JADEL stadium), nothing is downloaded and it never loops.
 *
 * Scrolling the page drives forward along the track, and going down the page is also the evening
 * passing: by the foot of the page the sun is down, the sky is deep teal and the stars are out.
 * The view leans a little with the pointer. Behind content the picture is dimmed so words read.
 *
 * Painted below screen size and stretched (the haze makes that invisible), about thirty frames a
 * second, paused when the tab is hidden. Without WebGL the gradient on `.world` shows; with reduced
 * motion it is one still frame that still follows the scroll position.
 */

const VERT = `attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uT;      // seconds
uniform float uGo;     // metres driven along the track
uniform float uDusk;   // 0 golden hour, 1 night
uniform float uDim;    // 0 at the top of the page, towards 1 behind content
uniform float uRise;   // how far the balloon has climbed, 0..1
uniform vec2 uLook;    // pointer (on phones a slow sway of its own), eased
uniform float uPace;   // 1 on wide screens; more on narrow ones, so movement is as easy to see there

const float F = 1.15;      // focal length, in screen heights
const float CAM = 2.1;     // eye height above the ground, metres
const float ROW = 15.0;    // metres between rows of trees
const float CELL = 10.0;   // metres between tree positions across a row

float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm3(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 3; i++) { s += a * noise(p); p = p * 2.02 + vec2(17.1, 9.2); a *= 0.5; } return s / 0.875; }
float fbm5(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * noise(p); p = p * 2.03 + vec2(11.7, 5.3); a *= 0.5; } return s / 0.96875; }

// where the track runs across the plain at a given distance along it
float track(float z){ return 2.6 * sin(z * 0.021) + 1.1 * sin(z * 0.047 + 1.3); }

// Kilimanjaro seen from the south: the broad flat-topped dome of Kibo, the saddle, jagged Mawenzi to the east
float kili(float x){
  float kibo = 0.150 * min(1.0, 1.12 * exp(-pow(max(abs(x) - 0.055, 0.0) / 0.245, 1.55)));
  float maw = 0.074 * exp(-pow(abs(x - 0.47) / 0.085, 1.35)) * (0.82 + 0.36 * noise(vec2(x * 46.0, 3.0)));
  float foot = 0.022 * exp(-pow(abs(x - 0.18) / 0.62, 2.0));
  return max(kibo, maw) + foot + 0.0045 * (noise(vec2(x * 23.0, 9.0)) - 0.5) + 0.002 * (noise(vec2(x * 71.0, 4.0)) - 0.5);
}

// An umbrella acacia in its own box: lx across (0 at the trunk), ly up (0 at the ground, 1 at the crown).
// Returns x: how solid the tree is here, y: how much of that is leaf (for the light on the crown).
vec2 acacia(float lx, float ly, float seed, float px){
  float lean = 0.07 * (seed - 0.5) * ly;
  float x = lx - lean;
  // the crown: one wide flat plate and two smaller ones beside and under it, ragged at the edge, with gaps
  float n = fbm3(vec2(x * 7.0 + seed * 31.0, ly * 13.0 + seed * 7.0));
  float rag = (n - 0.5) * 0.46;
  vec2 q0 = vec2(x / 0.64, (ly - 0.83) / (ly > 0.83 ? 0.150 : 0.090));
  vec2 q1 = vec2((x + 0.30 + 0.1 * seed) / 0.34, (ly - 0.71) / 0.066);
  vec2 q2 = vec2((x - 0.34 + 0.1 * seed) / 0.30, (ly - 0.74) / 0.060);
  float d = min(length(q0), min(length(q1), length(q2))) + rag;
  float leaf = 1.0 - smoothstep(0.80 - px * 3.0, 0.98 + px * 3.0, d);
  float gaps = smoothstep(0.30, 0.46, noise(vec2(x * 19.0 + seed * 11.0, ly * 31.0)));
  leaf *= mix(1.0, gaps, 0.55 * smoothstep(0.35, 0.95, d));
  // the trunk, thicker at the foot, and two limbs that fork under the crown
  float w = 0.020 + 0.034 * (1.0 - ly) * (1.0 - ly);
  float trunk = (1.0 - smoothstep(w, w + px * 1.5 + 0.004, abs(x))) * step(ly, 0.74) * step(-0.01, ly);
  float up = clamp((ly - 0.40) / 0.38, 0.0, 1.0);
  float limbs = 1.0 - smoothstep(0.011, 0.016 + px * 1.5, min(abs(x - up * 0.33), abs(x + up * 0.30)));
  limbs *= step(0.40, ly) * step(ly, 0.80);
  float wood = max(trunk, limbs);
  return vec2(max(leaf, wood), leaf);
}

void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  float asp = uRes.x / uRes.y;
  float px = 1.0 / uRes.y;
  // A phone held upright sees a narrow slice: lower the horizon a little so there is sky for the words.
  float hz = mix(0.40, 0.44, clamp(asp - 0.6, 0.0, 1.0)) + uLook.y * 0.010;
  float night = uDusk;
  float gold = 1.0 - smoothstep(0.0, 0.55, uDusk);          // how much golden light is left

  // ── the sun ──────────────────────────────────────────────────────────────
  vec2 sun = vec2(0.5 + 0.17 * min(asp, 1.5) / asp, hz + mix(0.060, -0.085, smoothstep(0.0, 0.7, uDusk)));
  vec2 sd = (uv - sun) * vec2(asp, 1.0);
  float sdist = length(sd);
  vec3 sunCol = mix(vec3(1.0, 0.78, 0.42), vec3(1.0, 0.45, 0.22), smoothstep(0.0, 0.6, uDusk));

  // ── the sky ──────────────────────────────────────────────────────────────
  float sy = clamp((uv.y - hz) / (1.0 - hz), 0.0, 1.0);
  vec3 dayLow = vec3(1.00, 0.74, 0.44), dayMid = vec3(0.86, 0.66, 0.60), dayTop = vec3(0.20, 0.40, 0.55);
  vec3 dskLow = vec3(0.62, 0.30, 0.20), dskMid = vec3(0.10, 0.20, 0.25), dskTop = vec3(0.008, 0.045, 0.060);
  vec3 ngtLow = vec3(0.05, 0.13, 0.16), ngtMid = vec3(0.012, 0.060, 0.075), ngtTop = vec3(0.004, 0.026, 0.036);
  float k1 = smoothstep(0.0, 0.55, uDusk), k2 = smoothstep(0.55, 1.0, uDusk);
  vec3 low = mix(mix(dayLow, dskLow, k1), ngtLow, k2);
  vec3 mid = mix(mix(dayMid, dskMid, k1), ngtMid, k2);
  vec3 top = mix(mix(dayTop, dskTop, k1), ngtTop, k2);
  vec3 haze = low;
  vec3 col = mix(low, mid, smoothstep(0.0, 0.32, sy));
  col = mix(col, top, smoothstep(0.18, 1.0, sy));
  // the glow round the sun and its disc
  float sunUp = smoothstep(-0.11, 0.0, sun.y - hz);
  col += sunCol * (0.60 * exp(-sdist * 3.0) + 0.55 * exp(-sdist * 9.0)) * mix(0.35, 1.0, sunUp) * (1.0 - k2);
  col = mix(col, max(col, vec3(1.0, 0.97, 0.86)) + vec3(0.12, 0.10, 0.06), smoothstep(0.036, 0.030, sdist) * sunUp);

  // stars come out as the light goes
  if (night > 0.35 && uv.y > hz) {
    vec2 g = uv * vec2(asp, 1.0) * 140.0;
    vec2 id = floor(g);
    float h = hash(id);
    float tw = 0.6 + 0.4 * sin(uT * (1.0 + 3.0 * hash(id + 7.0)) + h * 40.0);
    float star = step(0.985, h) * smoothstep(0.42, 0.0, length(fract(g) - 0.5 - 0.3 * (vec2(hash(id + 1.0), hash(id + 2.0)) - 0.5)));
    col += vec3(0.85, 0.93, 1.0) * star * tw * smoothstep(0.35, 0.9, night) * smoothstep(0.02, 0.3, sy);
  }

  // high cloud, lit from underneath, drifting slowly
  if (uv.y > hz) {
    float cy = uv.y - hz;
    float zc = 0.30 / (cy + 0.085);
    vec2 P = vec2((uv.x - 0.5) * asp * zc * 0.9 + uLook.x * 0.02 + uT * 0.006 * (uPace - 1.0), zc * 1.5 + uT * 0.008 * uPace) * 1.25;
    float w = fbm3(P * 0.6 + 4.0) - 0.5;
    float dens = smoothstep(0.50, 0.74, fbm5(P + 1.3 * w)) * smoothstep(0.012, 0.11, cy) * (1.0 - 0.45 * smoothstep(0.35, 0.6, cy));
    float under = exp(-sdist * 2.2);
    vec3 cLit = mix(vec3(1.0, 0.60, 0.34), vec3(1.0, 0.82, 0.62), under) * mix(1.0, 0.55, k1);
    vec3 cShade = mix(vec3(0.60, 0.46, 0.52), vec3(0.20, 0.26, 0.33), smoothstep(0.0, 0.5, cy));
    vec3 cloud = mix(cShade, cLit, 0.35 + 0.65 * under);
    cloud = mix(cloud, mix(vec3(0.035, 0.085, 0.10), vec3(0.09, 0.15, 0.18), under), k2);
    col = mix(col, cloud, dens * 0.82);
  }

  // ── Kilimanjaro, far ahead in the haze ───────────────────────────────────
  float mx = (uv.x - 0.5) * asp + 0.26 * min(asp, 1.55) - 0.10 + uLook.x * 0.006;
  float mh = kili(mx);
  float mtop = hz + mh;
  if (uv.y < mtop && uv.y > hz - 0.01) {
    float alt = (uv.y - hz) / 0.15;
    vec3 rock = mix(vec3(0.42, 0.40, 0.52), vec3(0.30, 0.31, 0.44), smoothstep(0.1, 0.9, alt));
    rock += vec3(0.10, 0.05, 0.02) * smoothstep(-0.3, 0.5, mx) * gold;                      // the side turned to the sun
    rock *= 0.93 + 0.14 * noise(vec2(mx * 60.0, uv.y * 190.0));                              // gullies
    vec3 mcol = mix(haze * 0.94, rock, smoothstep(0.0, 0.55, alt) * 0.62 + 0.10);
    // snow and ice on Kibo's crown, running down in tongues
    float crown = smoothstep(0.30, 0.10, abs(mx));
    float line = mtop - 0.019 - 0.016 * noise(vec2(mx * 34.0, 1.0)) - 0.010 * noise(vec2(mx * 110.0, 5.0));
    float snow = smoothstep(line - 0.0035, line + 0.0035, uv.y) * crown;
    vec3 ice = mix(vec3(0.86, 0.80, 0.86), vec3(1.0, 0.86, 0.76), smoothstep(-0.2, 0.3, mx) * gold);
    mcol = mix(mcol, ice, snow * 0.92);
    mcol = mix(mcol, mix(vec3(0.030, 0.085, 0.10), vec3(0.11, 0.16, 0.19), snow), k2 * 0.92);
    mcol = mix(mcol, vec3(0.20, 0.12, 0.13) + ice * snow * 0.35, k1 * (1.0 - k2) * 0.45);
    col = mix(col, mcol, smoothstep(mtop + px, mtop - px, uv.y));
  }

  // two far ridges and a line of bush along the horizon
  float r1 = hz + 0.016 + 0.020 * fbm3(vec2(uv.x * asp * 2.3 + 11.0, 2.0)) + 0.004 * noise(vec2(uv.x * asp * 22.0, 6.0));
  vec3 ridge1 = mix(haze * 0.90, vec3(0.34, 0.33, 0.40), 0.42);
  ridge1 = mix(ridge1, vec3(0.022, 0.070, 0.082), k2 * 0.95);
  col = mix(col, ridge1, smoothstep(r1 + px, r1 - px, uv.y) * step(hz - 0.005, uv.y));
  float r2 = hz + 0.004 + 0.011 * fbm3(vec2(uv.x * asp * 5.1 + 3.0, 8.0)) + 0.005 * noise(vec2(uv.x * asp * 60.0, 2.0)) * noise(vec2(uv.x * asp * 13.0, 1.0));
  vec3 ridge2 = mix(haze * 0.80, vec3(0.20, 0.18, 0.16), 0.55);
  ridge2 = mix(ridge2, vec3(0.014, 0.050, 0.058), k2 * 0.95);
  col = mix(col, ridge2, smoothstep(r2 + px, r2 - px, uv.y) * step(hz - 0.005, uv.y));

  // ── the plain ────────────────────────────────────────────────────────────
  float camX = track(uGo);
  if (uv.y < hz) {
    float d = hz - uv.y;
    float z = CAM * F / (d + 0.0016);                         // distance out along the ground
    float wx = (uv.x - 0.5) * asp * z / F + camX + uLook.x * 0.25;
    float wz = z + uGo;
    float fog = 1.0 - exp(-z * 0.0105);

    // grass: big patches of colour, a wind running through it, and blades close to the wheels
    float patch = fbm5(vec2(wx, wz) * 0.045);
    float patch2 = fbm3(vec2(wx, wz) * 0.21 + 9.0);
    vec3 dry = mix(vec3(0.66, 0.47, 0.17), vec3(0.86, 0.66, 0.27), patch);
    vec3 green = vec3(0.43, 0.43, 0.15);
    vec3 grass = mix(dry, green, smoothstep(0.55, 0.80, patch2) * 0.55);
    float wind = 0.5 + 0.5 * sin(wz * 0.55 + wx * 0.22 - uT * 0.9 + 4.0 * patch);
    grass *= 0.86 + 0.20 * wind * smoothstep(120.0, 8.0, z);
    float blades = noise(vec2(wx * 26.0, wz * 3.2)) * noise(vec2(wx * 61.0 + 3.0, wz * 5.0));
    grass *= 0.78 + 0.62 * blades * smoothstep(34.0, 3.0, z);
    // the track: two wheel ruts in pale dust with a tuft of grass between
    float rel = wx - track(wz);
    float rut = (1.0 - smoothstep(0.34, 0.60, abs(abs(rel) - 0.92))) * (0.75 + 0.25 * noise(vec2(wx * 5.0, wz * 0.9)));
    float worn = (1.0 - smoothstep(1.3, 2.3, abs(rel))) * 0.28;
    vec3 dust = mix(vec3(0.62, 0.41, 0.24), vec3(0.80, 0.58, 0.36), noise(vec2(wx * 3.0, wz * 0.6)));
    vec3 ground = mix(grass, dust, clamp(rut + worn, 0.0, 1.0) * smoothstep(210.0, 30.0, z));
    // the low sun rakes across the grass: it glows towards the light, and the near ground falls into shade
    float toward = exp(-abs(uv.x - sun.x) * asp * 2.2);
    ground *= mix(0.50, 1.0, smoothstep(0.0, 0.42, 1.0 - d / hz));
    ground += sunCol * 0.34 * toward * smoothstep(0.30, 0.0, d) * gold * mix(0.3, 1.0, sunUp);
    // evening: the colour drains to deep teal
    ground = mix(ground, ground * vec3(0.30, 0.34, 0.36) + vec3(0.02, 0.012, 0.008), k1);
    ground = mix(ground, vec3(0.020, 0.070, 0.074) + ground * 0.10, k2);
    col = mix(ground, haze * mix(0.96, 0.75, k2), fog * 0.92);
  }

  // ── acacias, far rows first so near ones cover them ──────────────────────
  vec3 treeDark = mix(vec3(0.040, 0.032, 0.020), vec3(0.006, 0.020, 0.024), k1);
  float firstRow = floor(uGo / ROW);
  for (int k = 0; k < 11; k++) {
    float i = 10.0 - float(k);
    float row = firstRow + i + 1.0;
    float zr = row * ROW - uGo;                                 // how far ahead this row stands
    float c0 = floor(((uv.x - 0.5) * asp * zr / F + camX) / CELL);
    for (int j = 0; j < 3; j++) {
      float c = c0 + float(j) - 1.0;
      vec2 id = vec2(c, row);
      float h0 = hash(id);
      if (h0 < 0.66) continue;                                  // most places on the plain are open grass
      // each tree stands a little nearer or farther than its row, so they never line up
      float zt = zr + (hash(id + 5.3) - 0.5) * ROW * 0.9;
      if (zt < 1.6) continue;
      float cx = (c + 0.5 + (hash(id + 3.7) - 0.5) * 0.8) * CELL;
      if (abs(cx - track(zt + uGo)) < 4.4) continue;           // keep the track clear
      float m = F / zt;                                         // screen heights per metre at that distance
      float base = hz - CAM * m;
      float X = (uv.x - 0.5) * asp * zt / F + camX + uLook.x * 0.25;
      float big = hash(id + 9.1);
      float H = mix(3.6, 8.0, big) + 4.0 * step(0.93, big);     // now and then an old giant
      float lx = (X - cx) / H * mix(0.82, 1.15, hash(id + 2.2));
      float ly = (uv.y - base) / (m * H);
      if (abs(lx) > 0.95 || ly < -0.05 || ly > 1.06) continue;
      float lpx = px / (m * H);
      vec2 tr = acacia(lx, ly, h0, lpx);
      if (tr.x < 0.004) {
        // the shadow it throws towards us on the grass
        float sh = (1.0 - smoothstep(0.0, 1.0, length(vec2(lx / 0.60, (ly + 0.02) / 0.045)))) * 0.42 * gold;
        col *= 1.0 - sh * step(uv.y, hz);
        continue;
      }
      float fogT = 1.0 - exp(-zt * 0.0105);
      vec3 tc = treeDark;
      // the last light catching the top of the crown and its edge on the sun's side
      float topLight = smoothstep(0.84, 1.0, ly) * tr.y;
      float side = clamp(0.5 + lx * sign(sun.x - uv.x) * 0.9, 0.0, 1.0);
      tc += sunCol * (0.11 * topLight + 0.05 * side * tr.y) * gold;
      tc += vec3(0.030, 0.040, 0.014) * tr.y * noise(vec2(lx * 40.0, ly * 60.0)) * gold;
      tc = mix(tc, haze * mix(0.86, 0.50, k2), fogT * 0.62);
      // on a narrow screen a tree about to pass would fill the sky as a dark smudge: it thins away instead
      float near = mix(1.0, smoothstep(6.0, 15.0, zt), step(1.05, uPace));
      col = mix(col, tc, tr.x * near);
    }
  }

  // ── a balloon on the evening air ─────────────────────────────────────────
  {
    float R = 0.040 * mix(0.85, 1.0, clamp(asp, 0.0, 1.0));
    vec2 bc = vec2(0.5 - 0.31 * min(asp, 1.5) / asp + 0.012 * sin(uT * 0.06) + 0.050 * (uPace - 1.0) * sin(uT * 0.11), hz + 0.235 + 0.20 * uRise + 0.004 * uPace * uPace * sin(uT * 0.35 * uPace));
    vec2 b = (uv - bc) * vec2(asp, 1.0) / R;
    float prof = b.y >= 0.0 ? sqrt(max(0.0, 1.0 - b.y * b.y)) : 1.0 - 0.80 * pow(clamp(-b.y / 1.42, 0.0, 1.0), 1.55);
    float bpx = px / R;
    if (b.y < 1.02 && b.y > -1.42 && abs(b.x) < prof + bpx) {
      float e = 1.0 - smoothstep(prof - bpx, prof + bpx, abs(b.x));
      float u = b.x / max(prof, 0.001);
      float ang = asin(clamp(u, -1.0, 1.0));
      float gore = floor((ang / 3.14159 + 0.5) * 10.0);
      vec3 teal = vec3(0.02, 0.36, 0.36), cream = vec3(0.96, 0.91, 0.82), goldc = vec3(0.92, 0.62, 0.22);
      vec3 cloth = mod(gore, 2.0) < 0.5 ? teal : cream;
      cloth = mix(cloth, goldc, step(-0.30, b.y) * step(b.y, -0.12));                         // one gold band
      float roundness = sqrt(max(0.0, 1.0 - u * u));
      float lightSide = 0.5 + 0.5 * u * sign(sun.x - bc.x);
      cloth *= 0.30 + 0.52 * roundness * (0.45 + 0.55 * lightSide) + 0.30 * pow(lightSide, 3.0) * gold;
      cloth = mix(cloth, sunCol * 0.9, 0.16 * gold);
      cloth = mix(cloth, cloth * vec3(0.26, 0.36, 0.40), k1);
      // the burner lighting the mouth of the envelope from inside as it gets dark
      float burn = (0.6 + 0.4 * sin(uT * 2.3) * sin(uT * 0.7)) * smoothstep(0.25, 0.8, uDusk);
      cloth += vec3(1.0, 0.55, 0.20) * burn * exp(-(b.y + 1.42) * 2.4) * 0.9;
      col = mix(col, mix(cloth, haze, 0.34 * (1.0 - k2)), e);
    }
    // the basket and its lines
    vec2 bk = b - vec2(0.0, -1.66);
    float basket = (1.0 - smoothstep(0.105, 0.105 + bpx, abs(bk.x))) * (1.0 - smoothstep(0.075, 0.075 + bpx, abs(bk.y)));
    float ropes = (1.0 - smoothstep(0.0, bpx * 1.6, abs(abs(b.x) - mix(0.105, 0.20, clamp((b.y + 1.585) / 0.165, 0.0, 1.0))))) * step(-1.585, b.y) * step(b.y, -1.42) * 0.7;
    col = mix(col, mix(vec3(0.16, 0.10, 0.06), vec3(0.02, 0.04, 0.045), k1), max(basket, ropes));
  }

  // ── birds going home ─────────────────────────────────────────────────────
  for (int n = 0; n < 7; n++) {
    float fn = float(n);
    float sp = 0.010 + 0.004 * hash(vec2(fn, 1.0));
    vec2 bp = vec2(fract(0.12 * fn + 0.31 * hash(vec2(fn, 2.0)) + uT * sp * uPace), hz + 0.19 + 0.05 * hash(vec2(fn, 3.0)) + 0.012 * sin(uT * 0.4 + fn));
    bp.x = bp.x * 1.3 - 0.15;
    vec2 q = (uv - bp) * vec2(asp, 1.0) / (0.0085 + 0.004 * hash(vec2(fn, 5.0)));
    float flap = 0.35 + 0.45 * sin(uT * 5.5 + fn * 1.7);
    float wing = abs(q.y - abs(q.x) * flap + 0.25 * q.x * q.x);
    float bird = (1.0 - smoothstep(0.10, 0.22, wing)) * (1.0 - smoothstep(0.85, 1.0, abs(q.x)));
    col = mix(col, mix(vec3(0.10, 0.07, 0.06), vec3(0.01, 0.03, 0.035), k1), bird * 0.85 * (1.0 - k2 * 0.7));
  }

  // dust hanging in the light
  float motes = noise(uv * vec2(asp, 1.0) * 90.0 + vec2(uT * 0.05, uT * 0.02));
  col += sunCol * 0.05 * smoothstep(0.80, 1.0, motes) * exp(-sdist * 2.6) * gold;

  // a lens darkens a little at the corners
  vec2 v = uv - 0.5;
  col *= 1.0 - dot(v, v) * 0.42;
  // behind content the picture steps back so words read: darker, and pulled toward the brand's deep teal
  vec3 back = col * vec3(0.26, 0.33, 0.35) + vec3(0.004, 0.020, 0.022);
  col = mix(col, back, uDim);
  col += (hash(gl_FragCoord.xy + uT) - 0.5) / 255.0;
  gl_FragColor = vec4(col, 1.0);
}`;

// How far the picture steps back behind content, 0 to 1: enough for words to read, little enough to stay in view.
const DIM_INNER = 0.75;
const DIM_SCROLLED = 0.62;
const NIGHT_EASE = 0.7;

export function WorldScene() {
  const ref = useRef<HTMLCanvasElement>(null);
  // The home page opens on the full picture. Every other page opens with it already stepped back, so its header reads.
  const home = usePathname() === '/';
  const baseDim = useRef(0);
  useEffect(() => {
    baseDim.current = home ? 0 : DIM_INNER;
    window.dispatchEvent(new Event('scroll'));
  }, [home]);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
    if (!gl) return;

    const compile = (type: number, source: string) => {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (process.env.NODE_ENV !== 'production' && !gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.error('WorldScene shader:', gl.getShaderInfoLog(shader));
      }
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
    const uRes = U('uRes'), uT = U('uT'), uGo = U('uGo'), uDusk = U('uDusk'), uDim = U('uDim'), uRise = U('uRise'), uLook = U('uLook'), uPace = U('uPace');

    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    // For looking at one moment while working on the picture: /?dusk=0.6&dim=0 (development only).
    const debug = process.env.NODE_ENV === 'production' ? null : new URLSearchParams(window.location.search);
    const fixedDusk = debug?.get('dusk') ?? null;
    const fixedDim = debug?.get('dim') ?? null;

    // A phone has no pointer to lean the view with and shows only a narrow slice, so there the drive is brisker,
    // the view sways by itself as from a moving vehicle, and birds, clouds and balloon cross sooner.
    const touch = window.matchMedia('(pointer: coarse)').matches;
    // Fixed when the page opens: a changing value would make things jump as a phone's address bar slides.
    const pace = Math.min(2.4, Math.max(1, (1.25 * window.innerHeight) / Math.max(1, window.innerWidth)));
    gl.uniform1f(uPace, pace);
    const speed = touch ? 1.7 : 0.55; // metres a second

    // Painted under screen size and stretched, with a limit on the number of pixels so any device keeps up.
    // A phone's dense screen gets more than one painted pixel per point, or the picture looks soft.
    let budget = touch ? 560_000 : 900_000;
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

    const clamp = (v: number) => Math.min(1, Math.max(0, v));
    const read = () => {
      const view = Math.max(1, window.innerHeight);
      const max = Math.max(1, document.documentElement.scrollHeight - view);
      const y = window.scrollY;
      const dusk = fixedDusk !== null ? Number(fixedDusk) : clamp((y / max - 0.12) / 0.80);
      const back = Math.max(baseDim.current, DIM_SCROLLED * clamp((y / view - 0.18) / 0.55));
      return {
        screens: y / view,                                    // how many screens down
        dusk,
        // The night is dark already, so it is dimmed much less and the stars and the land stay in view.
        dim: fixedDim !== null ? Number(fixedDim) : back * (1 - NIGHT_EASE * dusk),
        rise: clamp(y / max / 0.6),
      };
    };
    let to = read();
    const now = { ...to };
    const look = [0, 0], lookTo = [0, 0];
    let raf = 0, last = 0, t = 0, shown = false;

    const draw = (dt: number) => {
      t += dt;
      const ease = still ? 1 : 1 - Math.exp(-dt * 3.4);
      now.screens += (to.screens - now.screens) * ease;
      now.dusk += (to.dusk - now.dusk) * ease;
      now.dim += (to.dim - now.dim) * ease;
      now.rise += (to.rise - now.rise) * ease;
      if (touch && !still) {
        lookTo[0] = 2.2 * Math.sin(t * 0.34) + 0.6 * Math.sin(t * 0.83);
        lookTo[1] = 0.55 * Math.sin(t * 0.47) + 0.22 * Math.sin(t * 2.3);
      }
      look[0] += (lookTo[0] - look[0]) * ease;
      look[1] += (lookTo[1] - look[1]) * ease;
      gl.uniform1f(uT, t);
      // the vehicle drives forward on its own, and each screen of scrolling is a good stretch of track
      gl.uniform1f(uGo, 40 + t * speed + now.screens * (touch ? 13 : 9));
      gl.uniform1f(uDusk, now.dusk);
      gl.uniform1f(uDim, now.dim);
      gl.uniform1f(uRise, now.rise);
      gl.uniform2f(uLook, look[0], look[1]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!shown) {
        shown = true;
        canvas.classList.add('is-live');
      }
    };
    // A device that cannot keep up (about 22 pictures a second) paints half as many pixels from then on.
    let counted = 0, spent = 0;
    const frame = (time: number) => {
      raf = requestAnimationFrame(frame);
      if (time - last < 31) return;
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
    const once = () => {
      size();
      draw(0);
    };

    const onScroll = () => {
      to = read();
      if (still) once();
    };
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      lookTo[0] = (event.clientX / window.innerWidth) * 2 - 1;
      lookTo[1] = (event.clientY / window.innerHeight) * 2 - 1;
    };
    const onResize = () => {
      size();
      to = read();
      if (still) once();
    };
    const onVisible = () => {
      cancelAnimationFrame(raf);
      last = 0;
      if (!document.hidden && !still) raf = requestAnimationFrame(frame);
    };
    // The page grows and shrinks (images, accordions, a new route): keep the evening in step with it.
    const grow = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(onScroll);
    grow?.observe(document.body);

    size();
    if (still) once();
    else raf = requestAnimationFrame(frame);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    if (!still) window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      cancelAnimationFrame(raf);
      grow?.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  return <canvas ref={ref} className="world-canvas" />;
}
