import Link from 'next/link';
import { Check, ChevronRight, CircleDashed, ShieldAlert } from 'lucide-react';
import { PageHeader } from '@/components/admin/PageHeader';
import { requireStaff } from '@/lib/auth';
import { db } from '@/lib/db';
import { can, isStaffRole, ROLE_LABELS, ROLE_SUMMARIES } from '@/lib/permissions';
import { emailIsConfigured, getSettings } from '@/lib/settings';

const OPEN_BOOKING = ['NEW_INQUIRY', 'QUOTATION_REQUESTED', 'QUOTATION_SENT', 'AWAITING_CONFIRMATION'] as const;
const CONFIRMED = ['CONFIRMED', 'DEPOSIT_PAID', 'FULLY_PAID'] as const;

export default async function OverviewPage({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const user = await requireStaff('dashboard.view');
  const { denied } = await searchParams;

  // Booking staff only see the numbers for work assigned to them.
  const seesAll = can(user.role, 'bookings.manage');
  const mine = seesAll ? {} : { assignedToId: user.id };

  const [newInquiries, openBookings, confirmedBookings, publishedPackages, customers, settings] = await Promise.all([
    db.inquiry.count({ where: { status: 'NEW', ...mine } }),
    db.booking.count({ where: { status: { in: [...OPEN_BOOKING] }, ...mine } }),
    db.booking.count({ where: { status: { in: [...CONFIRMED] }, ...mine } }),
    db.tourPackage.count({ where: { status: 'PUBLISHED' } }),
    db.user.count({ where: { role: 'CUSTOMER' } }),
    getSettings(),
  ]);

  const stats = [
    { label: seesAll ? 'New inquiries' : 'My new inquiries', value: newInquiries },
    { label: seesAll ? 'Open booking requests' : 'My open requests', value: openBookings },
    { label: seesAll ? 'Confirmed bookings' : 'My confirmed bookings', value: confirmedBookings },
    { label: 'Published packages', value: publishedPackages },
    { label: 'Customer accounts', value: customers },
  ];

  const canSettings = can(user.role, 'settings.manage');
  const setup = [
    { done: Boolean(settings.company.phone || settings.company.whatsapp), label: 'Add the company phone or WhatsApp number', href: '/admin/settings' },
    { done: Boolean(settings.company.email), label: 'Add the company email address', href: '/admin/settings' },
    { done: settings.site.notifyEmails.length > 0, label: 'Choose who receives new inquiry emails', href: '/admin/settings' },
    { done: emailIsConfigured(), label: 'Connect the email service (set by the developer)', href: null },
    { done: publishedPackages > 0, label: 'Publish the first tour package', href: null },
  ];
  const remaining = setup.filter((s) => !s.done).length;
  const firstName = user.name.split(/\s+/)[0];

  return (
    <>
      <PageHeader eyebrow={ROLE_LABELS[user.role]} title={`Karibu, ${firstName}`} intro="Here is where the business stands right now." />

      {denied && (
        <p role="alert" className="panel mb-6 flex items-center gap-3 border-[#f08a6b]/40 p-4 text-sm text-[#f6a58c]">
          <ShieldAlert className="size-5 shrink-0" aria-hidden />
          Your role does not have access to that page.
        </p>
      )}

      <section aria-label="Key numbers" className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {stats.map((s) => (
          <div key={s.label} className="panel p-4 sm:p-5">
            <p className="font-display text-4xl leading-none text-paper tabular-nums">{s.value}</p>
            <p className="mt-2 text-[0.82rem] leading-snug text-mist">{s.label}</p>
          </div>
        ))}
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        {canSettings && (
          <section className="panel p-5 sm:p-6" aria-labelledby="setup-title">
            <div className="flex items-baseline justify-between gap-3">
              <h2 id="setup-title" className="text-2xl text-paper">
                Getting ready to launch
              </h2>
              <p className="text-sm text-mist">{remaining === 0 ? 'All done' : `${remaining} to go`}</p>
            </div>
            <ul className="mt-4 divide-y divide-mist/10">
              {setup.map((step) => {
                const row = (
                  <>
                    <span className={`grid size-6 shrink-0 place-items-center rounded-full ${step.done ? 'bg-lagoon/30 text-[#9fe0c0]' : 'text-mist/70'}`}>
                      {step.done ? <Check className="size-3.5" aria-hidden /> : <CircleDashed className="size-5" aria-hidden />}
                    </span>
                    <span className={`flex-1 text-[0.95rem] ${step.done ? 'text-mist line-through decoration-mist/40' : 'text-sand'}`}>{step.label}</span>
                    <span className="sr-only">{step.done ? '(done)' : '(not done)'}</span>
                    {!step.done && step.href && <ChevronRight className="size-4 text-mist" aria-hidden />}
                  </>
                );
                return (
                  <li key={step.label}>
                    {!step.done && step.href ? (
                      <Link href={step.href} className="flex min-h-12 items-center gap-3 rounded-lg px-1 hover:bg-white/5">
                        {row}
                      </Link>
                    ) : (
                      <div className="flex min-h-12 items-center gap-3 px-1">{row}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        <section className="panel p-5 sm:p-6" aria-labelledby="role-title">
          <p className="eyebrow">Your access</p>
          <h2 id="role-title" className="mt-1.5 text-2xl text-paper">
            {ROLE_LABELS[user.role]}
          </h2>
          {isStaffRole(user.role) && <p className="mt-2 text-[0.95rem] text-mist">{ROLE_SUMMARIES[user.role]}</p>}
          <p className="mt-4 border-t hairline pt-4 text-sm text-mist">
            Signed in as <span className="text-sand">{user.email}</span>
          </p>
        </section>
      </div>
    </>
  );
}
