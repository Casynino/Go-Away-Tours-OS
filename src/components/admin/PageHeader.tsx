import type { ReactNode } from 'react';

export function PageHeader({ eyebrow, title, intro, action }: { eyebrow?: string; title: string; intro?: string; action?: ReactNode }) {
  return (
    <header className="mb-4 flex flex-wrap items-center justify-between gap-3 sm:mb-6">
      <div className="min-w-0">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1 className="mt-0.5 break-words text-[1.4rem] leading-tight text-paper sm:text-[1.75rem]">{title}</h1>
        {/* On a phone the page itself comes first; the explanation waits for wider screens. */}
        {intro && <p className="mt-1 max-w-2xl text-sm text-mist max-sm:hidden">{intro}</p>}
      </div>
      {action}
    </header>
  );
}
