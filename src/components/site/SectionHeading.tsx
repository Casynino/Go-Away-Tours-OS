import type { ComponentProps, ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/cn';

/** "auto" follows the Section it sits in (ink on sheets, light on the night band). Outside a Section it is light. */
type Tone = 'auto' | 'night' | 'paper';

const INK: Record<'title' | 'accent' | 'intro' | 'action', Record<Tone, string>> = {
  title: {
    auto: 'text-paper group-data-[surface=light]/section:text-ink',
    night: 'text-paper',
    paper: 'text-ink',
  },
  accent: {
    auto: 'text-sun group-data-[surface=light]/section:text-teal',
    night: 'text-sun',
    paper: 'text-teal',
  },
  intro: {
    auto: 'text-mist group-data-[surface=light]/section:text-ink/75',
    night: 'text-mist',
    paper: 'text-ink/75',
  },
  action: {
    auto: 'text-paper hover:text-sun group-data-[surface=light]/section:text-teal group-data-[surface=light]/section:hover:text-forest',
    night: 'text-paper hover:text-sun',
    paper: 'text-teal hover:text-forest',
  },
};

type Props = {
  eyebrow?: string;
  title: ReactNode;
  intro?: ReactNode;
  /** One short handwritten margin note. Keep it to a few words. Shown from tablets up. */
  note?: string;
  /** The "See all" link. It sits on the title's row, at the right. */
  action?: { href: ComponentProps<typeof Link>['href']; label: string };
  /** "split" puts the title left and the intro right on wide screens. */
  align?: 'left' | 'center' | 'split';
  tone?: Tone;
  as?: 'h1' | 'h2' | 'h3';
  id?: string;
  className?: string;
};

/**
 * The header of a section. On a phone it is one row, title left and "See all" right, with at most a short
 * intro under it; the eyebrow and the handwritten note join from tablets up.
 */
export function SectionHeading({
  eyebrow,
  title,
  intro,
  note,
  action,
  align = 'left',
  tone = 'auto',
  as: Heading = 'h2',
  id,
  className,
}: Props) {
  const center = align === 'center';
  const split = align === 'split';

  const actionLink = (extra?: string) =>
    action && (
      <Link
        href={action.href}
        className={cn(
          'group/action inline-flex min-h-11 shrink-0 items-center gap-1.5 whitespace-nowrap text-[0.94rem] font-semibold transition-colors',
          INK.action[tone],
          extra,
        )}
      >
        {action.label}
        <ArrowRight aria-hidden className="size-4 transition-transform duration-300 group-hover/action:translate-x-1" />
      </Link>
    );

  return (
    <div className={cn(center ? 'mx-auto max-w-3xl text-center' : split && 'grid gap-x-10 gap-y-3 lg:grid-cols-12 lg:items-end', className)}>
      <div className={cn(split && 'lg:col-span-7', !center && Boolean(action) && 'flex items-baseline justify-between gap-4')}>
        <div className={cn('min-w-0', !center && !split && 'max-w-3xl')}>
          {eyebrow && <p className={cn('mb-2.5 text-[0.72rem] font-semibold uppercase tracking-[0.16em] md:mb-3', !center && 'max-md:hidden', INK.accent[tone])}>{eyebrow}</p>}
          <Heading id={id} className={cn('text-[clamp(1.625rem,3.7vw,3rem)] leading-[1.08]', INK.title[tone])}>
            {title}
          </Heading>
          {note && (
            <p className={cn('mt-2.5 hidden -rotate-2 font-script text-[1.6rem] leading-none md:inline-block', INK.accent[tone])}>{note}</p>
          )}
        </div>
        {/* With "split" the link moves under the intro on wide screens. */}
        {!center && actionLink(split && intro ? 'lg:hidden' : undefined)}
      </div>
      {(intro || (center && action)) && (
        <div className={cn(split ? 'lg:col-span-4 lg:col-start-9 lg:pb-1.5' : 'mt-2.5 md:mt-4', center ? 'mx-auto max-w-2xl' : !split && 'max-w-2xl')}>
          {intro && <p className={cn('text-base leading-relaxed md:text-[1.0625rem]', INK.intro[tone])}>{intro}</p>}
          {center && action && <div className={cn(Boolean(intro) && 'mt-3')}>{actionLink()}</div>}
          {split && intro && action && <div className="mt-2 max-lg:hidden">{actionLink()}</div>}
        </div>
      )}
    </div>
  );
}
