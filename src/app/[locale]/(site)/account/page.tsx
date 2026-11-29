import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { PasswordFields, ProfileFields } from '@/components/account/AccountForms';
import { Section } from '@/components/site/Section';
import { Link, redirect } from '@/i18n/navigation';
import { routing } from '@/i18n/routing';
import { customerRecords } from '@/lib/accounts';
import { getCurrentUser } from '@/lib/auth';
import { formatDate, formatDateRange, formatPrice } from '@/lib/format';
import { buildMetadata } from '@/lib/seo';
import { customerLogout } from './actions';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: 'account' });
  return buildMetadata({ locale, path: '/account', title: t('meta.account'), description: t('intro.login'), noindex: true });
}

const H2 = 'font-display text-[1.35rem] text-paper on-world';
const QUIET = 'inline-flex min-h-10 items-center text-[0.875rem] font-semibold text-paper underline decoration-paper/35 underline-offset-4 hover:decoration-sun';

export default async function AccountPage({ params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const user = await getCurrentUser();
  if (!user || user.role !== 'CUSTOMER') return redirect({ href: '/account/login', locale });

  const [t, { profile, bookings, inquiries }] = await Promise.all([getTranslations('account'), customerRecords(user.id)]);
  const price = (amount: { toString(): string }, currency: string) => formatPrice(amount.toString(), currency, locale) ?? `${currency} ${amount}`;

  return (
    <Section space="none" className="pb-12 pt-[5.5rem] md:pb-16 md:pt-32">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="font-display text-[clamp(1.9rem,5vw,2.5rem)] leading-tight text-paper on-world">{t('page.hello', { name: user.name })}</h1>
        <form action={customerLogout}>
          <input type="hidden" name="locale" value={locale} />
          <button type="submit" className={QUIET}>{t('action.logout')}</button>
        </form>
      </div>

      <div className="mt-6 grid items-start gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <div className="grid min-w-0 gap-5">
          <h2 className={H2}>{t('page.bookings')}</h2>
          {bookings.length === 0 && (
            <div className="glass p-5">
              <p className="text-[0.9375rem] text-sand">{t('page.noBookings')}</p>
              <Link href="/tours" className="cta mt-2">{t('page.explore')}</Link>
            </div>
          )}
          {bookings.map((b) => (
            <article key={b.id} className="glass p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="font-display text-[1.2rem] leading-snug text-paper">{b.packageTitle}</h3>
                  <p className="mt-1 text-[0.8125rem] text-mist">
                    {b.reference} · {t('page.travellers', { adults: b.adults, children: b.children })} · {b.travelStart ? formatDateRange(b.travelStart, b.travelEnd ?? b.travelStart, locale) : t('page.noDates')}
                  </p>
                </div>
                <span className="rounded-full bg-sun/20 px-2.5 py-0.5 text-xs font-semibold text-sun">{t(`booking.${b.status}`)}</span>
              </div>

              {b.agreedAmount && b.agreedCurrency && (
                <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-white/10 pt-3 text-center">
                  {([['agreed', b.agreedAmount], ['paid', b.amountPaid], ['owed', b.status === 'CANCELLED' ? null : b.agreedAmount.minus(b.amountPaid)]] as const).map(([key, amount]) => (
                    <div key={key}>
                      <dt className="text-xs text-mist">{t(`page.${key}`)}</dt>
                      <dd className="mt-0.5 text-[0.9375rem] font-semibold tabular-nums text-paper">{amount ? price(amount, b.agreedCurrency!) : '–'}</dd>
                    </div>
                  ))}
                </dl>
              )}

              {b.quotations.map((q) => (
                <div key={q.id} className="mt-3 border-t border-white/10 pt-3 text-[0.875rem]">
                  <p className="flex flex-wrap justify-between gap-2 text-paper">
                    <span>{t('page.quotation', { ref: q.reference })}</span>
                    <span className="font-semibold tabular-nums">{price(q.amount, q.currency)}</span>
                  </p>
                  {q.validUntil && q.status === 'SENT' && <p className="text-xs text-mist">{t('page.validUntil', { date: formatDate(q.validUntil, locale) })}</p>}
                  {q.details && <p className="mt-1 whitespace-pre-wrap text-sand">{q.details}</p>}
                </div>
              ))}

              {b.payments.length > 0 && (
                <ul className="mt-3 border-t border-white/10 pt-3 text-[0.8125rem] text-sand">
                  {b.payments.map((p) => (
                    <li key={p.reference} className="flex flex-wrap justify-between gap-2">
                      <span>{t(p.kind === 'REFUND' ? 'page.refund' : 'page.payment')} · {formatDate(p.paidOn, locale)} · {p.reference}</span>
                      <span className="tabular-nums">{p.kind === 'REFUND' ? '− ' : ''}{price(p.amount, p.currency)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </article>
          ))}

          <h2 className={H2}>{t('page.inquiries')}</h2>
          {inquiries.length === 0 ? (
            <p className="glass p-5 text-[0.9375rem] text-sand">{t('page.noInquiries')}</p>
          ) : (
            <ul className="glass divide-y divide-white/10 px-5">
              {inquiries.map((i) => (
                <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <span className="min-w-0">
                    <span className="block text-[0.9375rem] text-paper">{i.subject || i.reference}</span>
                    <span className="block text-xs text-mist">{i.reference} · {formatDate(i.createdAt, locale)}</span>
                  </span>
                  <span className="text-xs font-semibold text-sun">{t(`inquiry.${i.status}`)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <aside className="grid min-w-0 gap-5">
          <div className="glass p-5">
            <h2 className="mb-4 font-display text-[1.2rem] text-paper">{t('page.profile')}</h2>
            <p className="mb-3 break-all text-[0.875rem] text-mist">{user.email}</p>
            <ProfileFields name={user.name} phone={profile?.phone ?? ''} country={profile?.country ?? ''} />
          </div>
          <details className="glass p-5">
            <summary className="flex min-h-11 cursor-pointer items-center font-display text-[1.2rem] text-paper">{t('page.password')}</summary>
            <div className="mt-4"><PasswordFields /></div>
          </details>
        </aside>
      </div>
    </Section>
  );
}
