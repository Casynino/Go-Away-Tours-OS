import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/cn';

export type Crumb = { label: string; href?: string };

/** "auto" follows the Section the trail sits in; on a photo or outside a Section it is light. */
type Tone = 'auto' | 'night' | 'paper';

const INK: Record<'trail' | 'slash' | 'link' | 'here', Record<Tone, string>> = {
  trail: { auto: 'text-mist', night: 'text-mist', paper: 'text-mist' },
  slash: { auto: 'text-mist/45', night: 'text-mist/45', paper: 'text-mist/45' },
  link: {
    auto: 'hover:text-paper hover:decoration-sun',
    night: 'hover:text-paper hover:decoration-sun',
    paper: 'hover:text-paper hover:decoration-sun',
  },
  here: { auto: 'text-paper', night: 'text-paper', paper: 'text-paper' },
};

type Props = { items: Crumb[]; tone?: Tone; className?: string };

/** Visual breadcrumb trail. The last item is the current page; the JSON-LD version lives in src/lib/seo.ts. */
export function Breadcrumbs({ items, tone = 'auto', className }: Props) {
  const t = useTranslations('common');
  if (items.length === 0) return null;

  return (
    <nav aria-label={t('breadcrumbs')} className={className}>
      <ol className={cn('flex flex-wrap items-center gap-x-2 gap-y-1 text-sm', INK.trail[tone])}>
        {items.map((item, i) => {
          const last = i === items.length - 1;
          return (
            <li key={`${item.label}-${i}`} className="flex min-w-0 items-center gap-2">
              {i > 0 && (
                <span aria-hidden className={INK.slash[tone]}>
                  /
                </span>
              )}
              {item.href && !last ? (
                <Link
                  href={item.href}
                  className={cn(
                    'inline-flex min-h-11 items-center underline decoration-transparent underline-offset-4 transition-colors',
                    INK.link[tone],
                  )}
                >
                  {item.label}
                </Link>
              ) : (
                <span aria-current={last ? 'page' : undefined} className={cn('inline-flex min-h-11 items-center truncate', last && INK.here[tone])}>
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
