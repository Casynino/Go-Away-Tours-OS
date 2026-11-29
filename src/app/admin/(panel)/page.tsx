import type { BookingStatus } from '@prisma/client';
import Link from 'next/link';
import { BookOpen, CalendarCheck, Check, ChevronRight, CircleDashed, CircleHelp, Contact, ExternalLink, FilePen, Inbox, MapPin, Plus, Route, ShieldAlert, UsersRound } from 'lucide-react';
import { AreaChart } from '@/components/admin/AreaChart';
import { Box, LinkRows, StatCard } from '@/components/admin/cards';
import { Donut } from '@/components/admin/charts';
import { formatDateTime, StatusBadge, travellerText } from '@/components/admin/requests/parts';
import { bookingTone } from '@/components/admin/requests/tones';
import { Photo } from '@/components/media/Photo';
import { buttonClass } from '@/components/ui/Button';
import { requireStaff } from '@/lib/auth';
import { db } from '@/lib/db';
import { formatDate } from '@/lib/format';
import { money, today } from '@/lib/money';
import { can } from '@/lib/permissions';
import { BOOKING_STATUS_LABELS } from '@/lib/request-status';
import { requestScope } from '@/lib/requests';
import { lastMonths, moneyByMonth, requestsByMonth } from '@/lib/reports';
import { emailIsConfigured, getSettings } from '@/lib/settings';

const GROUPS: Array<{ label: string; statuses: BookingStatus[] }> = [
  { label: 'New', statuses: ['NEW_INQUIRY', 'QUOTATION_REQUESTED'] },
  { label: 'Talking', statuses: ['QUOTATION_SENT', 'AWAITING_CONFIRMATION'] },
  { label: 'Confirmed', statuses: ['CONFIRMED', 'DEPOSIT_PAID', 'FULLY_PAID'] },
  { label: 'Finished', statuses: ['COMPLETED', 'CANCELLED'] },
];
const CONFIRMED = GROUPS[2].statuses;

export default async function OverviewPage({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const user = await requireStaff('dashboard.view');
  const { denied } = await searchParams;
  const bookingScope = requestScope(user, 'booking');
  const inquiryScope = requestScope(user, 'inquiry');
  const seesMoney = can(user.role, 'reports.view');
  const settings = await getSettings();
  const day = new Date(`${today()}T00:00:00Z`);
  const month = new Date(day.getTime() + 30 * 86_400_000);
  const months = lastMonths(6);

  // Each person sees numbers only for the work their role covers; booking staff only for their own.
  const requests = bookingScope
    ? await Promise.all([
        db.booking.groupBy({ by: ['status'], where: bookingScope, _count: { _all: true } }),
        inquiryScope ? db.inquiry.count({ where: { ...inquiryScope, status: 'NEW' } }) : 0,
        db.booking.aggregate({ where: { ...bookingScope, status: { in: CONFIRMED }, travelStart: { gte: day, lte: month } }, _sum: { adults: true, children: true }, _count: { _all: true } }),
        db.booking.findMany({ where: { ...bookingScope, status: { in: CONFIRMED }, travelStart: { gte: day } }, orderBy: { travelStart: 'asc' }, take: 6, select: { id: true, fullName: true, packageTitle: true, travelStart: true, status: true, adults: true, children: true } }),
        db.booking.findMany({ where: { ...bookingScope, status: { in: GROUPS[0].statuses } }, orderBy: { createdAt: 'asc' }, take: 6, select: { id: true, fullName: true, packageTitle: true, createdAt: true } }),
        inquiryScope ? db.inquiry.findMany({ where: { ...inquiryScope, status: 'NEW' }, orderBy: { createdAt: 'asc' }, take: 6, select: { id: true, fullName: true, subject: true, createdAt: true } }) : [],
      ])
    : null;

  const content = !bookingScope
    ? await Promise.all([
        db.tourPackage.count({ where: { status: 'PUBLISHED' } }),
        db.tourPackage.count({ where: { status: 'DRAFT' } }),
        db.destination.count({ where: { status: 'PUBLISHED' } }),
        db.faq.count({ where: { isPublished: true } }),
        db.travelGuide.count({ where: { status: 'PUBLISHED' } }),
        db.teamMember.count({ where: { isPublished: true } }),
      ])
    : null;

  const finance = seesMoney
    ? await Promise.all([
        moneyByMonth(months),
        db.booking.groupBy({ by: ['agreedCurrency'], where: { status: { in: CONFIRMED }, agreedAmount: { not: null } }, _sum: { agreedAmount: true, amountPaid: true } }),
        requestsByMonth(months),
        db.user.count({ where: { role: 'CUSTOMER' } }),
      ])
    : null;

  const count = (statuses: BookingStatus[]) => (requests ? requests[0].filter((r) => statuses.includes(r.status)).reduce((n, r) => n + r._count._all, 0) : 0);
  const waiting = requests
    ? [
        ...requests[4].map((b) => ({ href: `/admin/bookings/${b.id}`, title: b.fullName, about: b.packageTitle, at: b.createdAt })),
        ...requests[5].map((i) => ({ href: `/admin/inquiries/${i.id}`, title: i.fullName, about: i.subject ?? 'Message', at: i.createdAt })),
      ]
        .sort((a, b) => a.at.getTime() - b.at.getTime())
        .slice(0, 6)
    : [];
  const waitingCount = requests ? count(GROUPS[0].statuses) + requests[1] : 0;

  const published = await db.tourPackage.count({ where: { status: 'PUBLISHED' } });
  const setup = [
    { done: Boolean(settings.company.phone || settings.company.whatsapp), label: 'Add the company phone or WhatsApp number', href: '/admin/settings' },
    { done: Boolean(settings.company.email), label: 'Add the company email address', href: '/admin/settings' },
    { done: Boolean(settings.company.bookingEmail || settings.site.notifyEmails.length), label: 'Add the booking email address', href: '/admin/settings' },
    { done: emailIsConfigured(), label: 'Connect the email service (set by the developer)', href: null },
    { done: published > 0, label: 'Publish the first trip', href: '/admin/content/trips' },
  ];
  const remaining = setup.filter((s) => !s.done).length;
  const firstName = user.name.split(/\s+/)[0];
  const dateLine = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Africa/Dar_es_Salaam' }).format(new Date());
  const thisMonth = finance?.[0].map((c) => ({ currency: c.currency, value: c.byMonth.at(-1) ?? 0 })) ?? [];

  return (
    <div className="grid gap-3 sm:gap-4">
      {denied && (
        <p role="alert" className="panel flex items-center gap-3 !border-danger/40 p-4 text-sm text-danger-soft">
          <ShieldAlert className="size-5 shrink-0" aria-hidden />
          Your role does not have access to that page.
        </p>
      )}

      {/* Greeting */}
      <section className="panel relative isolate overflow-hidden p-5 sm:p-7">
        {/* The photograph fades into the card, with no edge where it starts. */}
        <div aria-hidden className="absolute inset-y-0 right-0 -z-10 w-3/4 [-webkit-mask-image:linear-gradient(to_right,transparent,#000_70%)] [mask-image:linear-gradient(to_right,transparent,#000_70%)] sm:w-3/5">
          <Photo name="giraffes-balloon" alt="" fill sizes="60vw" quality={60} className="object-cover opacity-45" />
        </div>
        <p className="text-sm text-mist">{dateLine}</p>
        <h1 className="mt-1 text-[1.6rem] leading-tight text-paper sm:text-[2.1rem]">Karibu, {firstName}</h1>
        <div className="mt-4 flex flex-wrap gap-2">
          {bookingScope && (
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
        <Link href={waiting[0]?.href.startsWith('/admin/inquiries') ? '/admin/inquiries?view=new' : '/admin/bookings?view=open'} className="panel flex min-h-13 items-center gap-3 px-4 py-2 text-sm font-semibold text-paper">
          <span aria-hidden className="size-2 shrink-0 rounded-full bg-sun" />
          <span className="flex-1">{waitingCount} {waitingCount === 1 ? 'request is' : 'requests are'} waiting for an answer</span>
          <ChevronRight aria-hidden className="size-4 text-mist" />
        </Link>
      )}

      {/* Money on confirmed trips */}
      {finance && (
        <Box title="Money" note="Confirmed trips, each currency on its own" link={{ href: '/admin/reports', label: 'Reports' }}>
          {finance[1].length === 0 ? (
            <p className="text-sm text-mist">No confirmed trip has an agreed price yet.</p>
          ) : (
            <ul className="grid gap-5">
              {finance[1].map((row) => {
                const currency = row.agreedCurrency!;
                const agreed = row._sum.agreedAmount!;
                const paid = row._sum.amountPaid!;
                const share = agreed.gt(0) ? Math.min(100, Math.max(0, paid.div(agreed).times(100).toNumber())) : 0;
                return (
                  <li key={currency}>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-4">
                      {[
                        ['Agreed', money(agreed, currency), 'text-paper'],
                        ['Received', money(paid, currency), 'text-success'],
                        ['Still owed', money(agreed.minus(paid), currency), 'text-sun'],
                        ['Received this month', money(thisMonth.find((m) => m.currency === currency)?.value ?? 0, currency), 'text-paper'],
                      ].map(([label, value, colour]) => (
                        <p key={label} className="min-w-0">
                          <span className="block text-xs text-mist">{label}</span>
                          <span className={`block break-words text-xl font-bold tabular-nums sm:text-2xl ${colour}`}>{value}</span>
                        </p>
                      ))}
                    </div>
                    <span aria-hidden className="mt-3 block h-2 overflow-hidden rounded-full bg-sun/35">
                      <span className="block h-full rounded-full bg-[#0f9d76]" style={{ width: `${share}%` }} />
                    </span>
                    <p className="mt-1.5 text-xs text-mist">{Math.round(share)}% received</p>
                  </li>
                );
              })}
            </ul>
          )}
        </Box>
      )}

      {/* Figures */}
      <section aria-label="Key numbers" className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 2xl:grid-cols-6">
        {requests && (
          <>
            <StatCard label="New inquiries" value={requests[1]} hint="not yet answered" icon={Inbox} tone="sky" href={inquiryScope ? '/admin/inquiries?view=new' : null} />
            <StatCard label="Open requests" value={count([...GROUPS[0].statuses, ...GROUPS[1].statuses])} hint="bookings not yet confirmed" icon={FilePen} tone="sun" href="/admin/bookings?view=open" />
            <StatCard label="Confirmed" value={count(CONFIRMED)} hint="trips going ahead" icon={CalendarCheck} tone="green" href="/admin/bookings?view=confirmed" />
            <StatCard label="Travellers, 30 days" value={(requests[2]._sum.adults ?? 0) + (requests[2]._sum.children ?? 0)} hint={`${requests[2]._count._all} ${requests[2]._count._all === 1 ? 'trip' : 'trips'} starting`} icon={UsersRound} tone="violet" />
            <StatCard label="Published trips" value={published} hint="on the website" icon={Route} href={can(user.role, 'tours.manage') ? '/admin/content/trips' : null} />
            {finance ? (
              <StatCard label="Customer accounts" value={finance[3]} hint="signed up" icon={Contact} href="/admin/customers" />
            ) : (
              <StatCard label="My finished trips" value={count(['COMPLETED'])} hint="completed" icon={Check} href="/admin/bookings?view=done" />
            )}
          </>
        )}
        {content && (
          <>
            <StatCard label="Published trips" value={content[0]} hint="on the website" icon={Route} tone="green" href="/admin/content/trips" />
            <StatCard label="Draft trips" value={content[1]} hint="not shown yet" icon={FilePen} tone="sun" href="/admin/content/trips" />
            <StatCard label="Destinations" value={content[2]} hint="published" icon={MapPin} tone="sky" href="/admin/content/destinations" />
            <StatCard label="Questions" value={content[3]} hint="shown" icon={CircleHelp} tone="violet" href="/admin/content/faqs" />
            <StatCard label="Travel guides" value={content[4]} hint="published" icon={BookOpen} href="/admin/content/guides" />
            <StatCard label="Team" value={content[5]} hint="people shown" icon={UsersRound} href="/admin/content/team" />
          </>
        )}
      </section>

      {/* Charts */}
      {requests && (
        <div className="grid items-start gap-3 sm:gap-4 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
          {finance && (
            <Box title="Requests" note="Received in the last 6 months">
              <AreaChart labels={months.map((m) => m.label)} series={[{ name: 'Bookings', values: finance[2].bookings }, { name: 'Inquiries', values: finance[2].inquiries }]} caption="Requests received each month" />
            </Box>
          )}
          <Box title="Where bookings stand" note="All booking requests" className={finance ? '' : 'xl:col-span-2'}>
            <Donut parts={GROUPS.map((g) => ({ label: g.label, value: count(g.statuses) }))} centre="bookings" empty="No booking requests yet." />
          </Box>
        </div>
      )}

      {/* Lists */}
      {requests && (
        <div className="grid items-start gap-3 sm:gap-4 lg:grid-cols-2">
          <Box title="Waiting for an answer" note="Oldest first">
            {waiting.length === 0 ? <p className="text-sm text-mist">Nothing is waiting.</p> : <LinkRows rows={waiting.map((w) => ({ href: w.href, title: w.title, sub: `${w.about} · ${formatDateTime(w.at)}` }))} />}
          </Box>
          <Box title="Next trips" note="Confirmed, soonest first">
            {requests[3].length === 0 ? (
              <p className="text-sm text-mist">No confirmed trip is coming up.</p>
            ) : (
              <LinkRows
                rows={requests[3].map((b) => ({
                  href: `/admin/bookings/${b.id}`,
                  title: b.fullName,
                  sub: [formatDate(b.travelStart!, 'en'), travellerText(b.adults, b.children), b.packageTitle].join(' · '),
                  end: <span className="max-sm:hidden"><StatusBadge label={BOOKING_STATUS_LABELS[b.status]} tone={bookingTone(b.status)} /></span>,
                }))}
              />
            )}
          </Box>
        </div>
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
