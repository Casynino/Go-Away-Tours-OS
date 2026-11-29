'use client';

import { useState } from 'react';
import Image from 'next/image';
import { ArrowUpRight } from 'lucide-react';
import { FIELDS, type Field, type LiveSite } from './work';
import styles from './nino.module.css';

/** Every live site, all one size, with a row of words above to narrow them down. */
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
      <ul key={field} className="mt-4 grid grid-cols-2 gap-x-3 gap-y-5 sm:gap-x-4 lg:grid-cols-3">
        {shown.map((site, i) => (
          <li key={site.key} className={styles.pop} style={{ animationDelay: `${i * 55}ms` }}>
            <a href={site.url} target="_blank" rel="noopener noreferrer" className="group block">
              <span className={styles.thumb}>
                <Image src={`/media/work/${site.key}.webp`} alt={`${site.name}: the home page`} fill sizes="(min-width: 1024px) 20rem, 50vw" className="object-cover object-top transition-transform duration-700 group-hover:scale-[1.08]" />
              </span>
              <span className="mt-2 flex items-start gap-1">
                <span className="min-w-0 flex-1 truncate text-[0.875rem] font-bold text-white">{site.name}</span>
                <ArrowUpRight aria-hidden className="size-3.5 shrink-0 text-[#ff6a5a] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </span>
              <span className="block truncate text-xs text-[#9aa7c4]">{site.kind}</span>
            </a>
          </li>
        ))}
      </ul>
    </>
  );
}
