import { ArrowRight } from 'lucide-react';
import { Photo } from '@/components/media/Photo';
import { Link } from '@/i18n/navigation';
import type { HowTopic } from './topics';

/** A picture, what it is about, and the way in. Cards in a row are the same height. */
export function TopicCard({ topic, title, open }: { topic: HowTopic; title: string; open: string }) {
  return (
    <Link href={`/how-we-work/${topic.key}`} className="glass group flex h-full flex-col overflow-hidden">
      <span className="relative block aspect-[4/3] overflow-hidden">
        <Photo name={topic.photo} alt="" fill sizes="(min-width: 1024px) 22rem, 50vw" className="object-cover transition-transform duration-700 group-hover:scale-[1.05]" />
      </span>
      <span className="flex flex-1 flex-col gap-2 p-3">
        <span className="text-[0.875rem] font-semibold leading-snug text-paper sm:text-[0.9375rem]">{title}</span>
        <span className="mt-auto inline-flex items-center gap-1.5 text-xs font-semibold text-sun">
          {open}
          <ArrowRight aria-hidden className="size-3.5 transition-transform group-hover:translate-x-0.5" />
        </span>
      </span>
    </Link>
  );
}
