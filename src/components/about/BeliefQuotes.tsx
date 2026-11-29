// "What we believe" on the About page: four small glass cards, each with a strip of photograph, a title and a
// few lines. A swipe row on phones with the next card peeking in, two across on tablets, four across on wide screens.
// Usage: <BeliefQuotes label={t('beliefs.title')} beliefs={[{ key, title, body, photo }]} />

import type { PhotoName } from '@/lib/media';
import { Photo } from '@/components/media/Photo';

export type Belief = { key: string; title: string; body: string; photo: PhotoName };

type Props = { label: string; beliefs: Belief[]; className?: string };

export function BeliefQuotes({ label, beliefs, className }: Props) {
  return (
    <ul
      aria-label={label}
      className={`rail-track -mx-5 flex snap-x snap-mandatory scroll-px-5 gap-2.5 overflow-x-auto px-5 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-3 sm:overflow-visible sm:px-0 xl:grid-cols-4 ${className ?? ''}`}
    >
      {beliefs.map((belief, i) => (
        <li key={belief.key} className="w-[78%] shrink-0 snap-start sm:w-auto">
          <article className="glass flex h-full flex-col overflow-hidden">
            <div className="relative aspect-[16/7] shrink-0 overflow-hidden">
              <Photo name={belief.photo} alt="" fill quality={60} sizes="(min-width: 1280px) 22vw, (min-width: 640px) 46vw, 78vw" className="object-cover" />
            </div>
            <div className="px-4 pb-4 pt-3.5">
              <p aria-hidden className="text-[0.6875rem] font-semibold tabular-nums text-sun">
                {String(i + 1).padStart(2, '0')}
              </p>
              <h3 className="mt-0.5 font-display text-[1.1875rem] leading-tight text-paper">{belief.title}</h3>
              <p className="mt-2 text-[0.875rem] leading-relaxed text-sand/90">{belief.body}</p>
            </div>
          </article>
        </li>
      ))}
    </ul>
  );
}
