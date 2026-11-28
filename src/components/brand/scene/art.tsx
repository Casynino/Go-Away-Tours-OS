/**
 * The drawings used by the dusk scene. Each one is a small inline SVG that fills its box,
 * so the scene can place, scale and move it with plain CSS transforms.
 * Animals and the vehicle are drawn facing right; flip the wrapper to turn them round.
 */

/** Scene tones: the brand teals stepped from far (hazy) to near (night), plus dusk light. */
export const TONE = {
  kiliTop: '#0b3e3d',
  kiliBase: '#2a6359',
  farHills: '#2c6659',
  planeA: '#184f4a',
  planeB: '#0f4341',
  planeC: '#0a3533',
  planeD: '#031a1a',
  farAnimal: '#07292a',
  nearAnimal: '#052322',
  ear: '#0d3b39',
  sand: '#f3eadb',
  light: '#f8d38a',
} as const;

const svgProps = {
  xmlns: 'http://www.w3.org/2000/svg',
  width: '100%',
  height: '100%',
  style: { display: 'block', overflow: 'visible' },
} as const;

/** Gradients shared by several drawings. Rendered once per scene. */
export function SceneDefs() {
  return (
    <svg width="0" height="0" className="absolute" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="gs-cloud-warm" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d2622c" stopOpacity="0.2" />
          <stop offset="1" stopColor="#f8d38a" stopOpacity="0.5" />
        </linearGradient>
        <linearGradient id="gs-cloud-cool" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a9cfc9" stopOpacity="0.1" />
          <stop offset="1" stopColor="#e8a23c" stopOpacity="0.26" />
        </linearGradient>
      </defs>
    </svg>
  );
}

/** Kilimanjaro from the plains: long shoulders, the flat Kibo summit and its ice. viewBox matches the stage. */
export function Kilimanjaro() {
  return (
    <svg {...svgProps} viewBox="100 500 1240 250" preserveAspectRatio="none">
      <defs>
        <linearGradient id="gs-kili" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={TONE.kiliTop} />
          <stop offset="0.55" stopColor="#134b48" />
          <stop offset="1" stopColor={TONE.kiliBase} />
        </linearGradient>
        <linearGradient id="gs-snow" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#a9cfc9" />
          <stop offset="0.5" stopColor="#f3eadb" />
          <stop offset="1" stopColor="#f6d9a8" />
        </linearGradient>
        <linearGradient id="gs-rim" x1="0" y1="0" x2="1" y2="0.4">
          <stop offset="0" stopColor="#e8a23c" stopOpacity="0.34" />
          <stop offset="1" stopColor="#e8a23c" stopOpacity="0.04" />
        </linearGradient>
      </defs>
      <path
        d="M100 750V730C290 706 400 650 474 598c36-26 58-44 82-50l20-8c26-5 46 2 68 0 24-3 46-7 66-2 12 2 20 6 30 10 36 14 72 46 132 78 80 42 200 80 328 100 50 7 90 11 140 14v10Z"
        fill="url(#gs-kili)"
      />
      {/* Last light on the western shoulder */}
      <path d="M740 548c36 14 72 46 132 78 80 42 200 80 328 100-150-12-270-46-360-90-44-22-74-52-100-88Z" fill="url(#gs-rim)" />
      {/* Gullies running off the summit */}
      <g fill="none" stroke="#062b2b" strokeWidth="2" strokeLinecap="round" opacity="0.3">
        <path d="M598 588c-22 30-56 58-98 84" />
        <path d="M664 592c10 32 32 64 62 94" />
        <path d="M556 584c-40 28-92 54-150 76" />
        <path d="M712 584c26 26 62 52 108 76" />
      </g>
      <path
        d="M552 550l4-2 20-8c26-5 46 2 68 0 24-3 46-7 66-2 12 2 20 6 30 10l16 8-9 9-8-5-9 17-10-12-10 16-11-14-12 20-11-15-13 17-10-16-13 13-11-11-13 16-10-14-14 11-11-9-13 10-9-7-12 6Z"
        fill="url(#gs-snow)"
        opacity="0.94"
      />
    </svg>
  );
}

/** Umbrella thorn: flat layered crown on a forked trunk. */
export function Acacia({ fill }: { fill: string }) {
  return (
    <svg {...svgProps} viewBox="0 0 220 150" fill={fill}>
      <path d="M4 50C16 30 52 16 96 14c18-6 40-6 58 2 28 4 50 16 62 32-10-4-20-5-30-3-8-5-18-6-28-2-10-6-22-6-32-1-10-5-22-5-32 0-10-5-22-4-32 1-10-4-20-3-30 1-10-2-20 1-30 6Z" />
      <path d="M104 52c2 30-2 64-8 98h18c-3-34-2-66 4-98Z" />
      <path d="M106 92C92 74 70 62 44 50l10-2c22 8 42 20 56 36Z" />
      <path d="M110 86c14-16 34-28 58-38l-9-2c-22 8-40 20-52 34Z" />
      <path d="M105 70c-6-8-16-16-28-22l8-1c10 5 18 11 23 18Z" />
    </svg>
  );
}

/** African elephant, mid stride. The legs swing from the hip (classes animate inside the SVG). */
export function Elephant({ fill = TONE.farAnimal }: { fill?: string }) {
  return (
    <svg {...svgProps} viewBox="0 0 130 90" fill={fill}>
      <path className="scene-leg scene-leg-b" d="M33 52h10l-.8 33q0 3-3 3h-3q-3 0-3-3Z" />
      <path className="scene-leg" d="M77 52h10l-1 33q0 3-3 3h-3q-3 0-3-3Z" />
      <path d="M18 40C19 28 30 20 44 20c10 0 16 3 24 2 8-1 12-5 18-8 7-4 18-3 22 6 3 7 2 14 3 22 1 10 3 20 0 30-1 5 2 8 5 7l1 3c-5 3-12 1-12-6 1-10-1-20-5-26-3-2-5 0-7 3-3 4-9 5-13 4 0 3-2 5-4 5-14 3-32 3-44-1-8-3-14-9-14-21Z" />
      <path d="M20 35c-6 5-8 16-7 25l3 1c0-8 2-16 6-21Z" />
      <path className="scene-leg" d="M20 50h12l-1 35q0 3-3 3h-4q-3 0-3-3Z" />
      <path className="scene-leg scene-leg-b" d="M64 52h12l-1 33q0 3-3 3h-4q-3 0-3-3Z" />
      <path d="M88 17c-8 3-12 14-10 26 2 9 8 13 13 9 3-9 2-24-3-35Z" fill={TONE.ear} />
      <path d="M97 51c4 6 9 8 13 6" fill="none" stroke={TONE.sand} strokeWidth="1.6" strokeLinecap="round" opacity="0.85" />
    </svg>
  );
}

const GIRAFFE_FRONT_LEG = 'M47 70h6.500c-.500 12-1 22-.900 26l-.600 22h-3l-.400-22c-.100-6-1.100-16-1.600-26Z';
const GIRAFFE_HIND_LEG = 'M17 66l9 2c-1 10-2.500 20-2.400 26l-.200 24h-3l-.400-24c-.500-8-2.500-18-3-28Z';

/** Giraffe walking: sloping back, long neck carried forward, ossicones and tail tuft. */
export function Giraffe({ fill = TONE.farAnimal }: { fill?: string }) {
  return (
    <svg {...svgProps} viewBox="0 0 80 120" fill={fill}>
      <path className="scene-leg scene-leg-b scene-leg-long" transform="translate(-5 0)" d={GIRAFFE_FRONT_LEG} />
      <path className="scene-leg scene-leg-long" transform="translate(5.500 0)" d={GIRAFFE_HIND_LEG} />
      <path d="M15 62c4-7 15-9 26-13 6-10 12-24 16-37l-1-5h2l1 4 2-4h2l-1 5c5 1 10 4 12 8 1 2-1 4-4 3-3-1-6-1-8-1-2 13-4 27-5 39 0 8-4 13-11 13-8 1-19 0-25-3-4-2-7-5-6-10Z" />
      <path d="M57 13l-5-2 4 5Z" />
      <path d="M16 62c-3.500 6-4 16-3.400 24l-1.200 6h3.200l-.700-6c-.300-8 .700-16 3.600-21Z" />
      <path className="scene-leg scene-leg-long" d={GIRAFFE_FRONT_LEG} />
      <path className="scene-leg scene-leg-b scene-leg-long" d={GIRAFFE_HIND_LEG} />
    </svg>
  );
}

/** One grazing wildebeest for the far herd line. Meant to be used inside another SVG at speck size. */
export const WILDEBEEST_PATH =
  'M4 9c3-2 8-2 12-3 2-2.500 5-3 8-2l3 1.500c2 .500 3 2 3 4l-.500 4h-1.400l-.400-3c-1 1-2 1.500-3 1.500l.300 9h-1.800l-.700-7.500-8.800.500-.300 7h-1.800l-.400-7.500C5.500 12.500 4 11.500 4 9ZM11 13l.800 7h1.800l-.400-7ZM17.500 12.500l1.200 7.500h1.800l-.800-7.500ZM4.500 8.500C3 10 2.800 12.500 3.200 15l1-.200c-.200-2 .100-3.800 1-5.300ZM27 5.500c0-2 1.500-3 3-2.500-1 .300-1.600 1.200-1.500 2.500Z';

/** Safari vehicle with its game-viewing roof raised. Windows are cut through so the dusk shows behind. */
export function Vehicle() {
  return (
    <svg {...svgProps} viewBox="0 0 120 60" fill={TONE.planeD}>
      <path
        fillRule="evenodd"
        d="M8 44V23q0-4 4-4h64q3 0 4 2l6 10 22 2q6 1 6 6v5ZM14 23v9h15v-9ZM33 23v9h15v-9ZM52 23v9h13v-9ZM69 23v9h13l-5-8q-1-1-2-1Z"
      />
      <rect x="4" y="25" width="4.500" height="14" rx="2" />
      <rect x="14" y="10" width="58" height="2.600" rx="1" />
      <rect x="17" y="12" width="1.600" height="8" />
      <rect x="42" y="12" width="1.600" height="8" />
      <rect x="67" y="12" width="1.600" height="8" />
      <rect x="84" y="17" width="1.800" height="16" rx="0.900" />
      <circle cx="30" cy="46" r="9" />
      <circle cx="92" cy="46" r="9" />
      <circle cx="30" cy="46" r="3.200" fill={TONE.planeB} />
      <circle cx="92" cy="46" r="3.200" fill={TONE.planeB} />
      <circle cx="112.500" cy="37" r="2" fill={TONE.light} />
    </svg>
  );
}

/** Hot air balloon in sand, sun and ember gores with a teal skirt. */
export function Balloon() {
  return (
    <svg {...svgProps} viewBox="0 0 60 90">
      <defs>
        <clipPath id="gs-envelope">
          <path d="M30 2c16 0 28 12 28 27 0 15-14 25-21 34H23C16 54 2 44 2 29 2 14 14 2 30 2Z" />
        </clipPath>
        <linearGradient id="gs-envelope-shade" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#031a1a" stopOpacity="0.5" />
          <stop offset="0.6" stopColor="#031a1a" stopOpacity="0.08" />
          <stop offset="1" stopColor="#fbf7f0" stopOpacity="0.16" />
        </linearGradient>
      </defs>
      <g clipPath="url(#gs-envelope)">
        <rect width="60" height="66" fill="#d2622c" />
        <ellipse cx="30" cy="30" rx="21" ry="36" fill="#f3eadb" />
        <ellipse cx="30" cy="30" rx="13" ry="36" fill="#e8a23c" />
        <ellipse cx="30" cy="30" rx="5" ry="36" fill="#f3eadb" />
        <rect y="56" width="60" height="10" fill="#01595a" />
        <rect width="60" height="66" fill="url(#gs-envelope-shade)" />
      </g>
      <path d="M24 63l2.500 12M36 63l-2.500 12M30 63v12" stroke="#031a1a" strokeWidth="0.6" fill="none" />
      <rect x="25.500" y="75" width="9" height="7.500" rx="1.400" fill="#031a1a" />
      <circle className="scene-burner" cx="30" cy="66.500" r="1.600" fill={TONE.light} />
    </svg>
  );
}

/** A bird seen far off: two tapered wings. */
export function Bird() {
  return (
    <svg {...svgProps} viewBox="0 0 20 8" fill="#031a1a">
      <path d="M0 5c4-4 8-4 10 0 2-4 6-4 10 0-4-2-7.500-1.500-10 2-2.500-3.500-6-4-10-2Z" />
    </svg>
  );
}

/** A long, thin evening cloud lit from below. */
export function Cloud({ tone, shape = 'a' }: { tone: 'warm' | 'cool'; shape?: 'a' | 'b' }) {
  const fill = `url(#gs-cloud-${tone})`;
  return shape === 'a' ? (
    <svg {...svgProps} viewBox="0 0 440 40" preserveAspectRatio="none">
      <path d="M0 24c40-10 90-14 150-12 30-8 80-10 120-4 50-2 110 4 170 14-50 6-110 8-170 7-50 6-120 6-170 2-40 2-70-2-100-7Z" fill={fill} />
    </svg>
  ) : (
    <svg {...svgProps} viewBox="0 0 300 30" preserveAspectRatio="none">
      <path d="M0 18c30-8 70-12 110-9 40-6 80-4 110 2 30 0 60 4 80 9-40 5-80 6-120 5-50 5-110 3-180-7Z" fill={fill} />
    </svg>
  );
}

/** A tuft of dry grass for the foreground edge. Used inside a plane SVG. */
export const GRASS_PATH = 'M0 16 3 3l2 13 2-10 2 10 4-15 1 15 3-9 1 9Z';
