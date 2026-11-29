import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Search } from 'lucide-react';
import { PageHeader } from '@/components/admin/PageHeader';
import { Card } from '@/components/admin/requests/parts';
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
      <form role="search" className="relative mb-4 max-w-sm">
        <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-mist" />
        <input type="search" name="q" defaultValue={q} maxLength={80} placeholder="Name, email or phone" aria-label="Search" className="field !pl-9" />
      </form>
      {list.length === 0 ? (
        <p className="panel p-8 text-center text-mist">{q ? 'Nothing matches that search.' : 'No customers yet.'}</p>
      ) : (
        <ul className="grid gap-2.5">
          {list.map((p) => (
            <li key={p.key} className="panel p-4 sm:px-5">
              <p className="font-semibold text-paper">
                {p.name}
                {p.email && registered.has(p.email) && <span className="ml-2 rounded-full bg-lagoon/25 px-2 py-0.5 text-xs font-medium text-mist">Has an account</span>}
              </p>
              <p className="break-all text-sm text-mist">{[p.email, p.phone, p.country].filter(Boolean).join(' · ')}</p>
              <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
                {p.requests.map((r) => (
                  <Link key={r.href} href={r.href} className="inline-flex min-h-9 items-center text-xs font-semibold text-sun">
                    {r.reference} <span className="ml-1.5 font-normal text-mist">{formatDate(r.at, 'en')}</span>
                  </Link>
                ))}
              </p>
            </li>
          ))}
        </ul>
      )}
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
