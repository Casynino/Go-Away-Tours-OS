import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

/**
 * How a section sits on the living backdrop.
 *  - sheet (default): an ivory panel, for almost all content.
 *  - sheet-sand: the same panel one shade warmer, to tell two neighbouring sheets apart.
 *  - window: no panel. The landscape shows through, with one short line floating on a small paper label.
 *  - night: the one dark, immersive band a page may have.
 * The names from the first build still work: paper is sheet, sand is sheet-sand, deep is night.
 */
export type SectionTone = 'sheet' | 'sheet-sand' | 'window' | 'night' | 'paper' | 'sand' | 'deep';

type Kind = 'sheet' | 'sheet-sand' | 'window' | 'night';

const KIND: Record<SectionTone, Kind> = {
  sheet: 'sheet',
  'sheet-sand': 'sheet-sand',
  window: 'window',
  night: 'night',
  paper: 'sheet',
  sand: 'sheet-sand',
  deep: 'night',
};

const SURFACE: Record<Exclude<Kind, 'window'>, string> = {
  sheet: 'sheet text-ink',
  'sheet-sand': 'sheet sheet-sand text-ink',
  night: 'sheet sheet-night text-sand',
};

const SPACE = {
  none: '',
  md: 'py-9 md:py-14 lg:py-16',
  lg: 'py-11 md:py-20 lg:py-24',
} as const;

const RINGS = [1, 1.32, 1.7, 2.14, 2.66, 3.28, 4.02, 4.9];

/** Map contour lines for the night band, drawn once and scaled outwards. Purely decorative. */
function Contours() {
  return (
    <svg
      aria-hidden
      viewBox="-520 -520 1040 1040"
      className="absolute -right-48 -top-56 h-[46rem] w-[46rem] text-mist opacity-[0.08] md:-right-32"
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
  /** Vertical padding inside the panel. "none" when the section manages its own (for example a full-bleed photo). */
  space?: keyof typeof SPACE;
  /** Drop the max width and side padding so children run to the panel's rounded edges. */
  bleed?: boolean;
  /** Paper grain on sheets, contour lines on night. On by default so no panel is a flat colour. */
  texture?: boolean;
  as?: 'section' | 'div' | 'aside';
  id?: string;
  labelledBy?: string;
  /** Goes on the outer element (use it for scroll margins and the like). */
  className?: string;
  /** Goes on the centred content column (or, in a window, on the paper label). */
  innerClassName?: string;
  children: ReactNode;
};

/**
 * A page band. Sheets and the night band are rounded panels with the same margins as the framed hero, so the
 * landscape shows around and between them; a window is a gap where it shows through.
 *
 * The outer element carries `data-surface` ("light", "dark" or "window"): SectionHeading, ButtonLink,
 * Breadcrumbs and the inline WhatsAppButton read it and pick ink or light text by themselves.
 */
export function Section({
  tone = 'sheet',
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
  const kind = KIND[tone];

  if (kind === 'window') {
    return (
      <Tag
        id={id}
        aria-labelledby={labelledBy}
        data-surface="window"
        className={cn(
          'group/section gutter-x relative flex min-h-[clamp(14rem,32dvh,19rem)] items-center justify-center py-10 md:min-h-[clamp(19rem,46dvh,30rem)] md:py-16',
          className,
        )}
      >
        <div className={cn('window-line', innerClassName)}>{children}</div>
      </Tag>
    );
  }

  const dark = kind === 'night';
  return (
    <Tag
      id={id}
      aria-labelledby={labelledBy}
      data-surface={dark ? 'dark' : 'light'}
      className={cn('group/section gutter-x gutter-t relative', className)}
    >
      <div className={cn('relative isolate mx-auto w-full max-w-[110rem] overflow-clip', SURFACE[kind], SPACE[space])}>
        {texture && (
          <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
            {dark ? <Contours /> : <div className="paper-grain absolute inset-0 opacity-[0.14]" />}
          </div>
        )}
        {bleed ? children : <div className={cn('mx-auto max-w-7xl px-4 lg:px-10', innerClassName)}>{children}</div>}
      </div>
    </Tag>
  );
}
