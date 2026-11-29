import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { Logo } from '@/components/brand/Logo';
import { Credit } from '@/components/site/Credit';
import { HowToVideo } from '@/components/site/HowToVideo';
import { getCurrentUser } from '@/lib/auth';
import { isStaffRole } from '@/lib/permissions';
import { LoginFilm } from './LoginFilm';
import { SignInGate } from './LoginForm';
import styles from './login.module.css';

export const metadata: Metadata = { title: 'Log in' };

/**
 * The door to the office. The whole page is one moving picture: the company's own evening at the
 * foot of Kilimanjaro, with the camp and its fire, the office and its sign, a safari vehicle coming
 * home along the track, elephants, giraffes and zebra, a balloon, a bush plane, and dhows on the bay
 * (see docs/scene/world.py). Over it: the logo and "Back to the website" at the top, and "Log in" with
 * its arrow at the bottom centre, so the middle of the picture stays clear.
 */
export default async function StaffLoginPage() {
  const user = await getCurrentUser();
  if (user && isStaffRole(user.role)) redirect('/admin');

  return (
    <main id="top" className={styles.stage}>
      <LoginFilm />
      <div className={styles.shade} aria-hidden />
      <SignInGate
        logo={<Logo className={styles.logo} priority />}
        exit={
          <Link href="/" className={styles.exit}>
            <ArrowLeft className="size-4" aria-hidden />
            Back to the website
          </Link>
        }
        help={<HowToVideo label="Watch how to log in (30 s)" title="How to log in" closeLabel="Close" className="mt-2" />}
        credit={<Credit label="Go Away Tours by" className="mt-1" />}
      />
    </main>
  );
}
