// The one way to show a photograph: next/image with sensible defaults.
// Usage: <Photo name="kili-peak" fill sizes="(min-width:1024px) 50vw, 100vw" />  or  <Photo src={url} alt={alt} fill sizes="…" />

import Image from 'next/image';
import { PHOTOS, type PhotoName } from '@/lib/media';
import { cn } from '@/lib/cn';

type Shared = {
  /** Fill the nearest positioned parent (the parent sets the size). Photos given by `src` always fill unless width and height are passed. */
  fill?: boolean;
  sizes?: string;
  /** Only the first large image of a page. */
  priority?: boolean;
  quality?: 45 | 60 | 75;
  className?: string;
  width?: number;
  height?: number;
};

export type PhotoProps = Shared &
  (
    | { name: PhotoName; src?: undefined; /** Overrides the stock description. Pass "" for a purely decorative use. */ alt?: string }
    | { name?: undefined; src: string; alt: string }
  );

const BY_SRC = new Map<string, { width: number; height: number }>(
  Object.values(PHOTOS).map((photo) => [photo.src, { width: photo.width, height: photo.height }]),
);

/** Hosts next/image is allowed to optimise (see next.config.ts). Anything else is passed through untouched. */
function canOptimise(src: string): boolean {
  if (src.startsWith('/')) return true;
  try {
    return new URL(src).hostname.endsWith('.public.blob.vercel-storage.com');
  } catch {
    return false;
  }
}

export function Photo(props: PhotoProps) {
  const { fill, sizes, priority = false, quality = 75, className } = props;
  const stock = props.name ? PHOTOS[props.name] : undefined;
  const src = stock ? stock.src : (props.src ?? '');
  const alt = props.alt ?? stock?.alt ?? '';
  const known = stock ?? BY_SRC.get(src);
  const width = props.width ?? known?.width;
  const height = props.height ?? known?.height;
  const useFill = fill ?? !(width && height);
  const classes = cn('bg-deep object-cover', className);

  if (useFill || !width || !height) {
    return (
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes ?? '100vw'}
        priority={priority}
        quality={quality}
        unoptimized={!canOptimise(src)}
        className={classes}
      />
    );
  }
  return (
    <Image
      src={src}
      alt={alt}
      width={width}
      height={height}
      sizes={sizes ?? '(min-width: 1024px) 50vw, 100vw'}
      priority={priority}
      quality={quality}
      unoptimized={!canOptimise(src)}
      className={classes}
    />
  );
}
