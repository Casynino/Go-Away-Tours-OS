// A guide's cover photo, or a plain dark panel when the guide has none (never a stand-in stock photo).
// Fills its parent: put it in a relative box with a size.

import { Photo } from '@/components/media/Photo';
import { cn } from '@/lib/cn';

type Props = {
  url: string | null;
  alt: string | null;
  sizes: string;
  priority?: boolean;
  className?: string;
};

export function GuideCover({ url, alt, sizes, priority, className }: Props) {
  if (url) return <Photo src={url} alt={alt ?? ''} fill sizes={sizes} priority={priority} quality={60} className={className} />;
  return <div aria-hidden className={cn('absolute inset-0 bg-[linear-gradient(150deg,var(--color-forest),var(--color-night))]', className)} />;
}
