'use client';
// "How we plan a trip": four steps on a dot-and-line timeline (an exclusive accordion made of native
// <details name>), beside a photograph that crossfades to the open step. Works without JavaScript: the first
// step is open and every step can be opened. Place it on a paper sheet (the dots are filled with paper).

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
    <div className={cn('grid gap-x-12 gap-y-5 lg:grid-cols-12 lg:items-start', className)}>
      <div className="lg:sticky lg:top-24 lg:col-span-5">
        <div className="relative isolate aspect-[16/9] overflow-hidden rounded-[20px] bg-deep shadow-card md:rounded-card lg:aspect-[5/6]">
          {steps.map((step, i) => (
            <div
              key={step.key}
              aria-hidden={i !== active}
              className={cn(
                'absolute inset-0 transition-[opacity,transform] duration-[900ms] ease-out-soft motion-reduce:transition-none',
                i === active ? 'scale-100 opacity-100' : 'scale-[1.06] opacity-0',
              )}
            >
              <Photo name={step.photo} fill quality={60} sizes="(min-width: 1024px) 38vw, 92vw" />
            </div>
          ))}
          <div className="absolute inset-x-0 bottom-0 h-2/3 bg-linear-to-t from-night/85 via-night/35 to-transparent" aria-hidden="true" />

          <div className="absolute inset-x-0 bottom-0 p-4 md:p-5 lg:p-6" aria-live="polite">
            <div className="flex items-end justify-between gap-4 text-paper">
              <p className="font-display text-[1.45rem] leading-none lg:text-[2rem]">{current.status}</p>
              <p className="text-[0.85rem] tabular-nums text-paper/85">{current.position}</p>
            </div>
            <div className="mt-3 flex gap-1.5 lg:mt-4" aria-hidden="true">
              {steps.map((step, i) => (
                <span key={step.key} className="h-[3px] flex-1 overflow-hidden rounded-full bg-paper/30">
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
        <p className="mt-4 hidden -rotate-2 font-script text-[1.6rem] leading-none text-teal md:inline-block">{notice}</p>
      </div>

      <ol className="lg:col-span-7 lg:pl-2">
        {steps.map((step, i) => (
          <li key={step.key} className="relative pl-8 md:pl-11">
            {/* The line runs from dot to dot: it starts at the first dot and stops at the last. */}
            <span
              aria-hidden="true"
              className={cn('absolute left-[5px] w-px bg-ink/15', i === 0 ? 'top-8 md:top-10' : 'top-0', i === last ? 'h-8 md:h-10' : 'bottom-0')}
            />
            <details
              name="journey-steps"
              open={i === 0}
              onToggle={(event) => {
                if (event.currentTarget.open) setActive(i);
              }}
              className={cn('group/step', i < last && 'border-b border-ink/10')}
            >
              <summary className="flex min-h-11 cursor-pointer list-none items-center gap-4 py-4 md:py-5 [&::-webkit-details-marker]:hidden">
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-[1.6rem] size-[11px] rounded-full border-2 border-teal bg-paper transition-colors group-open/step:bg-teal md:top-[2.15rem]"
                />
                <h3 className="min-w-0 flex-1">
                  <span className="block font-sans text-[0.8rem] font-semibold tracking-normal text-teal">
                    <span className="tabular-nums text-ink/45">{String(i + 1).padStart(2, '0')}</span>
                    <span aria-hidden="true" className="mx-2 text-ink/25">
                      /
                    </span>
                    {step.status}
                  </span>
                  <span className="mt-1 block text-[1.35rem] leading-tight text-ink md:text-[clamp(1.5rem,2.3vw,1.9rem)]">{step.title}</span>
                </h3>
                <ChevronDown
                  aria-hidden="true"
                  strokeWidth={1.75}
                  className="size-5 shrink-0 text-ink/45 transition-transform duration-300 group-open/step:rotate-180 group-open/step:text-teal"
                />
              </summary>
              <p className="rise-in max-w-[58ch] pb-5 pr-6 leading-relaxed text-ink/75 md:pb-7 md:text-[1.0625rem]">{step.body}</p>
            </details>
          </li>
        ))}
      </ol>
    </div>
  );
}
