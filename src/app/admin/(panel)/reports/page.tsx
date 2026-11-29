import type { Metadata } from 'next';
import Link from 'next/link';
import { Banknote, CalendarCheck, Download, HandCoins, Inbox } from 'lucide-react';
import { PageHeader } from '@/components/admin/PageHeader';
import { AreaChart } from '@/components/admin/AreaChart';
import { BarList } from '@/components/admin/charts';
import { Box, StatCard } from '@/components/admin/cards';
import { DataTable, PaidBar, TwoLines } from '@/components/admin/DataTable';
import { Card } from '@/components/admin/requests/parts';
import { buttonClass } from '@/components/ui/Button';
import { requireStaff } from '@/lib/auth';
import { cn } from '@/lib/cn';
import { formatDate } from '@/lib/format';
import { money } from '@/lib/money';
import { bookingBreakdown, lastMonths, moneyByMonth, monthStart, outstandingBookings, requestsByMonth } from '@/lib/reports';
import { BOOKING_STATUS_LABELS } from '@/lib/request-status';

export const metadata: Metadata = { title: 'Reports' };

const PERIODS = [3, 6, 12] as const;

export default async function ReportsPage({ searchParams }: { searchParams: Promise<{ months?: string }> }) {
  await requireStaff('reports.view');
  const asked = Number((await searchParams).months);
  const count = PERIODS.find((p) => p === asked) ?? 6;
  const months = lastMonths(count);
  const labels = months.map((m) => m.label);
  const [requests, income, outstanding, breakdown] = await Promise.all([
    requestsByMonth(months),
    moneyByMonth(months),
    outstandingBookings(),
    bookingBreakdown(monthStart(months[0].key)),
  ]);
  const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);
  const list = (items: string[]) => (items.length ? items : ['Nothing yet']);

  const lines = (items: string[]) => list(items).map((item) => <span key={item} className="block text-xl sm:text-2xl">{item}</span>);

  return (
    <>
      <PageHeader
        eyebrow="Reports"
        title="How business is going"
        action={
          <a href={`/admin/reports/payments.csv?months=${count}`} className={buttonClass('secondary')}>
            <Download aria-hidden className="size-4" /> Payments spreadsheet
          </a>
        }
      />
      <nav aria-label="Period" className="tab-row mb-4">
        {PERIODS.map((p) => (
          <Link key={p} href={`/admin/reports?months=${p}`} aria-current={p === count ? 'page' : undefined} replace className={cn('inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-semibold', p === count ? 'border-sun bg-sun/15 text-paper' : 'hairline text-mist hover:text-paper')}>
            {p} months
          </Link>
        ))}
      </nav>

      <section aria-label="Totals" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard label="Booking requests" value={sum(requests.bookings)} hint="booking and price requests" icon={CalendarCheck} tone="sun" />
        <StatCard label="Inquiries" value={sum(requests.inquiries)} hint="messages and trip plans" icon={Inbox} tone="sky" />
        <StatCard label="Money received" value={lines(income.map((c) => money(c.total, c.currency)))} hint="less refunds" icon={Banknote} tone="green" />
        <StatCard label="Still owed" value={lines(outstanding.totals.map(([currency, total]) => money(total, currency)))} hint="confirmed trips, all time" icon={HandCoins} tone="rose" />
      </section>

      <div className="mt-3 grid items-start gap-3 sm:mt-4 sm:gap-4 lg:grid-cols-2">
        <Card title="Requests received" className="lg:col-span-2">
          <AreaChart labels={labels} series={[{ name: 'Bookings', values: requests.bookings }, { name: 'Inquiries', values: requests.inquiries }]} caption="Requests received each month" />
        </Card>
        {income.length === 0 ? (
          <Card title="Money received" className="lg:col-span-2"><p className="text-sm text-mist">No payments recorded in this period.</p></Card>
        ) : (
          income.map((c) => (
            <Card key={c.currency} title={`Money received in ${c.currency}`}>
              <AreaChart labels={labels} series={[{ name: c.currency, values: c.byMonth }]} caption={`Money received each month in ${c.currency}`} />
            </Card>
          ))
        )}
        <Card title="Where bookings stand">
          <BarList rows={breakdown.statuses.map((s) => ({ label: BOOKING_STATUS_LABELS[s.status], count: s.count })).sort((a, b) => b.count - a.count)} empty="No bookings in this period." />
        </Card>
        <Card title="Most requested trips">
          <BarList rows={breakdown.trips} empty="No bookings in this period." />
        </Card>
        <Box title="Who still owes" note="Confirmed and finished trips, soonest first" className="lg:col-span-2" flush>
          <DataTable
            caption="Who still owes"
            empty="Nobody owes money on a confirmed trip."
            columns={[
              { key: 'who', label: 'Customer', phone: 'title' },
              { key: 'trip', label: 'Trip', phone: 'wide' },
              { key: 'travels', label: 'Travels' },
              { key: 'paid', label: 'Paid', from: 'lg' },
              { key: 'owed', label: 'Still owes', phone: 'end', align: 'right' },
            ]}
            rows={outstanding.owing.map((b) => ({
              id: b.id,
              href: `/admin/bookings/${b.id}`,
              cells: {
                who: <TwoLines main={b.fullName} sub={<span className="tabular-nums">{b.reference}</span>} />,
                trip: <span className="text-sand">{b.packageTitle}</span>,
                travels: <span className="whitespace-nowrap text-sand">{b.travelStart ? formatDate(b.travelStart, 'en') : 'No date'}</span>,
                paid: <PaidBar text={`${money(b.amountPaid, b.agreedCurrency!)} of ${money(b.agreedAmount!, b.agreedCurrency!)}`} share={b.agreedAmount!.gt(0) ? Math.min(100, b.amountPaid.div(b.agreedAmount!).times(100).toNumber()) : 0} />,
                owed: <span className="whitespace-nowrap font-semibold tabular-nums text-sun">{money(b.owed, b.agreedCurrency!)}</span>,
              },
            }))}
          />
        </Box>
      </div>
    </>
  );
}
