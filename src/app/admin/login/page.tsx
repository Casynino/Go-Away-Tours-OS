import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Logo } from '@/components/brand/Logo';
import { Scene } from '@/components/brand/Scene';
import { getCurrentUser } from '@/lib/auth';
import { isStaffRole } from '@/lib/permissions';
import { SignInDoor } from './LoginForm';

export const metadata: Metadata = { title: 'Staff sign in' };

export default async function StaffLoginPage() {
  const user = await getCurrentUser();
  if (user && isStaffRole(user.role)) redirect('/admin');

  return (
    <main id="top" className="flex min-h-dvh flex-col px-safe pt-safe pb-safe">
      <Scene lively />

      <div className="pt-[clamp(1.5rem,7dvh,5rem)]">
        <SignInDoor logo={<Logo className="h-[clamp(4.75rem,13dvh,7rem)] w-auto" priority />} />
      </div>

      {/* Sits on the dark foreground of the scene */}
      <p className="mt-auto pb-4 pt-10 text-center text-sm text-mist">
        Staff area.{' '}
        <Link href="/" className="font-medium text-sand underline decoration-mist/40 underline-offset-4 transition-colors hover:text-paper">
          Go to the website
        </Link>
      </p>
    </main>
  );
}
