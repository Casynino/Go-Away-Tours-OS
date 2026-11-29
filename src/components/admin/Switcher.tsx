'use client';

import { useState, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

/**
 * One heading with a small switch beside it, such as Today / This week, or one choice per currency.
 * "box" draws it as a card; "section" puts the heading on the page above its content.
 */
export function Switcher({ title, note, tabs, panels, start = 0, action, variant = 'box', className }: { title: string; note?: string; tabs: string[]; panels: ReactNode[]; start?: number; action?: ReactNode; variant?: 'box' | 'section'; className?: string }) {
  const [at, setAt] = useState(start);
  const shown = Math.min(at, panels.length - 1);
  const box = variant === 'box';
  return (
    <section className={cn('min-w-0', box && 'panel', className)}>
      <div className={cn('flex flex-wrap items-end justify-between gap-x-4 gap-y-2', box ? 'box-head' : 'mb-2.5')}>
        <div className="min-w-0">
          <h2 className={box ? 'text-paper' : 'section-title'}>{title}</h2>
          {note && <p className="text-xs text-mist">{note}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {tabs.length > 1 && (
            <div role="group" aria-label={`${title}: choose`} className="segmented">
              {tabs.map((tab, i) => (
                <button key={tab} type="button" aria-pressed={i === shown} onClick={() => setAt(i)}>
                  {tab}
                </button>
              ))}
            </div>
          )}
          {action}
        </div>
      </div>
      <div className={cn(box && 'p-4 sm:p-5')}>{panels[shown]}</div>
    </section>
  );
}
