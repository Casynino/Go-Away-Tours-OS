'use client';

import { useState, type CSSProperties, type ReactNode } from 'react';
import Image from 'next/image';
import { ArrowUpRight, BatteryCharging, Boxes, GraduationCap, Hotel, Lock, Palette, ShoppingCart, Smartphone, Truck, Users, Wallet, type LucideIcon } from 'lucide-react';
import { Screens, Tilt } from './Motion';
import { FIELDS, PROJECTS, type Field, type Icon, type Project } from './work';
import styles from './nino.module.css';

const ICONS: Record<Icon, LucideIcon> = { hotel: Hotel, school: GraduationCap, parents: Users, cart: ShoppingCart, boxes: Boxes, phone: Smartphone, palette: Palette, wallet: Wallet, battery: BatteryCharging, truck: Truck };
const STATUS = { live: 'Live', offline: 'Offline for now', private: 'Private', code: 'Code' } as const;

function Cover({ project }: { project: Project }) {
  if (project.views) {
    return <Screens name={project.name} shots={Array.from({ length: project.views }, (_, n) => `/media/work/${project.key}-view${n + 1}.webp`)} />;
  }
  if (!project.icon) {
    return (
      <span className={styles.shot}>
        <Image src={`/media/work/${project.key}.webp`} alt={`${project.name}: the home page`} fill sizes="(min-width: 1024px) 24rem, (min-width: 640px) 50vw, 100vw" className="object-cover object-top" />
      </span>
    );
  }
  // No public page to photograph: a cover in the project's colour with its own sign.
  const Sign = ICONS[project.icon];
  return (
    <span className={styles.drawn}>
      <span className={styles.orb}>
        <Sign aria-hidden className="size-7" strokeWidth={1.6} />
      </span>
      <span aria-hidden className={styles.ghostName}>{project.name}</span>
    </span>
  );
}

function Card({ project }: { project: Project }) {
  const domain = project.status === 'live' ? new URL(project.url!).hostname.replace(/^www\./, '') : project.status === 'code' ? 'github.com' : project.status === 'offline' ? 'vegashoteltz.com' : 'not public';
  const inner: ReactNode = (
    <>
      <span className={styles.bar}>
        <i /><i /><i />
        <b>{domain}</b>
        <em data-status={project.status}>
          {project.status === 'private' && <Lock aria-hidden className="size-2.5" />}
          {STATUS[project.status]}
        </em>
      </span>
      <span className={styles.cover}>
        <Cover project={project} />
      </span>
      <span className={styles.body}>
        <span className={styles.kind}>{project.kind}</span>
        <span className={styles.cardName}>{project.name}</span>
        <span className={styles.cardLine}>{project.line}</span>
        <span className={styles.foot}>
          {project.tags.map((tag) => <span key={tag} className={styles.tag}>{tag}</span>)}
          {project.url && (
            <span aria-hidden className={styles.go}>
              <ArrowUpRight className="size-4" />
            </span>
          )}
        </span>
      </span>
    </>
  );
  return (
    <Tilt className="h-full">
      {project.url ? (
        <a href={project.url} target="_blank" rel="noopener noreferrer" className={styles.card}>{inner}</a>
      ) : (
        <div className={styles.card}>{inner}</div>
      )}
    </Tilt>
  );
}

/** Every project in one wall of equal cards, narrowed by a row of words; the first few show until asked for all. */
export function Wall() {
  const [field, setField] = useState<Field | 'all'>('all');
  const [every, setEvery] = useState(false);
  const shown = field === 'all' ? PROJECTS : PROJECTS.filter((p) => p.field === field);
  const choices: Array<[Field | 'all', string]> = [['all', 'All'], ...(Object.entries(FIELDS) as Array<[Field, string]>)];
  const folded = field === 'all' && !every;

  return (
    <>
      <div role="group" aria-label="Show" className={styles.filters}>
        {choices.map(([key, label]) => (
          <button key={key} type="button" aria-pressed={field === key} onClick={() => setField(key)}>
            {label} <span>{key === 'all' ? PROJECTS.length : PROJECTS.filter((p) => p.field === key).length}</span>
          </button>
        ))}
      </div>
      {/* The key restarts the entrance whenever the choice changes. */}
      <ul key={field} className={styles.wall} data-folded={folded}>
        {shown.map((project, i) => (
          <li key={project.key} className={styles.pop} style={{ animationDelay: `${Math.min(i, 8) * 70}ms`, '--accent': project.accent } as CSSProperties}>
            <Card project={project} />
          </li>
        ))}
      </ul>
      {folded && (
        <p className="mt-5 text-center">
          <button type="button" onClick={() => setEvery(true)} className={styles.link}>
            Show all {PROJECTS.length} projects
          </button>
        </p>
      )}
    </>
  );
}
