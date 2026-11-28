'use client';
// The filter <form>. Without JavaScript it is a plain GET form; with it, pressing Apply (or Enter in the search
// box) moves to the new URL without a full reload and without jumping back to the top of the page.
// Nothing happens on a mere change of a select: a visitor using the keyboard can move through the options
// without being sent to a new page on every key press.

import { useEffect, useTransition, type ReactNode } from 'react';
import { useRouter } from '@/i18n/navigation';

type Props = { action: string; label: string; className?: string; children: ReactNode };

// FilterForm remounts this shell when the filters change (so the fields show what the URL says). The control
// that submitted is remembered here across that remount and gets the focus back.
let refocusId: string | null = null;

export function FilterFormShell({ action, label, className, children }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (!refocusId) return;
    const target = document.getElementById(refocusId);
    // Only the copy of the form that is on screen (the page renders one for wide screens and one for phones).
    if (target && target.offsetParent !== null) {
      target.focus({ preventScroll: true });
      refocusId = null;
    }
  }, []);

  function go(form: HTMLFormElement) {
    const params = new URLSearchParams();
    for (const [key, value] of new FormData(form)) {
      if (typeof value === 'string' && value.trim()) params.set(key, value.trim());
    }
    const active = document.activeElement;
    refocusId = active instanceof HTMLElement && form.contains(active) && active.id ? active.id : null;
    const qs = params.toString();
    startTransition(() => router.push(qs ? `/tours?${qs}` : '/tours', { scroll: false }));
  }

  return (
    <form
      action={action}
      method="get"
      role="search"
      aria-label={label}
      aria-busy={pending}
      className={className}
      onSubmit={(event) => {
        event.preventDefault();
        go(event.currentTarget);
      }}
    >
      {children}
    </form>
  );
}
