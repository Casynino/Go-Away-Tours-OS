'use client';

// The sign-in scene: the company's own small world on one evening under Kilimanjaro, rendered as a
// looping film by docs/scene/world.py. The poster (one frame, a few dozen KB) is on screen at once;
// the film fades in over it when it has arrived. A screen held upright gets the upright film.
// Reduced motion keeps the still frame.
import { useCallback, useState, useSyncExternalStore } from 'react';
import styles from './login.module.css';

const QUERY = '(prefers-reduced-motion: reduce)';

function subscribeMotion(onChange: () => void) {
  const query = window.matchMedia(QUERY);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
}
const motionAllowed = () => !window.matchMedia(QUERY).matches;
// On the server and during hydration only the poster is drawn.
const noMotionYet = () => false;

export function LoginFilm() {
  const play = useSyncExternalStore(subscribeMotion, motionAllowed, noMotionYet);
  const [ready, setReady] = useState(false);
  // A film already in the cache can be complete before its load event is heard.
  const reel = useCallback((node: HTMLImageElement | null) => {
    if (node?.complete && node.naturalWidth > 0) setReady(true);
  }, []);

  return (
    <div className={styles.film} aria-hidden>
      <picture>
        <source media="(orientation: portrait)" srcSet="/scene/portrait-poster.webp" />
        {/* A plain img on purpose: the image optimiser would re-encode the film and its poster. */}
        <img src="/scene/landscape-poster.webp" alt="" fetchPriority="high" decoding="sync" />
      </picture>
      {play && (
        <picture>
          <source media="(orientation: portrait)" srcSet="/scene/portrait.webp" />
          <img ref={reel} src="/scene/landscape.webp" alt="" className={styles.reel} data-ready={ready} onLoad={() => setReady(true)} />
        </picture>
      )}
    </div>
  );
}
