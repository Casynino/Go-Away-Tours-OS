import 'server-only';
import type { Library } from './ContentForm';
import { PHOTOS } from '@/lib/media';
import { uploadsAreConfigured } from '@/lib/content/upload';

/** What every record form needs besides its own values. */
export function editorExtras(): { library: Library; canUpload: boolean } {
  const library = Object.values(PHOTOS)
    .map((photo) => ({ src: photo.src as string, alt: photo.alt as string }))
    .sort((a, b) => a.alt.localeCompare(b.alt));
  return { library, canUpload: uploadsAreConfigured() };
}
