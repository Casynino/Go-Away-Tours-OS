import 'server-only';
import { randomUUID } from 'node:crypto';
import { put } from '@vercel/blob';

// Photo uploads go to the online storage (Vercel Blob). The file's own first bytes decide what it is: its
// name and the browser's label are not trusted.

export const MAX_PHOTO_BYTES = 4 * 1024 * 1024;

export const uploadsAreConfigured = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);

export function photoType(bytes: Uint8Array): { ext: string; mime: string } | null {
  const ascii = (from: number, to: number) => String.fromCharCode(...bytes.subarray(from, to));
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return { ext: 'jpg', mime: 'image/jpeg' };
  if (bytes[0] === 0x89 && ascii(1, 4) === 'PNG') return { ext: 'png', mime: 'image/png' };
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return { ext: 'webp', mime: 'image/webp' };
  if (ascii(4, 8) === 'ftyp' && ascii(8, 12) === 'avif') return { ext: 'avif', mime: 'image/avif' };
  return null;
}

export async function uploadPhoto(file: File): Promise<{ url: string } | { error: string }> {
  if (!uploadsAreConfigured()) return { error: 'Photo upload is not connected yet. Choose a photo from the list.' };
  if (file.size > MAX_PHOTO_BYTES) return { error: 'The photo is over 4 MB. Save a smaller copy and try again.' };
  const buffer = Buffer.from(await file.arrayBuffer());
  const type = photoType(buffer);
  if (!type) return { error: 'Only JPG, PNG, WebP or AVIF photos.' };
  const blob = await put(`uploads/${randomUUID()}.${type.ext}`, buffer, { access: 'public', contentType: type.mime });
  return { url: blob.url };
}
