import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export type SectionTone = 'night' | 'deep' | 'paper' | 'sand';

const TONES: Record<SectionTone, string> = {
  night: 'bg-night text-sand',
  deep: 'bg-deep text-sand',
  paper: 'bg-paper text-ink',
  sand: 'bg-sand text-ink',
};

const SPACE = {
  none: '',
  md: 'py-12 md:py-16 lg:py-20',
  lg: 'py-16 md:py-24 lg:py-28',
} as const;

// Fine paper grain, tinted with the ink colour. Tiles seamlessly.
const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .05 0 0 0 0 .12 0 0 0 0 .12 0 0 0 .55 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")";

const RINGS = [1, 1.32, 1.7, 2.14, 2.66, 3.28, 4.02, 4.9];

/** Map contour lines, drawn once and scaled outwards. Purely decorative. */
function Contours({ light }: { light: boolean }) {
  return (
    <svg
      aria-hidden
      viewBox="-520 -520 1040 1040"
      className={cn(
        'pointer-events-none absolute -right-48 -top-56 -z-10 h-[46rem] w-[46rem] md:-right-32',
        light ? 'text-teal opacity-[0.09]' : 'text-mist opacity-[0.08]',
      )}
      fill="none"
      stroke="currentColor"
    >
      {RINGS.map((s, i) => (
        <path
          key={s}
          d="M0-100C45-108 98-62 104-8 110 48 62 98 6 104-52 110-104 60-108 2-112-52-48-92 0-100Z"
          transform={`rotate(${i * 9}) scale(${s})`}
          vectorEffect="non-scaling-stroke"
          strokeWidth="1"
        />
      ))}
    </svg>
  );
}

type Props = {
  tone?: SectionTone;
  /** Vertical padding. "none" when the section manages its own (for example a full-bleed photo). */
  space?: keyof typeof SPACE;
  /** Drop the max width and side padding so children can run edge to edge. */
  bleed?: boolean;
  /** Grain on light tones, contour lines on dark ones. On by default so no section is a flat colour. */
  texture?: boolean;
  as?: 'section' | 'div' | 'aside';
  id?: string;
  labelledBy?: string;
  className?: string;
  innerClassName?: string;
  children: ReactNode;
};

/** A page band with the right surface, padding, max width and safe-area margins. */
export function Section({
  tone = 'night',
  space = 'lg',
  bleed = false,
  texture = true,
  as: Tag = 'section',
  id,
  labelledBy,
  className,
  innerClassName,
  children,
}: Props) {
  const light = tone === 'paper' || tone === 'sand';
  return (
    <Tag id={id} aria-labelledby={labelledBy} className={cn('relative isolate overflow-clip', TONES[tone], SPACE[space], className)}>
      {texture && light && (
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 opacity-[0.16]" style={{ backgroundImage: GRAIN }} />
      )}
      {texture && <Contours light={light} />}
      {bleed ? children : <div className={cn('mx-auto max-w-7xl px-safe lg:px-10', innerClassName)}>{children}</div>}
    </Tag>
  );
}
