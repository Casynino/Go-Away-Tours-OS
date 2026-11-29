'use client';

// The moving parts of the page. Each one holds still when the visitor asks for reduced motion.
import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import styles from './nino.module.css';

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A thin line at the very top showing how far down the page you are. */
export function Progress() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const set = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      if (ref.current) ref.current.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`;
    };
    set();
    window.addEventListener('scroll', set, { passive: true });
    return () => window.removeEventListener('scroll', set);
  }, []);
  return <span ref={ref} aria-hidden className={styles.progress} />;
}

/** Pictures of one site taking turns, each drifting closer, so the site can be seen without leaving. */
export function Screens({ name, shots }: { name: string; shots: string[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    const watch = new IntersectionObserver(([entry]) => setSeen(entry.isIntersecting), { threshold: 0.25 });
    watch.observe(ref.current);
    return () => watch.disconnect();
  }, []);
  useEffect(() => {
    if (!seen || shots.length < 2 || calm()) return;
    const timer = window.setInterval(() => setAt((v) => (v + 1) % shots.length), 3600);
    return () => window.clearInterval(timer);
  }, [seen, shots.length]);
  return (
    <div ref={ref} className={styles.screens}>
      {shots.map((src, i) => (
        <Image key={src} src={src} alt={i === 0 ? `${name} on screen` : ''} fill sizes="(min-width: 1024px) 44rem, 100vw" className={`object-cover object-top ${styles.screen}`} data-on={i === at} />
      ))}
      {shots.length > 1 && (
        <span aria-hidden className={styles.dots}>
          {shots.map((src, i) => <span key={src} data-on={i === at} />)}
        </span>
      )}
    </div>
  );
}
