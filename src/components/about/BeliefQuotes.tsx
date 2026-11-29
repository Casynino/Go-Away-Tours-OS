// "What we believe" on the About page: a pinned heading on the left and a rail of photo cards that runs off the
// right edge of the sheet. On phones it is a plain swipe row with the next card peeking in.
// Usage: <BeliefQuotes headingId="beliefs-heading" heading={<SectionHeading … />} beliefs={[{ key, title, body, photo }]} labels={…} />

import type { ReactNode } from 'react';
import type { PhotoName } from '@/lib/media';
import { Photo } from '@/components/media/Photo';
import { Rail } from '@/components/motion/Rail';
import { Section } from '@/components/site/Section';

export type Belief = { key: string; title: string; body: string; photo: PhotoName };

type Props = {
  headingId: string;
  heading: ReactNode;
  beliefs: Belief[];
  labels: { list: string; previous: string; next: string };
};

const two = (n: number) => String(n).padStart(2, '0');

export function BeliefQuotes({ headingId, heading, beliefs, labels }: Props) {
  return (
    <Section tone="sheet-sand" labelledBy={headingId}>
      <div className="grid gap-x-12 gap-y-6 lg:grid-cols-12 lg:gap-y-8">
        <div className="lg:col-span-4 lg:pt-2">{heading}</div>

        <div className="min-w-0 lg:col-span-8">
          <Rail
            label={labels.list}
            prevLabel={labels.previous}
            nextLabel={labels.next}
            tone="paper"
            bleed
            progress
            itemClassName="flex w-[80%] sm:w-[46%] lg:w-[46%] xl:w-[42%]"
            gapClassName="gap-3.5 lg:gap-5"
          >
            {beliefs.map((belief, i) => (
              <article key={belief.key} className="flex w-full flex-col overflow-hidden rounded-[20px] border border-ink/8 bg-paper shadow-card md:rounded-card">
                <div className="relative aspect-[16/10] overflow-hidden">
                  <Photo name={belief.photo} alt="" fill quality={60} sizes="(min-width: 1024px) 28vw, (min-width: 640px) 44vw, 78vw" />
                  <p
                    aria-hidden
                    className="absolute left-3 top-3 rounded-full bg-paper/92 px-2.5 py-1 text-[0.75rem] font-semibold tabular-nums leading-none text-ink"
                  >
                    {two(i + 1)} <span className="text-ink/45">/ {two(beliefs.length)}</span>
                  </p>
                </div>
                <div className="flex grow flex-col p-5 lg:p-6">
                  <h3 className="text-[1.45rem] leading-[1.12] text-ink lg:text-[1.7rem]">{belief.title}</h3>
                  <p className="mt-2.5 text-[0.97rem] leading-relaxed text-ink/75 lg:mt-3 lg:text-base">{belief.body}</p>
                </div>
              </article>
            ))}
          </Rail>
        </div>
      </div>
    </Section>
  );
}
