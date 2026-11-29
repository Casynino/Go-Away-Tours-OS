'use client';

import { useState } from 'react';
import Image from 'next/image';
import { ArrowUpRight } from 'lucide-react';
import { FIELDS, type Field, type LiveSite } from './work';
import styles from './nino.module.css';

/** Every live site, in equal cards, with one row of choices above to narrow them down. */
export function Gallery({ sites }: { sites: LiveSite[] }) {
  const [field, setField] = useState<Field | 'all'>('all');
  const shown = field === 'all' ? sites : sites.filter((s) => s.field === field);
  const choices: Array<[Field | 'all', string]> = [['all', 'All'], ...(Object.entries(FIELDS) as Array<[Field, string]>)];

  return (
    <>
      <div role="group" aria-label="Show" className={styles.filters}>
        {choices.map(([key, label]) => (
          <button key={key} type="button" aria-pressed={field === key} onClick={() => setField(key)}>
            {label} <span>{key === 'all' ? sites.length : sites.filter((s) => s.field === key).length}</span>
          </button>
        ))}
      </div>
      {/* The key restarts the entrance whenever the choice changes. */}
      <ul key={field} className="mt-4 grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-3">
        {shown.map((site, i) => (
          <li key={site.key} className={styles.pop} style={{ animationDelay: `${i * 55}ms` }}>
            <a href={site.url} target="_blank" rel="noopener noreferrer" className={`group ${styles.card}`}>
              <span className={styles.bar}>
                <i /><i /><i />
                <b>{new URL(site.url).hostname.replace(/^www\./, '')}</b>
              </span>
              <span className="relative block aspect-[16/10] overflow-hidden">
                <Image src={`/media/work/${site.key}.webp`} alt={`${site.name}: the home page`} fill sizes="(min-width: 1024px) 23rem, 50vw" className="object-cover object-top transition-transform duration-700 group-hover:scale-[1.08]" />
              </span>
              <span className="flex flex-1 flex-col p-2.5 sm:p-4">
                <span className="truncate font-mono text-[0.7rem] uppercase tracking-wide text-[#9aa7c4]">{site.kind}</span>
                <span className="mt-1 flex items-start gap-1">
                  <span className="line-clamp-2 min-h-[2.5em] min-w-0 flex-1 text-[0.9rem] font-bold leading-tight text-white sm:text-[1.05rem]">{site.name}</span>
                  <ArrowUpRight aria-hidden className="size-4 shrink-0 text-[#ff6a5a] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                </span>
                <span className="mt-1.5 line-clamp-3 min-h-[4.2em] text-sm leading-[1.4] text-[#aab5cd] max-sm:hidden">{site.about}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </>
  );
}
