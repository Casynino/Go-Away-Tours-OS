import type { ReactNode } from 'react';

export function PageHeader({ eyebrow, title, intro, action }: { eyebrow?: string; title: string; intro?: string; action?: ReactNode }) {
  return (
    <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1 className="mt-1.5 text-[clamp(1.9rem,4.5vw,2.6rem)] leading-tight text-paper">{title}</h1>
        {intro && <p className="mt-2 max-w-2xl text-[0.95rem] text-mist">{intro}</p>}
      </div>
      {action}
    </header>
  );
}
