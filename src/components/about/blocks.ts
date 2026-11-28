// Optional staff-edited text for the About page (table ContentBlock). A missing or malformed block returns null and
// the page falls back to the message files.
// Shapes:  about.hero  { "title"?: string, "intro"?: string }
//          about.story { "title"?: string, "paragraphs"?: string[] }
import 'server-only';
import { z } from 'zod';
import { getContentBlock } from '@/lib/catalog';

const text = (max: number) => z.string().trim().min(1).max(max);

export const heroBlockSchema = z.object({ title: text(90).optional(), intro: text(420).optional() });
export const storyBlockSchema = z.object({
  title: text(120).optional(),
  paragraphs: z.array(text(1200)).min(1).max(6).optional(),
});

export type HeroBlock = z.infer<typeof heroBlockSchema>;
export type StoryBlock = z.infer<typeof storyBlockSchema>;

export async function readBlock<T>(key: string, locale: string, schema: z.ZodType<T>): Promise<T | null> {
  const raw = await getContentBlock(key, locale);
  if (raw === null || raw === undefined) return null;
  const parsed = schema.safeParse(raw);
  return parsed.success ? parsed.data : null;
}
