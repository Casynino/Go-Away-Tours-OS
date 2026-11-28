// Slow endless zoom and pan for a hero photo. Pure CSS, no client code.
// Usage: <KenBurns><Photo name="serengeti-acacia-sunset" fill priority sizes="100vw" /></KenBurns> inside a relative, overflow-hidden box.

import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@/lib/cn';

export type KenBurnsProps = {
  children: ReactNode;
  /** Which way the picture drifts while it zooms. */
  toward?: 'left' | 'right' | 'up' | 'centre';
  /** Seconds for one pass (it then plays back the other way). */
  duration?: number;
  className?: string;
};

const DRIFT: Record<NonNullable<KenBurnsProps['toward']>, { x: string; y: string }> = {
  left: { x: '-2.5%', y: '-1%' },
  right: { x: '2.5%', y: '-1%' },
  up: { x: '0%', y: '-2.5%' },
  centre: { x: '0%', y: '0%' },
};

export function KenBurns({ children, toward = 'left', duration = 26, className }: KenBurnsProps) {
  const drift = DRIFT[toward];
  const style = { '--kb-x': drift.x, '--kb-y': drift.y, '--kb-duration': `${duration}s` } as CSSProperties;
  return (
    <div className={cn('ken-burns absolute inset-0', className)} style={style}>
      {children}
    </div>
  );
}
