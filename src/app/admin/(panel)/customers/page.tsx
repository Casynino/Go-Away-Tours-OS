import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { PageHeader } from '@/components/admin/PageHeader';
import { DataTable, TwoLines } from '@/components/admin/DataTable';
import { Card, SearchBox, StatusBadge } from '@/components/admin/requests/parts';
import { requireStaff } from '@/lib/auth';
import { db } from '@/lib/db';
import { formatDate } from '@/lib/format';
import { can } from '@/lib/permissions';
import { requestScope } from '@/lib/requests';

export const metadata: Metadata = { title: 'Customers' };

type Person = { key: string; email: string | null; name: string; phone: string | null; country: string | null; requests: Array<{ href: string; reference: string; at: Date }> };

export default async function CustomersPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const user = await requireStaff('customers.view');
  const bookingScope = requestScope(user, 'booking');
  const inquiryScope = requestScope(user, 'inquiry');
  if (!bookingScope || !inquiryScope) redirect('/admin?denied=1');
  const q = String((await searchParams).q ?? '').trim().slice(0, 80);
  const search = q ? { OR: (['fullName', 'email', 'phone'] as const).map((field) => ({ [field]: { contains: q, mode: 'insensitive' as const } })) } : {};
  const select = { id: true, reference: true, fullName: true, email: true, phone: true, country: true, createdAt: true } as const;

  // People are known by the requests they sent. Booking staff only meet the people assigned to them.
  const [bookings, inquiries, accounts, subscribers] = await Promise.all([
    db.booking.findMany({ where: { AND: [bookingScope, search] }, orderBy: { createdAt: 'desc' }, take: 500, select }),
    db.inquiry.findMany({ where: { AND: [inquiryScope, search] }, orderBy: { createdAt: 'desc' }, take: 500, select }),
    db.user.findMany({ where: { role: 'CUSTOMER' }, select: { email: true } }),
    can(user.role, 'content.manage') ? db.newsletterSubscriber.findMany({ where: { status: 'SUBSCRIBED' }, orderBy: { createdAt: 'desc' }, take: 1000, select: { email: true, createdAt: true } }) : null,
  ]);

  const people = new Map<string, Person>();
  const add = (row: (typeof bookings)[number], base: string) => {
    // Without an email, the phone number says who it is.
    const email = row.email?.toLowerCase() ?? null;
    const key = email ?? row.phone?.replace(/[^\d+]/g, '') ?? row.id;
    const person = people.get(key) ?? { key, email, name: row.fullName, phone: row.phone, country: row.country, requests: [] };
    person.phone ??= row.phone;
    person.country ??= row.country;
    person.requests.push({ href: `${base}/${row.id}`, reference: row.reference, at: row.createdAt });
    people.set(key, person);
  };
  bookings.forEach((row) => add(row, '/admin/bookings'));
  inquiries.forEach((row) => add(row, '/admin/inquiries'));
  const latest = (p: Person) => Math.max(...p.requests.map((r) => r.at.getTime()));
  const list = [...people.values()].sort((a, b) => latest(b) - latest(a));
  const registered = new Set(accounts.map((a) => a.email.toLowerCase()));

  return (
    <>
      <PageHeader eyebrow="Customers" title="People who wrote to us" />
      <section aria-label="Customer list" className="panel overflow-hidden">
        <div className="box-head flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-mist">{list.length} {list.length === 1 ? 'person' : 'people'}</p>
          <SearchBox q={q} placeholder="Name, email or phone" />
        </div>
        <DataTable
          caption="Customers"
          empty={q ? 'Nothing matches that search.' : 'No customers yet.'}
          columns={[
            { key: 'who', label: 'Name', phone: 'title' },
            { key: 'contact', label: 'Contact', phone: 'wide' },
            { key: 'country', label: 'Country', from: 'xl' },
            { key: 'requests', label: 'Requests', phone: 'wide' },
            { key: 'latest', label: 'Latest', from: 'lg' },
            { key: 'account', label: 'Account', phone: 'end', align: 'right' },
          ]}
          rows={list.map((p) => ({
            id: p.key,
            cells: {
              who: <TwoLines main={p.name} />,
              contact: (
                <>
                  <span className="block break-all text-sand">{p.email ?? p.phone}</span>
                  {p.email && p.phone && <span className="block text-xs text-mist">{p.phone}</span>}
                </>
              ),
              country: <span className="text-sand">{p.country ?? <span className="text-mist">Not given</span>}</span>,
              requests: (
                <span className="flex flex-wrap gap-x-3">
                  {p.requests.map((r) => (
                    <Link key={r.href} href={r.href} className="inline-flex min-h-9 items-center text-xs font-semibold tabular-nums text-sun">
                      {r.reference}
                    </Link>
                  ))}
                </span>
              ),
              latest: <span className="whitespace-nowrap text-xs text-mist">{formatDate(new Date(latest(p)), 'en')}</span>,
              account: p.email && registered.has(p.email) ? <StatusBadge label="Has account" tone="good" /> : <span className="text-xs text-mist">None</span>,
            },
          }))}
        />
      </section>
      {subscribers && (
        <Card title={`Newsletter sign-ups (${subscribers.length})`} className="mt-6">
          {subscribers.length === 0 ? (
            <p className="text-sm text-mist">Nobody yet.</p>
          ) : (
            <textarea readOnly rows={Math.min(8, subscribers.length + 1)} aria-label="Newsletter email addresses" className="field font-mono text-xs" value={subscribers.map((s) => s.email).join('\n')} />
          )}
        </Card>
      )}
    </>
  );
}
