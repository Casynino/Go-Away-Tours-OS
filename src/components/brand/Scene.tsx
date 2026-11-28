import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@/lib/cn';
import {
  Acacia,
  Balloon,
  Bird,
  Cloud,
  Elephant,
  Giraffe,
  GRASS_PATH,
  Kilimanjaro,
  SceneDefs,
  TONE,
  Vehicle,
  WILDEBEEST_PATH,
} from './scene/art';
import { ScenePointer } from './scene/ScenePointer';

/**
 * The drawn backdrop behind staff pages, sign-in and the 404 page: dusk over the plains below Kilimanjaro.
 *
 * It is a stack of small SVG drawings on a 1440 x 900 "stage" that is pinned to the bottom of the screen and
 * scaled to cover it (CSS length --u is one stage unit). Everything that moves is its own element animated
 * with transform or opacity only, so the browser can do it on the GPU. Keyframes live at the end of globals.css.
 *
 *  - <Scene dim />     calm: sky, stars and drifting cloud only, lowered under working screens.
 *  - <Scene />         adds the sun's glow, birds, swaying trees and the animals walking the plain.
 *  - <Scene lively />  the full world for sign-in: also the balloon, the safari vehicle and pointer parallax.
 *
 * With reduced motion every piece rests where it is drawn (all base positions are in frame).
 */

type Props = { dim?: boolean; lively?: boolean };
type Vars = CSSProperties & Record<`--${string}`, string | number>;
type Place = (x: number, y: number, w: number, h: number) => CSSProperties;

const u = (n: number) => `calc(var(--u) * ${n})`;

/** A box in stage units. */
function box(x: number, y: number, w: number, h: number): CSSProperties {
  return { position: 'absolute', left: u(x), top: u(y), width: u(w), height: u(h) };
}

/** Linear travel between two offsets (stage units) from the element's resting place. */
function travel(x0: number, x1: number, seconds: number, startAt: number, y0 = 0, y1 = 0): Vars {
  return { '--x0': x0, '--x1': x1, '--y0': y0, '--y1': y1, '--dur': `${seconds}s`, '--delay': `${-startAt}s` };
}

/* Stars: fixed positions from a small seeded generator, so the sky is the same on every render. */
function starField(seed: number, count: number): string {
  let s = seed;
  const next = () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  const stars: string[] = [];
  for (let i = 0; i < count; i += 1) {
    const x = (next() * 100).toFixed(2);
    const y = (next() ** 1.6 * 54).toFixed(2);
    const size = next() > 0.72 ? 0.6 : 0.15;
    const alpha = (0.45 + next() * 0.5).toFixed(2);
    stars.push(`${x}vw ${y}vh 0 ${size}px rgb(243 234 219 / ${alpha})`);
  }
  return stars.join(', ');
}
const STAR_GROUPS = [starField(11, 12), starField(47, 12), starField(83, 11), starField(131, 11), starField(197, 10)];

type FlockBird = { x: number; y: number; w: number };
const HIGH_FLOCK: FlockBird[] = [
  { x: 0, y: 40, w: 14 },
  { x: 16, y: 20, w: 12 },
  { x: 21, y: 64, w: 11 },
  { x: 38, y: 6, w: 12 },
  { x: 45, y: 48, w: 10 },
  { x: 64, y: 30, w: 11 },
  { x: 82, y: 62, w: 9 },
];
const LOW_FLOCK: FlockBird[] = [
  { x: 0, y: 30, w: 8 },
  { x: 22, y: 0, w: 9 },
  { x: 40, y: 50, w: 7 },
  { x: 62, y: 18, w: 8 },
  { x: 84, y: 60, w: 7 },
];

/** Far herd on the horizon: [x, scale, facing]. */
const HERD: Array<[number, number, 1 | -1]> = [
  [286, 0.38, 1],
  [304, 0.4, -1],
  [596, 0.4, 1],
  [612, 0.36, -1],
  [634, 0.42, 1],
  [649, 0.38, 1],
  [676, 0.4, -1],
  [700, 0.36, 1],
  [712, 0.42, 1],
  [741, 0.38, -1],
  [1010, 0.4, 1],
  [1030, 0.36, 1],
  [1056, 0.4, -1],
];

const ELEPHANTS = [
  { x: 0, h: 40, stride: 1.5 },
  { x: 63, h: 19, stride: 0.95 },
  { x: 96, h: 28, stride: 1.2 },
  { x: 150, h: 37, stride: 1.45 },
];
const GIRAFFES = [
  { x: 0, h: 54, stride: 1.7 },
  { x: 44, h: 35, stride: 1.25 },
  { x: 80, h: 49, stride: 1.6 },
];

function Flock({ birds }: { birds: FlockBird[] }) {
  return (
    <>
      {birds.map((bird, i) => (
        <span
          key={i}
          className="scene-flap absolute"
          style={{ left: `${bird.x}%`, top: `${bird.y}%`, width: u(bird.w), height: u(bird.w * 0.4), animationDelay: `${-i * 0.17}s` }}
        >
          <Bird />
        </span>
      ))}
    </>
  );
}

/** One depth of the land: a full-width band that can drift and lean as a whole. Children use stage coordinates. */
function Plane({
  top,
  height,
  depth,
  amp,
  seconds,
  moving,
  children,
}: {
  top: number;
  height: number;
  depth: number;
  amp: number;
  seconds: number;
  moving: boolean;
  children: (place: Place) => ReactNode;
}) {
  const style: Vars = { ...box(-60, top, 1560, height), '--amp': amp, '--dur': `${seconds}s` };
  return (
    <div data-depth={depth} className={cn(moving && 'scene-drift')} style={style}>
      {children((x, y, w, h) => box(x + 60, y - top, w, h))}
    </div>
  );
}

const ACACIA_RATIO = 150 / 220;

/** An acacia standing at (x, footY), swaying from its base when the scene is allowed to move. */
function Tree({ place, x, footY, w, sway, seconds, fill }: { place: Place; x: number; footY: number; w: number; sway: boolean; seconds: number; fill: string }) {
  const h = w * ACACIA_RATIO;
  return (
    <div className={cn(sway && 'scene-sway')} style={{ ...place(x, footY - h, w, h), animationDuration: `${seconds}s` }}>
      <Acacia fill={fill} />
    </div>
  );
}

/** A walking animal inside its group: stands on the group's bottom edge and faces left. */
function Walker({ x, w, h, stride, index, children }: { x: number; w: number; h: number; stride: number; index: number; children: ReactNode }) {
  const style: Vars = { left: u(x), width: u(w), height: u(h), '--stride': `${stride}s`, animationDelay: `${-index * 0.4}s` };
  return (
    <div className="scene-step absolute bottom-0" style={style}>
      <div className="size-full -scale-x-100">{children}</div>
    </div>
  );
}

export function Scene({ dim = false, lively = false }: Props) {
  const alive = !dim;

  return (
    <div aria-hidden className="scene pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-night">
      <SceneDefs />

      <div className="scene-world absolute inset-0">
        <div className="scene-sky absolute inset-0" />
        <div className="scene-sky-late absolute inset-0" />

        <div className="scene-stage">
          {/* Sun and its light */}
          <div data-depth="3" style={box(552, 296, 620, 620)}>
            <div className={cn('scene-glow size-full', alive && 'scene-breathe')} />
          </div>
          <div data-depth="3" className="scene-sun" style={box(826, 570, 72, 72)} />

          {/* Evening cloud, drifting east */}
          <div className="scene-travel" style={{ ...box(700, 610, 360, 33), ...travel(-1150, 800, 260, 90) }}>
            <Cloud tone="warm" />
          </div>
          <div className="scene-travel" style={{ ...box(260, 652, 300, 28), ...travel(-640, 1260, 320, 200) }}>
            <Cloud tone="warm" shape="b" />
          </div>
          <div className="scene-travel" style={{ ...box(980, 468, 440, 38), ...travel(-1500, 520, 380, 120) }}>
            <Cloud tone="cool" />
          </div>
          <div className="scene-travel" style={{ ...box(180, 398, 300, 28), ...travel(-560, 1320, 430, 300) }}>
            <Cloud tone="cool" shape="b" />
          </div>

          {alive && (
            <>
              <div className="scene-travel opacity-80" style={{ ...box(980, 372, 150, 70), ...travel(620, -1300, 86, 30, 30, -50) }}>
                <Flock birds={HIGH_FLOCK} />
              </div>
              <div className="scene-travel opacity-70" style={{ ...box(740, 566, 90, 40), ...travel(-900, 800, 112, 58, 20, -30) }}>
                <Flock birds={LOW_FLOCK} />
              </div>
            </>
          )}

          <div data-depth="5" style={box(100, 500, 1240, 250)}>
            <Kilimanjaro />
          </div>

          {lively && (
            <div className="scene-travel" style={{ ...box(1000, 440, 44, 66), ...travel(-1160, 520, 190, 112, 24, -26) }}>
              <div className="scene-bob size-full">
                <Balloon />
              </div>
            </div>
          )}

          {/* Warm haze lying on the horizon */}
          <div className={cn('scene-haze', alive && 'scene-haze-breathe')} style={box(-60, 640, 1560, 120)} />

          {/* Far plain: low hills, the herd line, and the animals walking home */}
          <Plane top={650} height={120} depth={8} amp={3} seconds={46} moving={alive}>
            {(place) => (
              <>
                <svg className="absolute inset-0 size-full" viewBox="-60 650 1560 120" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
                  <g fill={TONE.farHills} opacity="0.85">
                    <path d="M-60 720C20 702 120 692 230 702c80 7 150 12 240 18Z" />
                    <path d="M960 718c90-14 190-26 300-22 90 4 170 12 240 22Z" />
                  </g>
                  <path d="M-60 720C100 714 240 718 400 716s300 4 460 2 320-6 440-3c100 2 160 1 200 3V770H-60Z" fill={TONE.planeA} />
                  <g fill={TONE.farAnimal}>
                    {HERD.map(([x, s, dir]) => (
                      <path key={x} d={WILDEBEEST_PATH} transform={`translate(${dir === 1 ? x : x + 34 * s} ${719.5 - 20 * s}) scale(${s * dir} ${s})`} />
                    ))}
                  </g>
                </svg>

                {alive && (
                  <>
                    {/* Elephant family, the matriarch leading */}
                    <div className="scene-travel" style={{ ...place(560, 687, 205, 40), ...travel(1040, -860, 170, 62) }}>
                      {ELEPHANTS.map((e, i) => (
                        <Walker key={e.x} x={e.x} w={(e.h * 130) / 90} h={e.h} stride={e.stride} index={i}>
                          <Elephant />
                        </Walker>
                      ))}
                    </div>
                    {/* Three giraffes, half a loop behind */}
                    <div className="scene-travel" style={{ ...place(600, 672, 116, 54), ...travel(1000, -900, 170, 147) }}>
                      {GIRAFFES.map((g, i) => (
                        <Walker key={g.x} x={g.x} w={(g.h * 80) / 120} h={g.h} stride={g.stride} index={i}>
                          <Giraffe />
                        </Walker>
                      ))}
                    </div>
                  </>
                )}
              </>
            )}
          </Plane>

          {/* The ridge the track runs along */}
          <Plane top={680} height={120} depth={12} amp={5} seconds={52} moving={alive}>
            {(place) => (
              <>
                <svg className="absolute inset-0 size-full" viewBox="-60 680 1560 120" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M-60 744C120 738 300 742 480 738S800 728 960 730s340 10 540 8V800H-60Z" fill={TONE.planeB} />
                </svg>

                {lively && (
                  <div className="scene-drive" style={place(700, 707.2, 60, 30)}>
                    <span className="scene-dust" />
                    <span className="scene-dust" style={{ animationDelay: '-0.9s' }} />
                    <span className="scene-dust" style={{ animationDelay: '-1.7s' }} />
                    <div className="scene-rattle size-full">
                      <span className="scene-beam" />
                      <Vehicle />
                    </div>
                  </div>
                )}

                <Tree place={place} x={205} footY={748} w={70} sway={alive} seconds={9} fill={TONE.planeB} />
                <Tree place={place} x={575} footY={746} w={84} sway={alive} seconds={11} fill={TONE.planeB} />
                <Tree place={place} x={1085} footY={740} w={100} sway={alive} seconds={10} fill={TONE.planeB} />
                <Tree place={place} x={1330} footY={746} w={64} sway={alive} seconds={8} fill={TONE.planeB} />
              </>
            )}
          </Plane>

          {/* Nearer ground */}
          <Plane top={660} height={200} depth={18} amp={8} seconds={58} moving={alive}>
            {(place) => (
              <>
                <svg className="absolute inset-0 size-full" viewBox="-60 660 1560 200" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
                  <g fill={TONE.planeC}>
                    <path d="M-60 792C80 786 200 782 340 780c180-3 360-10 540-10 160 0 320 6 440 12 80 4 140 8 180 10V860H-60Z" />
                    {/* Low thorn scrub along the crest */}
                    <path d="M468 780c2-9 12-13 20-9 6-7 18-6 22 2 8-2 14 3 14 9ZM1010 775c3-8 12-11 19-7 7-6 17-4 20 4 6-1 11 3 11 8ZM120 788c3-7 10-9 16-6 6-5 15-3 17 4 5 0 9 3 9 7Z" />
                  </g>
                </svg>
                <Tree place={place} x={330} footY={782} w={130} sway={alive} seconds={12} fill={TONE.planeC} />
                <Tree place={place} x={770} footY={772} w={150} sway={alive} seconds={13} fill={TONE.planeC} />
                <Tree place={place} x={1240} footY={782} w={120} sway={alive} seconds={10} fill={TONE.planeC} />
              </>
            )}
          </Plane>

          {/* Foreground, in shadow */}
          <Plane top={560} height={340} depth={26} amp={12} seconds={64} moving={alive}>
            {(place) => (
              <>
                <svg className="absolute inset-0 size-full" viewBox="-60 560 1560 340" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
                  <g fill={TONE.planeD}>
                    <path d="M-60 850C100 838 260 846 420 842s340 10 520 6 380-14 560-6V900H-60Z" />
                    {[380, 428, 548, 604, 690, 742, 815, 872, 968, 1040, 1120, 1178].map((x, i) => (
                      <path key={x} d={GRASS_PATH} transform={`translate(${x} ${828 + (i % 3) * 3}) scale(${1 + (i % 4) * 0.22})`} />
                    ))}
                  </g>
                </svg>
                <Tree place={place} x={-50} footY={852} w={400} sway={alive} seconds={15} fill={TONE.planeD} />
                <Tree place={place} x={470} footY={848} w={170} sway={alive} seconds={12} fill={TONE.planeD} />
                <Tree place={place} x={1210} footY={850} w={270} sway={alive} seconds={14} fill={TONE.planeD} />
              </>
            )}
          </Plane>
        </div>
      </div>

      {/* Stars sit outside the world so they stay put when the land moves */}
      {STAR_GROUPS.map((shadow, i) => (
        <span key={i} className="scene-star" style={{ boxShadow: shadow, animationDuration: `${3.3 + i * 0.9}s`, animationDelay: `${-i * 1.3}s` }} />
      ))}
      {lively && <span className="scene-shooting" />}

      {/* Fine grain so the flat colours feel printed rather than digital */}
      <div
        className="absolute inset-0 opacity-[0.07] mix-blend-overlay"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)'/%3E%3C/svg%3E\")",
        }}
      />
      {dim && <div className="absolute inset-0 bg-night/55" />}
      {lively && <ScenePointer />}
    </div>
  );
}
