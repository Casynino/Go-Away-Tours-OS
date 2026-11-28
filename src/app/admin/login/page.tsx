import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Logo } from '@/components/brand/Logo';
import { Scene } from '@/components/brand/Scene';
import { getCurrentUser } from '@/lib/auth';
import { isStaffRole } from '@/lib/permissions';
import { LoginForm } from './LoginForm';

export const metadata: Metadata = { title: 'Staff sign in' };

export default async function StaffLoginPage() {
  const user = await getCurrentUser();
  if (user && isStaffRole(user.role)) redirect('/admin');

  return (
    <main className="grid min-h-dvh px-safe pt-safe pb-safe lg:grid-cols-[1.1fr_minmax(0,28rem)] lg:gap-10 lg:px-16">
      <Scene />
      <section className="hidden flex-col justify-between py-14 lg:flex">
        <Logo className="h-24 w-auto self-start" priority />
        <div className="pb-[18vh]">
          <p className="font-script text-3xl text-sun">Karibu tena</p>
          <h1 className="mt-2 max-w-lg text-5xl leading-[1.05] text-paper">The office behind every journey.</h1>
        </div>
      </section>

      <section className="flex items-center justify-center py-10">
        <div className="panel rise-in w-full max-w-md p-7 sm:p-9">
          <Logo className="mx-auto mb-6 h-20 w-auto lg:hidden" priority />
          <p className="eyebrow">Staff area</p>
          <h2 className="mt-2 text-3xl text-paper">Sign in</h2>
          <p className="mb-6 mt-2 text-sm text-mist">Use the email and password given to you by your administrator.</p>
          <LoginForm />
        </div>
      </section>
    </main>
  );
}
