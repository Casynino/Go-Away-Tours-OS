'use client';

// The moving parts of the page. Each one holds still when the visitor asks for reduced motion.
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import Image from 'next/image';
import styles from './nino.module.css';

const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Calls back with how far an element has travelled up the screen, 0 to 1, while it is on screen. */
function useTravel(ref: React.RefObject<HTMLElement | null>, apply: (el: HTMLElement, progress: number) => void) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    const run = () => {
      raf = 0;
      const box = el.getBoundingClientRect();
      const h = window.innerHeight;
      apply(el, Math.min(1, Math.max(0, (h * 0.86 - box.top) / (box.height + h * 0.3))));
    };
    const ask = () => {
      raf ||= requestAnimationFrame(run);
    };
    run();
    window.addEventListener('scroll', ask, { passive: true });
    window.addEventListener('resize', ask);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', ask);
      window.removeEventListener('resize', ask);
    };
  }, [ref, apply]);
}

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

/** Types one phrase after another. The full list is there for screen readers and without script. */
export function Typed({ words }: { words: string[] }) {
  const [text, setText] = useState(words[0]);
  useEffect(() => {
    if (calm()) return;
    let word = 0, at = words[0].length, back = true;
    let timer = window.setTimeout(step, 1800);
    function step() {
      if (back) {
        at -= 1;
        if (at === 0) {
          back = false;
          word = (word + 1) % words.length;
        }
      } else {
        at += 1;
      }
      setText(words[word].slice(0, at));
      const full = !back && at === words[word].length;
      if (full) back = true;
      timer = window.setTimeout(step, full ? 1900 : back ? 34 : 62);
    }
    return () => window.clearTimeout(timer);
  }, [words]);
  return (
    <>
      <span aria-hidden className={styles.typed}>{text}</span>
      <span className="sr-only">{words.join(', ')}</span>
    </>
  );
}

/** Counts up to a number the first time it is seen. */
export function Count({ to }: { to: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || calm()) return;
    let raf = 0;
    const watch = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      watch.disconnect();
      const start = performance.now();
      const tick = (now: number) => {
        const k = Math.min(1, (now - start) / 1400);
        el.textContent = String(Math.round(to * (1 - Math.pow(1 - k, 3))));
        if (k < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    });
    watch.observe(el);
    return () => {
      watch.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [to]);
  return <span ref={ref}>{to}</span>;
}

const lightWords = (el: HTMLElement, progress: number) => {
  const words = el.querySelectorAll<HTMLElement>('[data-word]');
  const lit = calm() ? words.length : progress * 1.5 * words.length;
  words.forEach((word, i) => (word.style.opacity = String(Math.min(1, Math.max(0.16, lit - i)))));
};

/** A long sentence that lights up word by word as it is read down the page. */
export function ReadingLight({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useTravel(ref, lightWords);
  return (
    <p ref={ref} className={className}>
      {text.split(' ').map((word, i) => (
        <span key={i} data-word>
          {word}{' '}
        </span>
      ))}
    </p>
  );
}

const fillLine = (el: HTMLElement, progress: number) => el.style.setProperty('--fill', String(calm() ? 1 : Math.min(1, progress * 1.35)));

/** The steps of a project, joined by a line that fills as you scroll. */
export function Timeline({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLOListElement>(null);
  useTravel(ref, fillLine);
  return <ol ref={ref} className={styles.timeline}>{children}</ol>;
}

/** Leans a card towards the pointer. Touch screens get a slow float instead (in the stylesheet). */
export function Tilt({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const move = (e: ReactPointerEvent) => {
    const el = ref.current;
    if (!el || e.pointerType !== 'mouse' || calm()) return;
    const box = el.getBoundingClientRect();
    const x = (e.clientX - box.left) / box.width - 0.5;
    const y = (e.clientY - box.top) / box.height - 0.5;
    el.style.transform = `perspective(1100px) rotateX(${(-y * 6).toFixed(2)}deg) rotateY(${(x * 8).toFixed(2)}deg)`;
    el.style.setProperty('--gx', `${(x + 0.5) * 100}%`);
    el.style.setProperty('--gy', `${(y + 0.5) * 100}%`);
  };
  const leave = () => {
    if (ref.current) ref.current.style.transform = '';
  };
  return (
    <div ref={ref} onPointerMove={move} onPointerLeave={leave} className={`${styles.tilt} ${className ?? ''}`}>
      {children}
    </div>
  );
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
