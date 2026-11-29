import type { Currency, ServiceLine } from '@prisma/client';
import Link from 'next/link';
import {
  Banknote, BookOpen, CalendarCheck, Check, ChevronRight, ChevronsRight, CircleDashed, CircleHelp, ExternalLink, FilePen,
  HandCoins, Inbox, MapPin, Plus, Route, ShieldAlert, UsersRound, Wallet,
} from 'lucide-react';
import { AreaChart } from '@/components/admin/AreaChart';
import { BarChart } from '@/components/admin/BarChart';
import { Box, StatCard } from '@/components/admin/cards';
import { BarList, Donut } from '@/components/admin/charts';
import { Facts, FigureCard, LineCard, Ranking, Section, ShareList, SplitBar, TextLink } from '@/components/admin/dash';
import { DataTable, TwoLines } from '@/components/admin/DataTable';
import { formatDateTime, StatusBadge, travellerText } from '@/components/admin/requests/parts';
import { bookingTone } from '@/components/admin/requests/tones';
import { Switcher } from '@/components/admin/Switcher';
import { Photo } from '@/components/media/Photo';
import { buttonClass } from '@/components/ui/Button';
import { requireStaff } from '@/lib/auth';
import { overviewRows } from '@/lib/dashboard';
import {
  activity, addDays, addMonths, byMethod, change, currenciesInUse, daily, monthly, NEW_STATUSES, onTrip, OPEN_STATUSES,
  owing, spans, topTrips, travellersAhead, type Sums,
} from '@/lib/dashboard-figures';
import { db } from '@/lib/db';
import { formatDate, SERVICE_LINE_LABELS } from '@/lib/format';
import { money, today } from '@/lib/money';
import { can, ROLE_LABELS } from '@/lib/permissions';
import { BOOKING_STATUS_LABELS, PAYMENT_METHOD_LABELS, SEAT_HOLDING } from '@/lib/request-status';
import { requestScope } from '@/lib/requests';
import { lastMonths } from '@/lib/reports';
import { emailIsConfigured, getSettings } from '@/lib/settings';

const GROUPS = [
  { label: 'New', statuses: NEW_STATUSES },
  { label: 'Talking', statuses: ['QUOTATION_SENT', 'AWAITING_CONFIRMATION'] },
  { label: 'Confirmed', statuses: ['CONFIRMED', 'DEPOSIT_PAID', 'FULLY_PAID'] },
  { label: 'Finished', statuses: ['COMPLETED', 'CANCELLED'] },
];
const METHOD_COLOURS = { BANK_TRANSFER: '#a86fd0', MOBILE_MONEY: '#0f9d76', CARD: '#3a9ad9', CASH: '#c4821f', OTHER: '#8aa5a2' } as const;
const OWED_COLOURS = { started: '#e8705f', week: '#d9942f', month: '#3a9ad9', later: '#0f9d76', undated: '#8aa5a2' } as const;
const LINE_COLOURS: Record<ServiceLine, string> = { SAFARI: '#c4821f', KILIMANJARO: '#3a9ad9', ZANZIBAR: '#0f9d76', CULTURAL_ADVENTURE: '#a86fd0', DAY_TRIP: '#e8705f' };

const monthName = (key: string, style: 'short' | 'long' = 'short') => new Intl.DateTimeFormat('en-GB', { month: style, timeZone: 'UTC' }).format(new Date(`${key}-01T00:00:00Z`));
const dayName = (day: string) => new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const total = (values: number[]) => values.reduce((a, b) => a + b, 0);

/** An amount in each currency in use: the busiest large, any other with something in it underneath. */
function Amounts({ sums, currencies }: { sums: Sums; currencies: Currency[] }) {
  if (currencies.length === 0) return <>0</>;
  return currencies
    .filter((c, i) => i === 0 || (sums.get(c) && !sums.get(c)!.isZero()))
    .map((c, i) => (
      <span key={c} className={i ? 'block text-[0.75em] text-sand' : 'block'}>
        {money(sums.get(c) ?? 0, c)}
      </span>
    ));
}

export default async function OverviewPage({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const user = await requireStaff('dashboard.view');
  const { denied } = await searchParams;
  const { seesRequests, seesMoney, bookings, inquiries, payments } = await overviewRows(user);
  const settings = await getSettings();
  const day = today();
  const date = new Date(`${day}T00:00:00Z`);
  const now = new Date();
  const span = spans(day);
  const published = await db.tourPackage.groupBy({ by: ['serviceLine'], where: { status: 'PUBLISHED' }, _count: { _all: true } });
  const publishedTotal = published.reduce((n, row) => n + row._count._all, 0);

  const content = !seesRequests
    ? await Promise.all([
        db.tourPackage.count({ where: { status: 'DRAFT' } }),
        db.destination.count({ where: { status: 'PUBLISHED' } }),
        db.faq.count({ where: { isPublished: true } }),
        db.travelGuide.count({ where: { status: 'PUBLISHED' } }),
        db.teamMember.count({ where: { isPublished: true } }),
      ])
    : null;

  // Names for the two short lists, inside the same scope as the counts.
  const bookingScope = requestScope(user, 'booking');
  const inquiryScope = requestScope(user, 'inquiry');
  const [nextTrips, waitingBookings, waitingInquiries, staff] = await Promise.all([
    bookingScope
      ? db.booking.findMany({ where: { AND: [bookingScope, { status: { in: SEAT_HOLDING.filter((s) => s !== 'COMPLETED') }, travelStart: { gte: date } }] }, orderBy: { travelStart: 'asc' }, take: 6, select: { id: true, fullName: true, packageTitle: true, travelStart: true, status: true, adults: true, children: true } })
      : [],
    bookingScope ? db.booking.findMany({ where: { AND: [bookingScope, { status: { in: NEW_STATUSES } }] }, orderBy: { createdAt: 'asc' }, take: 6, select: { id: true, fullName: true, packageTitle: true, createdAt: true } }) : [],
    inquiryScope ? db.inquiry.findMany({ where: { AND: [inquiryScope, { status: 'NEW' }] }, orderBy: { createdAt: 'asc' }, take: 6, select: { id: true, fullName: true, subject: true, createdAt: true } }) : [],
    seesMoney ? db.user.findMany({ where: { isActive: true, role: { in: ['SUPER_ADMIN', 'MANAGER', 'BOOKING_STAFF'] } }, orderBy: { name: 'asc' }, select: { id: true, name: true, role: true } }) : [],
  ]);

  // ── Figures (src/lib/dashboard-figures.ts) ──
  const currencies = currenciesInUse(bookings, payments);
  const main = currencies[0];
  const act = (s: { from: string; to: string }) => activity(bookings, inquiries, payments, s);
  const figures = { today: act(span.today), week: act(span.week), month: act(span.month), last: act(span.lastMonth), year: act(span.year) };
  const count = (statuses: string[]) => bookings.filter((b) => statuses.includes(b.status)).length;
  const newInquiries = inquiries.filter((i) => i.status === 'NEW').length;
  const waitingCount = count(NEW_STATUSES) + newInquiries;
  const waiting = [
    ...waitingBookings.map((b) => ({ id: b.id, href: `/admin/bookings/${b.id}`, name: b.fullName, about: b.packageTitle, kind: 'Booking', at: b.createdAt })),
    ...waitingInquiries.map((i) => ({ id: i.id, href: `/admin/inquiries/${i.id}`, name: i.fullName, about: i.subject ?? 'Message', kind: 'Inquiry', at: i.createdAt })),
  ]
    .sort((a, b) => a.at.getTime() - b.at.getTime())
    .slice(0, 6);
  const away = onTrip(bookings, day);

  const thirty = daily(bookings, inquiries, day, 30);
  const average = (total(thirty.bookings) + total(thirty.inquiries)) / 30;
  const todayRequests = figures.today.bookings + figures.today.inquiries;

  const months = lastMonths(12);
  const labels = months.map((m) => m.label);
  const history = monthly(bookings, inquiries, payments, months.map((m) => m.key));
  const ahead = Array.from({ length: 12 }, (_, i) => addMonths(day.slice(0, 7), i));
  const travellersByMonth = travellersAhead(bookings, ahead);

  const owed = currencies.map((currency) => ({ currency, ...owing(bookings, currency, day) }));
  const kept = currencies.map((currency) => ({ currency, ...byMethod(payments, currency) }));

  const recent = bookings.filter((b) => b.createdAt.getTime() >= now.getTime() - 90 * 86_400_000);
  const became = recent.filter((b) => SEAT_HOLDING.includes(b.status)).length;
  const unassigned = bookings.filter((b) => OPEN_STATUSES.includes(b.status) && !b.assignedToId).length;
  const slow = bookings.filter((b) => NEW_STATUSES.includes(b.status) && b.createdAt.getTime() < now.getTime() - 2 * 86_400_000).length;

  const lineKeys = Object.keys(SERVICE_LINE_LABELS) as ServiceLine[];
  const lineMoney = [...lineKeys, null].map((line) => ({
    label: line ? SERVICE_LINE_LABELS[line] : 'Other trips',
    colour: line ? LINE_COLOURS[line] : '#8aa5a2',
    sums: activity([], [], payments.filter((p) => p.serviceLine === line), span.year).received,
  }));
  const linePeriods = [
    { label: 'This month', span: span.month },
    { label: 'This year', span: span.year },
    { label: 'All time', span: span.all },
  ];
  const usedLines = lineKeys.filter((line) => bookings.some((b) => b.serviceLine === line) || published.some((p) => p.serviceLine === line));

  const team = staff.map((person) => {
    const theirs = bookings.filter((b) => b.assignedToId === person.id);
    const theirInquiries = inquiries.filter((i) => i.assignedToId === person.id);
    const month = activity(theirs, theirInquiries, payments.filter((p) => p.assignedToId === person.id), span.month);
    return {
      ...person,
      open: theirs.filter((b) => OPEN_STATUSES.includes(b.status)).length,
      waiting: theirs.filter((b) => NEW_STATUSES.includes(b.status)).length + theirInquiries.filter((i) => i.status === 'NEW').length,
      confirmed: month.confirmed,
      received: month.received,
    };
  });
  const mainOf = (sums: Sums) => (main ? (sums.get(main)?.toNumber() ?? 0) : 0);
  const ranked = [...team].sort((a, b) => mainOf(b.received) - mainOf(a.received) || b.confirmed - a.confirmed).slice(0, 6);

  const setup = [
    { done: Boolean(settings.company.phone || settings.company.whatsapp), label: 'Add the company phone or WhatsApp number', href: '/admin/settings' },
    { done: Boolean(settings.company.email), label: 'Add the company email address', href: '/admin/settings' },
    { done: Boolean(settings.company.bookingEmail || settings.site.notifyEmails.length), label: 'Add the booking email address', href: '/admin/settings' },
    { done: emailIsConfigured(), label: 'Connect the email service (set by the developer)', href: null },
    { done: publishedTotal > 0, label: 'Publish the first trip', href: '/admin/content/trips' },
  ];
  const remaining = setup.filter((s) => !s.done).length;
  const firstName = user.name.split(/\s+/)[0];
  const dateLine = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Africa/Dar_es_Salaam' }).format(now);
  const mainText = (sums: Sums) => (main ? money(sums.get(main) ?? 0, main) : '0');
  const moved = (a: Sums, b: Sums) => change(mainOf(a), mainOf(b));

  const periods = [
    { tab: 'Today', now: figures.today },
    { tab: 'This week', now: figures.week },
    { tab: 'This month', now: figures.month },
  ];
  const bookingsDonut = (
    <Box title="Where bookings stand" note="All booking requests">
      <Donut parts={GROUPS.map((g) => ({ label: g.label, value: count(g.statuses) }))} centre="bookings" empty="No booking requests yet." />
    </Box>
  );
  const pair = 'grid grid-cols-1 items-start gap-4 sm:gap-5 xl:grid-cols-2';
  const six = 'grid grid-cols-2 gap-3 md:grid-cols-3 min-[85rem]:grid-cols-6';

  return (
    <div className="grid grid-cols-1 gap-4 sm:gap-5">
      {denied && (
        <p role="alert" className="panel flex items-center gap-3 !border-danger/40 p-4 text-sm text-danger-soft">
          <ShieldAlert className="size-5 shrink-0" aria-hidden />
          Your role does not have access to that page.
        </p>
      )}

      {/* Greeting */}
      <section className="panel relative isolate flex flex-wrap items-center justify-between gap-4 overflow-hidden p-5 sm:px-7 sm:py-6">
        {/* The photograph fades into the card, with no edge where it starts. */}
        <div aria-hidden className="absolute inset-y-0 right-0 -z-10 w-3/4 [-webkit-mask-image:linear-gradient(to_right,transparent,#000_70%)] [mask-image:linear-gradient(to_right,transparent,#000_70%)] sm:w-3/5">
          <Photo name="giraffes-balloon" alt="" fill sizes="60vw" quality={60} className="object-cover opacity-45" />
        </div>
        <div className="min-w-0">
          <h1 className="text-[1.5rem] leading-tight text-paper sm:text-[2rem]">
            <span className="font-medium text-sand">Karibu,</span> {firstName}
          </h1>
          <p className="mt-1 text-sm text-mist">{dateLine}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {seesRequests && (
            <Link href="/admin/bookings/new" className={buttonClass('primary')}>
              <Plus aria-hidden className="size-4" /> Add booking
            </Link>
          )}
          <Link href="/" className={buttonClass('secondary', 'md', '!bg-night/60')}>
            <ExternalLink aria-hidden className="size-4" /> Website
          </Link>
        </div>
      </section>

      {waitingCount > 0 && (
        <Link href={waiting[0]?.kind === 'Inquiry' ? '/admin/inquiries?view=new' : '/admin/bookings?view=open'} className="panel flex min-h-13 items-center gap-3 px-4 py-2 text-sm font-semibold text-paper">
          <span aria-hidden className="size-2 shrink-0 rounded-full bg-sun" />
          <span className="flex-1">{waitingCount} {waitingCount === 1 ? 'request is' : 'requests are'} waiting for an answer</span>
          <ChevronRight aria-hidden className="size-4 text-mist" />
        </Link>
      )}

      {/* All money kept, and how it came in */}
      {seesMoney &&
        (kept.length ? kept : [null]).map((row) => {
          const todays = row && figures.today.received.get(row.currency);
          return (
            <Link key={row?.currency ?? 'none'} href="/admin/reports" className="panel grid items-center gap-4 p-4 sm:p-5 md:grid-cols-[auto_minmax(0,1fr)_auto] md:gap-8">
              <span className="block md:min-w-60 md:border-r md:border-white/10 md:pr-8">
                <span className="section-title block font-semibold">Money received</span>
                <span className="mt-1 block text-[1.9rem] font-bold leading-tight tabular-nums text-paper sm:text-[2.2rem]">{row ? money(row.total, row.currency) : '0'}</span>
                <span className="block text-xs text-mist">{todays && !todays.isZero() ? <span className="text-success">{money(todays, row.currency)} today</span> : 'No change today'}</span>
              </span>
              <SplitBar
                empty="No payment has been recorded yet."
                parts={(row?.parts ?? []).map((p) => ({ label: PAYMENT_METHOD_LABELS[p.method], value: money(p.amount, row!.currency), amount: p.amount.toNumber(), colour: METHOD_COLOURS[p.method] }))}
              />
              <ChevronsRight aria-hidden className="hidden size-5 text-mist md:block" />
              <span className="sr-only">Open reports</span>
            </Link>
          );
        })}

      {seesRequests && (
        <Section
          title="Today"
          note="Since midnight in Moshi"
          side={
            <p className={`rounded-full px-3 py-1 text-xs font-semibold ${todayRequests >= average ? 'bg-success/15 text-success' : 'bg-danger/16 text-danger-soft'}`}>
              {plural(todayRequests, 'request')} · daily average {average.toLocaleString('en-GB', { maximumFractionDigits: 1 })}
            </p>
          }
        >
          <div className={six}>
            {seesMoney ? (
              <StatCard label="Received" value={<Amounts sums={figures.today.received} currencies={currencies} />} hint={plural(figures.today.payments, 'payment')} icon={Banknote} tone="green" />
            ) : (
              <StatCard label="Finished trips" value={count(['COMPLETED'])} hint="mine, all time" icon={Check} tone="green" href="/admin/bookings?view=done" />
            )}
            <StatCard label="Booking requests" value={figures.today.bookings} hint={`${count(OPEN_STATUSES)} open in all`} icon={CalendarCheck} tone="sun" href="/admin/bookings?view=open" />
            <StatCard label="Inquiries" value={figures.today.inquiries} hint={`${newInquiries} not answered`} icon={Inbox} tone="sky" href="/admin/inquiries?view=new" />
            <StatCard label="Confirmed" value={figures.today.confirmed} hint="trips agreed today" icon={CalendarCheck} tone="violet" href="/admin/bookings?view=confirmed" />
            <StatCard label="Travellers" value={figures.today.travellers} hint="on trips agreed today" icon={UsersRound} tone="rose" />
            <StatCard label="Away now" value={away.travellers} hint={`${plural(away.trips, 'trip')} under way`} icon={Route} tone="green" />
          </div>
        </Section>
      )}

      {seesRequests && (
        <Switcher
          variant="section"
          title="At a glance"
          tabs={periods.map((p) => p.tab)}
          start={1}
          action={seesMoney ? <TextLink href="/admin/reports">Open reports</TextLink> : undefined}
          panels={periods.map(({ tab, now: period }) => {
            const columns = [
              ...(seesMoney
                ? [
                    { label: 'Money received', sub: plural(period.payments, 'payment'), value: <Amounts sums={period.received} currencies={currencies} />, colour: 'text-success' },
                    { label: 'Value confirmed', sub: plural(period.confirmed, 'trip'), value: <Amounts sums={period.value} currencies={currencies} />, colour: 'text-paper' },
                  ]
                : [{ label: 'Trips confirmed', sub: plural(period.travellers, 'traveller'), value: period.confirmed, colour: 'text-success' }]),
              { label: 'Requests', sub: `${plural(period.bookings, 'booking')} · ${plural(period.inquiries, 'inquiry', 'inquiries')}`, value: period.bookings + period.inquiries, colour: 'text-paper' },
            ];
            return (
              <dl key={tab} className={`panel grid divide-y divide-white/8 md:divide-x md:divide-y-0 ${columns.length === 3 ? 'md:grid-cols-3' : 'md:grid-cols-2'}`}>
                {columns.map((c) => (
                  <div key={c.label} className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5">
                    <dt>
                      <span className="block text-[0.7rem] font-semibold uppercase tracking-wide text-mist">{c.label}</span>
                      <span className="block text-xs text-mist/80">{c.sub}</span>
                    </dt>
                    <dd className={`text-right text-lg font-bold tabular-nums ${c.colour}`}>{c.value}</dd>
                  </div>
                ))}
              </dl>
            );
          })}
        />
      )}

      {seesRequests && (
        <Section title={`${monthName(day.slice(0, 7), 'long')} · against ${monthName(span.lastMonth.from.slice(0, 7))}`} side={seesMoney ? <TextLink href="/admin/reports">Money report</TextLink> : undefined}>
          <div className={six}>
            {seesMoney && (
              <>
                <FigureCard label="Money received" value={<Amounts sums={figures.month.received} currencies={currencies} />} icon={Banknote} tone="sky" delta={moved(figures.month.received, figures.last.received)} note={`last month ${mainText(figures.last.received)}`} />
                <FigureCard label="Value confirmed" value={<Amounts sums={figures.month.value} currencies={currencies} />} icon={Wallet} tone="green" delta={moved(figures.month.value, figures.last.value)} note={`last month ${mainText(figures.last.value)}`} />
              </>
            )}
            <FigureCard label="Booking requests" value={figures.month.bookings} icon={CalendarCheck} tone="sun" delta={change(figures.month.bookings, figures.last.bookings)} note={`last month ${figures.last.bookings}`} />
            <FigureCard label="Inquiries" value={figures.month.inquiries} icon={Inbox} tone="violet" delta={change(figures.month.inquiries, figures.last.inquiries)} note={`last month ${figures.last.inquiries}`} />
            <FigureCard label="Trips confirmed" value={figures.month.confirmed} icon={Check} tone="green" delta={change(figures.month.confirmed, figures.last.confirmed)} note={`last month ${figures.last.confirmed}`} />
            {seesMoney ? (
              <FigureCard label="Still owed" value={<Amounts sums={new Map(owed.map((o) => [o.currency, o.owed]))} currencies={currencies} />} icon={HandCoins} tone="rose" note="confirmed and finished trips" href="/admin/reports" />
            ) : (
              <FigureCard label="Travellers confirmed" value={figures.month.travellers} icon={UsersRound} tone="rose" delta={change(figures.month.travellers, figures.last.travellers)} note={`last month ${figures.last.travellers}`} />
            )}
          </div>
        </Section>
      )}

      {content && (
        <div className={six}>
          <StatCard label="Published trips" value={publishedTotal} hint="on the website" icon={Route} tone="green" href="/admin/content/trips" />
          <StatCard label="Draft trips" value={content[0]} hint="not shown yet" icon={FilePen} tone="sun" href="/admin/content/trips" />
          <StatCard label="Destinations" value={content[1]} hint="published" icon={MapPin} tone="sky" href="/admin/content/destinations" />
          <StatCard label="Questions" value={content[2]} hint="shown" icon={CircleHelp} tone="violet" href="/admin/content/faqs" />
          <StatCard label="Travel guides" value={content[3]} hint="published" icon={BookOpen} href="/admin/content/guides" />
          <StatCard label="Team" value={content[4]} hint="people shown" icon={UsersRound} href="/admin/content/team" />
        </div>
      )}

      {seesMoney && (
        <div className="grid grid-cols-1 items-start gap-4 sm:gap-5 xl:grid-cols-[minmax(0,2.1fr)_minmax(0,1fr)]">
          {currencies.length ? (
            <Switcher
              title="Money in and value confirmed"
              note="The last twelve months"
              tabs={currencies}
              panels={currencies.map((c) => (
                <AreaChart key={c} labels={labels} caption={`Value confirmed and money received each month in ${c}`} series={[{ name: `Value confirmed (${c})`, values: history.map((m) => m.value.get(c)?.toNumber() ?? 0) }, { name: `Received (${c})`, values: history.map((m) => m.received.get(c)?.toNumber() ?? 0) }]} />
              ))}
            />
          ) : (
            <Box title="Money in and value confirmed">
              <p className="text-sm text-mist">No agreed price or payment yet.</p>
            </Box>
          )}
          <Box title="Business health" note="Where things stand today">
            <Facts
              rows={[
                ...owed.filter((o) => o.agreed.gt(0)).map((o) => ({ label: `Agreed money collected (${o.currency})`, value: `${Math.round(o.covered.div(o.agreed).times(100).toNumber())}%`, tone: 'good' as const })),
                { label: 'Requests that became trips, 90 days', value: recent.length ? `${Math.round((became / recent.length) * 100)}%` : '–' },
                { label: 'New requests waiting over 2 days', value: String(slow), tone: slow ? ('bad' as const) : ('good' as const), href: '/admin/bookings?view=open' },
                { label: 'Open requests nobody has', value: String(unassigned), tone: unassigned ? ('warn' as const) : ('good' as const), href: '/admin/bookings?view=unassigned' },
                { label: 'Travellers booked ahead', value: String(total(travellersByMonth)) },
                { label: 'Trips on the website', value: String(publishedTotal), href: '/admin/content/trips' },
              ]}
            />
          </Box>
        </div>
      )}

      {seesRequests && (
        <div className={pair}>
          <Box title="Requests and confirmations" note="Booking requests received and trips agreed">
            <BarChart labels={labels} caption="Booking requests and confirmed trips each month" series={[{ name: 'Requests', values: history.map((m) => m.bookings) }, { name: 'Confirmed', values: history.map((m) => m.confirmed) }]} colours={[0, 2]} />
          </Box>
          {seesMoney && currencies.length > 0 ? (
            <Switcher
              title="Money still owed"
              note="By when the trip starts"
              tabs={currencies}
              action={<TextLink href="/admin/reports">Who owes</TextLink>}
              panels={owed.map((o) => (
                <div key={o.currency}>
                  <p className="mb-3 text-2xl font-bold tabular-nums text-paper">{money(o.owed, o.currency)}</p>
                  <ShareList
                    empty="Nobody owes money on a confirmed trip."
                    parts={o.parts.map((p) => ({ label: p.label, sub: plural(p.count, 'booking'), value: money(p.amount, o.currency), amount: p.amount.toNumber(), colour: OWED_COLOURS[p.key] }))}
                  />
                </div>
              ))}
            />
          ) : (
            bookingsDonut
          )}
        </div>
      )}

      {seesRequests && (
        <div className={pair}>
          {seesMoney && currencies.length > 0 && (
            <Switcher
              title="Where the money comes from"
              note="Received this year, by kind of trip"
              tabs={currencies}
              panels={currencies.map((c) => (
                <ShareList
                  key={c}
                  empty="No money received this year."
                  parts={lineMoney
                    .map((l) => ({ label: l.label, colour: l.colour, amount: l.sums.get(c)?.toNumber() ?? 0 }))
                    .filter((p) => p.amount !== 0)
                    .sort((a, b) => b.amount - a.amount)
                    .map((p) => ({ ...p, value: money(p.amount, c), sub: 'less refunds' }))}
                  note={`${money(figures.year.received.get(c) ?? 0, c)} in all this year`}
                />
              ))}
            />
          )}
          <Box title="Travellers booked ahead" note="By the month their trip starts" className={seesMoney && currencies.length > 0 ? '' : 'xl:col-span-2'}>
            <AreaChart labels={ahead.map((key) => `${monthName(key)} ${key.slice(2, 4)}`)} caption="Confirmed travellers for the next twelve months" series={[{ name: 'Travellers', values: travellersByMonth }]} />
          </Box>
        </div>
      )}

      {seesRequests && (
        <Box title="Requests, last 30 days" note="Day by day">
          <AreaChart
            head="Day"
            labels={thirty.days.map(dayName)}
            ticks={thirty.days.map((d, i) => ((29 - i) % 7 === 0 ? dayName(d) : ''))}
            caption="Requests received each day"
            series={[{ name: 'Bookings', values: thirty.bookings }, { name: 'Inquiries', values: thirty.inquiries }]}
          />
        </Box>
      )}

      {seesMoney && (
        <div className="grid grid-cols-1 items-start gap-4 sm:gap-5 lg:grid-cols-2 min-[85rem]:grid-cols-3">
          {currencies.length > 0 && bookingsDonut}
          <Box title="Top staff" note="Received this month on their bookings">
            <Ranking empty="No staff yet." rows={ranked.map((p) => ({ name: p.name, value: mainText(p.received), amount: mainOf(p.received), sub: `${plural(p.confirmed, 'trip')} confirmed` }))} />
          </Box>
          <Box title="Most requested trips" note="The last 90 days" className="lg:col-span-2 min-[85rem]:col-span-1">
            <BarList rows={topTrips(bookings, { from: addDays(day, -89), to: day })} empty="No requests in this time." />
          </Box>
        </div>
      )}

      {/* The two lists staff work from */}
      {seesRequests && (
        <div className="grid grid-cols-1 items-start gap-4 sm:gap-5 2xl:grid-cols-2">
          <Box title="Waiting for an answer" note="Oldest first" flush link={{ href: '/admin/bookings?view=open', label: 'All open' }}>
            <DataTable
              caption="Requests waiting for an answer"
              empty="Nothing is waiting."
              columns={[
                { key: 'who', label: 'Customer', phone: 'title' },
                { key: 'about', label: 'About', phone: 'wide' },
                { key: 'at', label: 'Received', phone: 'wide', from: 'lg' },
                { key: 'kind', label: 'Type', phone: 'end', align: 'right' },
              ]}
              rows={waiting.map((w) => ({ id: w.id, href: w.href, cells: { who: <TwoLines main={w.name} />, about: <span className="text-sand">{w.about}</span>, at: <span className="text-xs text-mist">{formatDateTime(w.at)}</span>, kind: <StatusBadge label={w.kind} tone="new" /> } }))}
            />
          </Box>
          <Box title="Next trips" note="Confirmed, soonest first" flush link={{ href: '/admin/bookings?view=confirmed', label: 'All confirmed' }}>
            <DataTable
              caption="Next confirmed trips"
              empty="No confirmed trip is coming up."
              columns={[
                { key: 'who', label: 'Customer', phone: 'title' },
                { key: 'trip', label: 'Trip', phone: 'wide' },
                { key: 'date', label: 'Starts', phone: 'wide' },
                { key: 'status', label: 'Status', phone: 'end', align: 'right' },
              ]}
              rows={nextTrips.map((b) => ({
                id: b.id,
                href: `/admin/bookings/${b.id}`,
                cells: {
                  who: <TwoLines main={b.fullName} sub={travellerText(b.adults, b.children)} />,
                  trip: <span className="text-sand">{b.packageTitle}</span>,
                  date: <span className="whitespace-nowrap text-sand">{formatDate(b.travelStart!, 'en')}</span>,
                  status: <StatusBadge label={BOOKING_STATUS_LABELS[b.status]} tone={bookingTone(b.status)} />,
                },
              }))}
            />
          </Box>
        </div>
      )}

      {seesMoney && usedLines.length > 0 && (
        <Switcher
          variant="section"
          title="Kinds of trips"
          note="Travellers ahead and website trips are as of today"
          tabs={linePeriods.map((p) => p.label)}
          start={1}
          panels={linePeriods.map((period) => (
            <div key={period.label} className="grid grid-cols-1 gap-3 sm:gap-4 xl:grid-cols-2">
              {usedLines.map((line) => {
                const rows = bookings.filter((b) => b.serviceLine === line);
                const inTime = activity(rows, [], payments.filter((p) => p.serviceLine === line), period.span);
                const top = topTrips(rows, period.span, 1)[0];
                return (
                  <LineCard
                    key={line}
                    name={SERVICE_LINE_LABELS[line]}
                    colour={LINE_COLOURS[line]}
                    period={period.label}
                    tiles={[
                      { label: 'Requests', value: inTime.bookings },
                      { label: 'Confirmed', value: inTime.confirmed, sub: plural(inTime.travellers, 'traveller') },
                      { label: 'Received', value: <Amounts sums={inTime.received} currencies={currencies} /> },
                      { label: 'Travellers ahead', value: total(travellersAhead(rows, ahead)) },
                      { label: 'On website', value: published.find((p) => p.serviceLine === line)?._count._all ?? 0, sub: 'trips' },
                      { label: 'Top trip', value: <span className="line-clamp-2 text-sm">{top?.label ?? '–'}</span>, sub: top ? plural(top.count, 'request') : 'none yet' },
                    ]}
                  />
                );
              })}
            </div>
          ))}
        />
      )}

      {seesMoney && team.length > 0 && (
        <Box title="Team performance" note="Who has work, who is waiting, what came in this month" flush link={can(user.role, 'users.manage') ? { href: '/admin/users', label: 'Staff' } : undefined}>
          <DataTable
            caption="Team performance"
            empty="No staff yet."
            columns={[
              { key: 'who', label: 'Staff', phone: 'title' },
              { key: 'open', label: 'Open bookings' },
              { key: 'confirmed', label: 'Confirmed this month' },
              { key: 'received', label: 'Received this month', phone: 'wide' },
              { key: 'status', label: 'Status', phone: 'end', align: 'right' },
            ]}
            rows={team.map((p) => ({
              id: p.id,
              cells: {
                who: <TwoLines main={p.name} sub={ROLE_LABELS[p.role]} />,
                open: <span className="tabular-nums text-sand">{p.open}</span>,
                confirmed: <span className="tabular-nums text-sand">{p.confirmed}</span>,
                received: <span className="tabular-nums text-sand"><Amounts sums={p.received} currencies={currencies} /></span>,
                status: <StatusBadge label={p.waiting ? `${p.waiting} waiting` : 'Clear'} tone={p.waiting ? 'new' : 'good'} />,
              },
            }))}
          />
        </Box>
      )}

      {can(user.role, 'settings.manage') && remaining > 0 && (
        <Box title="Getting ready to launch" note={`${remaining} to go`}>
          <ul className="divide-y divide-mist/10">
            {setup.map((step) => {
              const row = (
                <>
                  <span className={`grid size-6 shrink-0 place-items-center rounded-full ${step.done ? 'bg-lagoon/30 text-success' : 'text-mist/70'}`}>
                    {step.done ? <Check className="size-3.5" aria-hidden /> : <CircleDashed className="size-5" aria-hidden />}
                  </span>
                  <span className={`flex-1 text-sm ${step.done ? 'text-mist line-through decoration-mist/40' : 'text-sand'}`}>{step.label}</span>
                  <span className="sr-only">{step.done ? '(done)' : '(not done)'}</span>
                  {!step.done && step.href && <ChevronRight className="size-4 text-mist" aria-hidden />}
                </>
              );
              return (
                <li key={step.label}>
                  {!step.done && step.href ? (
                    <Link href={step.href} className="flex min-h-12 items-center gap-3 hover:bg-white/5">{row}</Link>
                  ) : (
                    <div className="flex min-h-12 items-center gap-3">{row}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </Box>
      )}
    </div>
  );
}
