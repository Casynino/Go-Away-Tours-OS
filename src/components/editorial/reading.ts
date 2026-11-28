// Plain-text helpers for database copy (guides, FAQ answers). Nothing here produces HTML: callers render the
// strings as React text, so everything is escaped.

export type TextBlock = { type: 'heading' | 'paragraph'; text: string };

/** Blank-line separated paragraphs, trimmed, with empty ones dropped. */
export function splitParagraphs(text: string | null | undefined): string[] {
  if (!text) return [];
  return text
    .replace(/\r\n?/g, '\n')
    .split(/\n\s*\n/)
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
}

/**
 * Paragraphs, with a short single line that does not end like a sentence treated as a sub-heading.
 * The first block is always a paragraph so an article never opens on a bare heading.
 */
export function toBlocks(body: string | null | undefined): TextBlock[] {
  return splitParagraphs(body).map((text, index) => {
    const heading = index > 0 && text.length <= 70 && !text.includes('\n') && !/[.,;:!?…]$/.test(text);
    return { type: heading ? 'heading' : 'paragraph', text };
  });
}

const WORDS_PER_MINUTE = 220;

/** Whole minutes needed to read the text, never less than one. */
export function readingMinutes(...texts: Array<string | null | undefined>): number {
  const words = texts
    .filter((text): text is string => Boolean(text))
    .join(' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.round(words / WORDS_PER_MINUTE));
}
