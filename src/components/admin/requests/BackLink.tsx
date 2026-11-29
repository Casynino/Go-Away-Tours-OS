'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { goBackTo } from '@/components/nav/history';

/** "Back" on a page. Phones have it in the top bar instead. */
export function BackLink({ href, label }: { href: string; label: string }) {
  const router = useRouter();
  return (
    <Link
      href={href}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        goBackTo(router, href);
      }}
      className="mb-3 inline-flex min-h-11 items-center gap-1.5 text-sm text-mist hover:text-paper max-md:hidden print:hidden"
    >
      <ArrowLeft aria-hidden className="size-4" /> {label}
    </Link>
  );
}
