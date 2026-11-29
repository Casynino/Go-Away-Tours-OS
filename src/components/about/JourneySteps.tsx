'use client';
// "How we plan a trip": four steps on a dot-and-line timeline (an exclusive accordion made of native
// <details name>), beside a photograph that crossfades to the open step. Works without JavaScript: the first
// step is open and every step can be opened. Sits inside a glass panel on the dark world.

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { Photo } from '@/components/media/Photo';
import type { PhotoName } from '@/lib/media';
import { cn } from '@/lib/cn';

export type JourneyStep = {
  key: string;
  /** Where the request stands at this step, e.g. "Inquiry". */
  status: string;
  title: string;
  body: string;
  /** "2 of 4", already translated. */
  position: string;
  photo: PhotoName;
};

type Props = { steps: JourneyStep[]; notice: string; className?: string };

export function JourneySteps({ steps, notice, className }: Props) {
  const [active, setActive] = useState(0);
  const current = steps[active] ?? steps[0];
  if (!current) return null;
  const last = steps.length - 1;

  return (
    <div className={cn('grid gap-x-7 gap-y-4 md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] md:items-stretch', className)}>
      <div className="relative isolate aspect-[16/9] overflow-hidden rounded-[10px] bg-forest md:aspect-auto md:min-h-[19rem]">
        {steps.map((step, i) => (
          <div
            key={step.key}
            aria-hidden={i !== active}
            className={cn(
              'absolute inset-0 transition-[opacity,transform] duration-[900ms] ease-out-soft motion-reduce:transition-none',
              i === active ? 'scale-100 opacity-100' : 'scale-[1.05] opacity-0',
            )}
          >
            <Photo name={step.photo} fill quality={60} sizes="(min-width: 768px) 34vw, 92vw" className="object-cover" />
          </div>
        ))}
        <div className="absolute inset-x-0 bottom-0 h-2/3 bg-linear-to-t from-night/90 via-night/35 to-transparent" aria-hidden="true" />

        <div className="absolute inset-x-0 bottom-0 p-3.5 sm:p-4" aria-live="polite">
          <div className="flex items-end justify-between gap-4 text-paper">
            <p className="font-display text-[1.25rem] leading-none sm:text-[1.4rem]">{current.status}</p>
            <p className="text-xs tabular-nums text-paper/85">{current.position}</p>
          </div>
          <div className="mt-2.5 flex gap-1.5" aria-hidden="true">
            {steps.map((step, i) => (
              <span key={step.key} className="h-[3px] flex-1 overflow-hidden rounded-full bg-mist/30">
                <span
                  className={cn(
                    'block h-full origin-left rounded-full bg-sun transition-transform duration-700 ease-out-soft motion-reduce:transition-none',
                    i <= active ? 'scale-x-100' : 'scale-x-0',
                  )}
                />
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="min-w-0">
        <ol>
          {steps.map((step, i) => (
            <li key={step.key} className="relative pl-7">
              {/* The line runs from dot to dot: it starts at the first dot and stops at the last. */}
              <span aria-hidden="true" className={cn('absolute left-[5px] border-l border-white/15', i === 0 ? 'top-7' : 'top-0', i === last ? 'h-7' : 'bottom-0')} />
              <details
                name="journey-steps"
                open={i === 0}
                onToggle={(event) => {
                  if (event.currentTarget.open) setActive(i);
                }}
                className={cn('group/step', i < last && 'border-b border-white/10')}
              >
                <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 py-3 [&::-webkit-details-marker]:hidden">
                  <span
                    aria-hidden="true"
                    className="absolute left-0 top-[1.45rem] size-[11px] rounded-full border-2 border-sun bg-night transition-colors group-open/step:bg-sun"
                  />
                  <h3 className="min-w-0 flex-1">
                    <span className="block font-sans text-xs font-medium tracking-normal text-sun">
                      <span className="tabular-nums text-mist">{String(i + 1).padStart(2, '0')}</span>
                      <span aria-hidden="true" className="mx-1.5 text-mist/50">
                        /
                      </span>
                      {step.status}
                    </span>
                    <span className="mt-0.5 block font-display text-[1.125rem] leading-tight text-paper sm:text-[1.1875rem]">{step.title}</span>
                  </h3>
                  <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-mist transition-transform duration-300 group-open/step:rotate-180 group-open/step:text-sun" />
                </summary>
                <p className="rise-in max-w-[62ch] pb-4 pr-6 text-[0.9063rem] leading-relaxed text-sand/90">{step.body}</p>
              </details>
            </li>
          ))}
        </ol>
        <p className="mt-3 pl-7 font-script text-[1.3rem] leading-none text-sun">{notice}</p>
      </div>
    </div>
  );
}
