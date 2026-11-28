import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/cn';

export type Crumb = { label: string; href?: string };

type Props = { items: Crumb[]; tone?: 'night' | 'paper'; className?: string };

/** Visual breadcrumb trail. The last item is the current page; the JSON-LD version lives in src/lib/seo.ts. */
export function Breadcrumbs({ items, tone = 'night', className }: Props) {
  const t = useTranslations('common');
  if (items.length === 0) return null;
  const night = tone === 'night';

  return (
    <nav aria-label={t('breadcrumbs')} className={className}>
      <ol className={cn('flex flex-wrap items-center gap-x-2 gap-y-1 text-sm', night ? 'text-mist' : 'text-ink/65')}>
        {items.map((item, i) => {
          const last = i === items.length - 1;
          return (
            <li key={`${item.label}-${i}`} className="flex min-w-0 items-center gap-2">
              {i > 0 && (
                <span aria-hidden className={night ? 'text-mist/45' : 'text-ink/30'}>
                  /
                </span>
              )}
              {item.href && !last ? (
                <Link
                  href={item.href}
                  className={cn(
                    'inline-flex min-h-11 items-center underline decoration-transparent underline-offset-4 transition-colors',
                    night ? 'hover:text-paper hover:decoration-sun' : 'hover:text-ink hover:decoration-teal',
                  )}
                >
                  {item.label}
                </Link>
              ) : (
                <span
                  aria-current={last ? 'page' : undefined}
                  className={cn('inline-flex min-h-11 items-center truncate', last && (night ? 'text-paper' : 'text-ink'))}
                >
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
