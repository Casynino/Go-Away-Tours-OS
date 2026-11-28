import type { ComponentProps, ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/cn';

type Props = {
  eyebrow?: string;
  title: ReactNode;
  intro?: ReactNode;
  /** One short handwritten margin note. Keep it to a few words. */
  note?: string;
  action?: { href: ComponentProps<typeof Link>['href']; label: string };
  /** "split" puts the title left and the intro and action right on wide screens. */
  align?: 'left' | 'center' | 'split';
  tone?: 'night' | 'paper';
  as?: 'h1' | 'h2' | 'h3';
  id?: string;
  className?: string;
};

export function SectionHeading({
  eyebrow,
  title,
  intro,
  note,
  action,
  align = 'left',
  tone = 'night',
  as: Heading = 'h2',
  id,
  className,
}: Props) {
  const night = tone === 'night';
  const center = align === 'center';
  const split = align === 'split';

  const actionLink = action && (
    <Link
      href={action.href}
      className={cn(
        'group/action inline-flex min-h-11 items-center gap-2 border-b pb-0.5 font-semibold transition-colors',
        night ? 'border-sun/50 text-paper hover:border-sun' : 'border-teal/40 text-teal hover:border-teal',
      )}
    >
      {action.label}
      <ArrowRight aria-hidden className="size-4 transition-transform duration-300 group-hover/action:translate-x-1" />
    </Link>
  );

  return (
    <div
      className={cn(
        split ? 'grid gap-x-10 gap-y-5 lg:grid-cols-12 lg:items-end' : 'max-w-3xl',
        center && 'mx-auto text-center',
        className,
      )}
    >
      <div className={cn(split && 'lg:col-span-7')}>
        {eyebrow && <p className={cn('eyebrow mb-4', !night && '!text-teal')}>{eyebrow}</p>}
        <Heading
          id={id}
          className={cn('text-[clamp(2rem,4.5vw,3.5rem)] leading-[1.04]', night ? 'text-paper' : 'text-ink')}
        >
          {title}
        </Heading>
        {note && (
          <p
            className={cn(
              'mt-3 inline-block -rotate-2 font-script text-[1.65rem] leading-none',
              night ? 'text-sun' : 'text-teal',
            )}
          >
            {note}
          </p>
        )}
      </div>
      {(intro || action) && (
        <div className={cn(split ? 'lg:col-span-4 lg:col-start-9 lg:pb-1.5' : 'mt-5', center && 'mx-auto max-w-2xl')}>
          {intro && (
            <p className={cn('text-[1.0625rem] leading-relaxed', night ? 'text-mist' : 'text-ink/75')}>{intro}</p>
          )}
          {actionLink && <div className={cn(Boolean(intro) && 'mt-4')}>{actionLink}</div>}
        </div>
      )}
    </div>
  );
}
