import type { Metadata } from 'next';
import { ChevronDown } from 'lucide-react';
import { PageHeader } from '@/components/admin/PageHeader';
import { requireStaff } from '@/lib/auth';
import { db } from '@/lib/db';
import { ROLE_LABELS, ROLE_SUMMARIES, STAFF_ROLES } from '@/lib/permissions';
import { AddStaffForm, ManageStaff } from './StaffForms';

export const metadata: Metadata = { title: 'Staff' };

const dateFmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Dar_es_Salaam' });

export default async function StaffPage() {
  const me = await requireStaff('users.manage');
  const staff = await db.user.findMany({
    where: { role: { in: [...STAFF_ROLES] } },
    orderBy: [{ isActive: 'desc' }, { name: 'asc' }],
    select: { id: true, name: true, email: true, role: true, isActive: true, lastLoginAt: true },
  });
  const roles = STAFF_ROLES.map((value) => ({ value, label: ROLE_LABELS[value], summary: ROLE_SUMMARIES[value] }));

  return (
    <>
      <PageHeader eyebrow="Staff" title="Staff accounts" intro="Each person gets their own sign-in and only the access their role needs." />

      <section aria-label="Staff members" className="grid gap-3">
        {staff.map((person) => (
          <details key={person.id} className="panel group">
            <summary className="flex min-h-16 cursor-pointer list-none items-center gap-4 p-4 sm:px-5 [&::-webkit-details-marker]:hidden">
              <span className={`grid size-10 shrink-0 place-items-center rounded-full text-sm font-bold ${person.isActive ? 'bg-teal text-paper' : 'bg-white/10 text-mist'}`}>
                {person.name.slice(0, 1).toUpperCase()}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                  <span className="truncate font-semibold text-paper">{person.name}</span>
                  {person.id === me.id && <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs text-mist">You</span>}
                  {!person.isActive && <span className="rounded-full bg-[#f08a6b]/15 px-2 py-0.5 text-xs text-[#f6a58c]">Deactivated</span>}
                </span>
                <span className="block truncate text-sm text-mist">{person.email}</span>
              </span>
              <span className="hidden text-right sm:block">
                <span className="block text-sm font-medium text-sand">{ROLE_LABELS[person.role]}</span>
                <span className="block text-xs text-mist">{person.lastLoginAt ? `Last sign-in ${dateFmt.format(person.lastLoginAt)}` : 'Has not signed in yet'}</span>
              </span>
              <ChevronDown className="size-5 shrink-0 text-mist transition-transform group-open:rotate-180" aria-hidden />
            </summary>
            <div className="px-4 pb-5 sm:px-5">
              <p className="mb-4 text-sm text-mist sm:hidden">
                {ROLE_LABELS[person.role]} · {person.lastLoginAt ? `last sign-in ${dateFmt.format(person.lastLoginAt)}` : 'has not signed in yet'}
              </p>
              <ManageStaff id={person.id} role={person.role} isActive={person.isActive} isSelf={person.id === me.id} roles={roles} />
            </div>
          </details>
        ))}
      </section>

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <section className="panel p-5 sm:p-7" aria-labelledby="add-title">
          <h2 id="add-title" className="text-2xl text-paper">
            Add a staff member
          </h2>
          <p className="mb-5 mt-1.5 text-sm text-mist">They sign in at /admin/login with this email and password.</p>
          <AddStaffForm roles={roles} />
        </section>

        <section className="panel p-5 sm:p-7" aria-labelledby="roles-title">
          <h2 id="roles-title" className="text-2xl text-paper">
            What each role can do
          </h2>
          <dl className="mt-4 space-y-3.5">
            {roles.map((r) => (
              <div key={r.value}>
                <dt className="text-sm font-semibold text-sand">{r.label}</dt>
                <dd className="text-sm text-mist">{r.summary}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </>
  );
}
