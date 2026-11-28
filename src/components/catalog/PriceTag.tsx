// Shows "from US$1,850" when a package has a confirmed starting price, otherwise the passed "Request a quote" label.
// Usage: <PriceTag price={pkg.startingPrice} currency={pkg.startingCurrency} fromLabel={t('from')} quoteLabel={t('requestQuote')} locale={locale} />

import { formatPrice } from '@/lib/format';
import { cn } from '@/lib/cn';

export type PriceTagProps = {
  /** Stored amount as a string. Null (or anything that is not a positive number) means no confirmed price. */
  price: string | null;
  currency: string | null;
  fromLabel: string;
  quoteLabel: string;
  locale?: string;
  /** Surface it sits on. */
  tone?: 'night' | 'paper';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
};

const AMOUNT: Record<NonNullable<PriceTagProps['size']>, string> = {
  sm: 'text-lg',
  md: 'text-[1.4rem]',
  lg: 'text-[2rem]',
};

export function PriceTag({ price, currency, fromLabel, quoteLabel, locale = 'en', tone = 'night', size = 'md', className }: PriceTagProps) {
  const amount = price !== null && currency && Number(price) > 0 ? formatPrice(price, currency, locale) : null;

  if (!amount) {
    return (
      <span className={cn('font-semibold', size === 'sm' ? 'text-sm' : 'text-[0.95rem]', tone === 'night' ? 'text-sun' : 'text-teal', className)}>
        {quoteLabel}
      </span>
    );
  }

  return (
    <span className={cn('inline-flex items-baseline gap-1.5', className)}>
      <span className={cn('text-[0.8rem]', tone === 'night' ? 'text-mist' : 'text-ink/65')}>{fromLabel}</span>
      <span className={cn('font-display leading-none', AMOUNT[size], tone === 'night' ? 'text-paper' : 'text-ink')}>{amount}</span>
    </span>
  );
}
