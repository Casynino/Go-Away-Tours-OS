'use client';

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import Image from 'next/image';
import { ArrowLeft, ArrowRight, ArrowUpRight, BatteryCharging, Boxes, GraduationCap, Hotel, Lock, Palette, ShoppingCart, Smartphone, Truck, Users, Wallet, type LucideIcon } from 'lucide-react';
import { Screens } from './Motion';
import { FIELDS, PROJECTS, type Field, type Icon, type Project } from './work';
import styles from './nino.module.css';

const ICONS: Record<Icon, LucideIcon> = { hotel: Hotel, school: GraduationCap, parents: Users, cart: ShoppingCart, boxes: Boxes, phone: Smartphone, palette: Palette, wallet: Wallet, battery: BatteryCharging, truck: Truck };
const AUTO = 4200;
const REST = 12000; // how long it waits after someone has taken hold of it

const domainOf = (p: Project) => (p.status === 'live' ? new URL(p.url!).hostname.replace(/^www\./, '') : p.status === 'code' ? 'github.com' : p.status === 'offline' ? 'vegashoteltz.com' : 'not public');
const openLabel = { live: 'Open the product', code: 'See the code', private: 'Private project', offline: 'Offline for now' } as const;
/** The moment until which the stage waits after being touched. */
const restUntil = () => Date.now() + REST;
const pictureOf = (p: Project) => (p.views ? `/media/work/${p.key}-view1.webp` : `/media/work/${p.key}.webp`);

function Cover({ project, front }: { project: Project; front: boolean }) {
  if (project.views && project.views > 1 && front) {
    return <Screens name={project.name} shots={Array.from({ length: project.views }, (_, n) => `/media/work/${project.key}-view${n + 1}.webp`)} />;
  }
  if (!project.icon) {
    return (
      <span className={styles.shot}>
        <Image src={pictureOf(project)} alt={`${project.name}: the home page`} fill draggable={false} sizes="(min-width: 768px) 40rem, 85vw" className="object-cover object-top" />
      </span>
    );
  }
  // No public page to photograph: a cover in the project's colour with its own sign.
  const Sign = ICONS[project.icon];
  return (
    <span className={styles.drawn}>
      <span className={styles.orb}>
        <Sign aria-hidden className="size-8" strokeWidth={1.5} />
      </span>
      <span aria-hidden className={styles.ghostName}>{project.name}</span>
    </span>
  );
}

/**
 * The work on a stage: one screen in front, its neighbours turned away on each side. Swipe, drag, use the arrows
 * or keys, or pick a small picture underneath. Left alone, it moves on by itself while it is on screen.
 */
export function Stage() {
  const [field, setField] = useState<Field | 'all'>('all');
  const [at, setAt] = useState(0);
  const [drag, setDrag] = useState(0);
  const shown = field === 'all' ? PROJECTS : PROJECTS.filter((p) => p.field === field);
  const count = shown.length;
  const active = shown[Math.min(at, count - 1)];
  const choices: Array<[Field | 'all', string]> = [['all', 'All'], ...(Object.entries(FIELDS) as Array<[Field, string]>)];

  const root = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const start = useRef<number | null>(null);
  const moved = useRef(false);
  const held = useRef(0);
  const seen = useRef(false);

  const go = (next: number, byHand = true) => {
    if (byHand) held.current = restUntil();
    setAt(((next % count) + count) % count);
  };

  useEffect(() => {
    if (!root.current) return;
    const watch = new IntersectionObserver(([entry]) => (seen.current = entry.isIntersecting), { threshold: 0.4 });
    watch.observe(root.current);
    return () => watch.disconnect();
  }, []);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timer = window.setInterval(() => {
      if (seen.current && !document.hidden && Date.now() > held.current) setAt((v) => (v + 1) % count);
    }, AUTO);
    return () => window.clearInterval(timer);
  }, [count]);

  // Keep the chosen small picture in sight without moving the page.
  useEffect(() => {
    const strip = rail.current;
    const chosen = strip?.children[at] as HTMLElement | undefined;
    if (strip && chosen) strip.scrollTo({ left: chosen.offsetLeft - (strip.clientWidth - chosen.offsetWidth) / 2, behavior: 'smooth' });
  }, [at, field]);

  const down = (e: PointerEvent) => {
    start.current = e.clientX;
    moved.current = false;
    held.current = restUntil();
  };
  const move = (e: PointerEvent) => {
    if (start.current === null) return;
    const dx = e.clientX - start.current;
    if (Math.abs(dx) > 6) moved.current = true;
    setDrag(Math.max(-220, Math.min(220, dx)));
  };
  const up = () => {
    if (start.current === null) return;
    start.current = null;
    if (Math.abs(drag) > 45) go(at - Math.sign(drag) * Math.max(1, Math.round(Math.abs(drag) / 180)));
    setDrag(0);
  };
  const keys = (e: KeyboardEvent) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    go(at + (e.key === 'ArrowRight' ? 1 : -1));
  };

  return (
    <div ref={root}>
      <div role="group" aria-label="Show" className={styles.filters}>
        {choices.map(([key, label]) => (
          <button
            key={key}
            type="button"
            aria-pressed={field === key}
            onClick={() => {
              setField(key);
              go(0);
            }}
          >
            {label} <span>{key === 'all' ? PROJECTS.length : PROJECTS.filter((p) => p.field === key).length}</span>
          </button>
        ))}
      </div>

      <div
        role="group"
        aria-roledescription="carousel"
        aria-label="My work"
        tabIndex={0}
        onKeyDown={keys}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onPointerLeave={up}
        className={styles.stage}
        style={{ '--accent': active.accent } as CSSProperties}
        data-dragging={drag !== 0}
      >
        <span aria-hidden className={styles.floor} />
        {shown.map((project, i) => {
          // The shortest way round, so the row has no beginning or end.
          let o = i - at;
          if (o > count / 2) o -= count;
          if (o < -count / 2) o += count;
          const near = Math.abs(o) <= 3;
          const front = o === 0;
          const x = o + drag / 260;
          const far = Math.min(3, Math.abs(x));
          return (
            <div
              key={project.key}
              aria-hidden={!front || undefined}
              className={styles.slide}
              style={{
                '--accent': project.accent,
                transform: `translate(-50%, 0) translateX(${Math.sign(x) * (Math.min(1, far) * 62 + Math.max(0, far - 1) * 30)}%) translateZ(${-far * 190}px) rotateY(${-Math.sign(x) * Math.min(1, far) * 42}deg)`,
                opacity: !near ? 0 : far > 2.4 ? 0 : 1 - far * 0.22,
                zIndex: 20 - Math.round(far * 4),
                visibility: near ? 'visible' : 'hidden',
              } as CSSProperties}
              onClick={() => {
                if (moved.current) return;
                if (!front) go(i);
                else if (project.url) window.open(project.url, '_blank', 'noopener,noreferrer');
              }}
            >
              <span className={styles.device} data-front={front}>
                <span className={styles.bar}>
                  <i /><i /><i />
                  <b>{domainOf(project)}</b>
                  <em data-status={project.status}>
                    {project.status === 'private' && <Lock aria-hidden className="size-2.5" />}
                    {project.status === 'live' ? 'Live' : project.status === 'code' ? 'Code' : project.status === 'private' ? 'Private' : 'Offline'}
                  </em>
                </span>
                <span className={styles.cover}>{near && <Cover project={project} front={front} />}</span>
              </span>
            </div>
          );
        })}
      </div>

      <div className={styles.under} style={{ '--accent': active.accent } as CSSProperties}>
        <button type="button" onClick={() => go(at - 1)} className={styles.arrow} aria-label="Previous project">
          <ArrowLeft aria-hidden className="size-5" />
        </button>
        <div key={active.key} aria-live="polite" className={styles.about}>
          <p className={styles.kind}>{active.kind}</p>
          <h3 className={styles.shownName}>{active.name}</h3>
          <p className={styles.shownLine}>{active.line}</p>
          <p className={styles.tags}>
            {active.tags.map((tag) => <span key={tag}>{tag}</span>)}
          </p>
          {active.url ? (
            <a href={active.url} target="_blank" rel="noopener noreferrer" className={`${styles.link} ${styles.visit}`}>
              {openLabel[active.status]} <ArrowUpRight aria-hidden className="size-4" />
            </a>
          ) : (
            <p className={styles.closed}>{openLabel[active.status]}</p>
          )}
        </div>
        <button type="button" onClick={() => go(at + 1)} className={styles.arrow} aria-label="Next project">
          <ArrowRight aria-hidden className="size-5" />
        </button>
      </div>

      <div className={styles.count2}>
        <b>{String(at + 1).padStart(2, '0')}</b>
        <span aria-hidden className={styles.meter}><i style={{ width: `${((at + 1) / count) * 100}%`, background: active.accent }} /></span>
        {String(count).padStart(2, '0')}
      </div>

      <div ref={rail} className={styles.rail}>
        {shown.map((project, i) => (
          <button key={project.key} type="button" onClick={() => go(i)} aria-label={project.name} aria-current={i === at} style={{ '--accent': project.accent } as CSSProperties}>
            {project.icon ? <span aria-hidden>{project.name}</span> : <Image src={pictureOf(project)} alt="" fill sizes="7rem" className="object-cover object-top" />}
          </button>
        ))}
      </div>
    </div>
  );
}
