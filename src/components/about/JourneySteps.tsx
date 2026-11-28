'use client';
// "How we plan a trip": four steps as an exclusive accordion (native <details name>), with a photograph that
// crossfades to the open step. Works without JavaScript: the first step is open and every step can be opened.

import { useState } from 'react';
import { Plus } from 'lucide-react';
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

  return (
    <div className={cn('grid gap-x-12 gap-y-8 lg:grid-cols-12 lg:items-start', className)}>
      <div className="lg:sticky lg:top-28 lg:col-span-5">
        <div className="relative isolate aspect-[16/10] overflow-hidden rounded-[14px] bg-deep lg:aspect-[4/5]">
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
          <div className="card-scrim absolute inset-0" aria-hidden="true" />

          <div className="absolute inset-x-0 bottom-0 p-5 lg:p-6" aria-live="polite">
            <div className="flex items-end justify-between gap-4 text-paper">
              <p className="font-display text-[1.7rem] leading-none lg:text-[2rem]">{current.status}</p>
              <p className="text-sm tabular-nums text-sand/90">{current.position}</p>
            </div>
            <div className="mt-4 flex gap-1.5" aria-hidden="true">
              {steps.map((step, i) => (
                <span key={step.key} className="h-0.5 flex-1 overflow-hidden bg-paper/30">
                  <span
                    className={cn(
                      'block h-full origin-left bg-sun transition-transform duration-700 ease-out-soft motion-reduce:transition-none',
                      i <= active ? 'scale-x-100' : 'scale-x-0',
                    )}
                  />
                </span>
              ))}
            </div>
          </div>
        </div>
        <p className="mt-4 inline-block -rotate-2 font-script text-[1.6rem] leading-none text-teal">{notice}</p>
      </div>

      <ol className="border-t border-ink/15 lg:col-span-7">
        {steps.map((step, i) => (
          <li key={step.key} className="border-b border-ink/15">
            <details
              name="journey-steps"
              open={i === 0}
              onToggle={(event) => {
                if (event.currentTarget.open) setActive(i);
              }}
              className="group/step"
            >
              <summary className="flex min-h-11 cursor-pointer list-none items-center gap-4 py-5 sm:gap-6 lg:py-6 [&::-webkit-details-marker]:hidden">
                <span
                  aria-hidden="true"
                  className="w-8 shrink-0 font-display text-xl tabular-nums text-ink/40 transition-colors group-open/step:text-teal sm:w-10"
                >
                  {String(i + 1).padStart(2, '0')}
                </span>
                <h3 className="min-w-0 flex-1">
                  <span className="block font-sans text-sm tracking-normal text-ink/60">{step.status}</span>
                  <span className="mt-0.5 block text-[clamp(1.5rem,2.6vw,2.1rem)] leading-tight text-ink">{step.title}</span>
                </h3>
                <span
                  aria-hidden="true"
                  className="grid size-10 shrink-0 place-items-center rounded-[10px] border border-ink/20 text-ink transition-colors group-open/step:border-teal group-open/step:bg-teal group-open/step:text-paper"
                >
                  <Plus className="size-5 transition-transform duration-300 group-open/step:rotate-45" strokeWidth={1.5} />
                </span>
              </summary>
              <p className="rise-in max-w-[60ch] pb-7 pl-12 pr-2 text-[1.0625rem] leading-relaxed text-ink/80 sm:pl-16">
                {step.body}
              </p>
            </details>
          </li>
        ))}
      </ol>
    </div>
  );
}
