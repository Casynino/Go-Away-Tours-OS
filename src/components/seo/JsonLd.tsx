import type { JsonLdData } from '@/lib/seo';

/**
 * Renders structured data. "<" is escaped so text from the database can never close the script tag.
 * Pass one object or several; empty values are skipped.
 */
export function JsonLd({ data }: { data: JsonLdData | null | undefined | Array<JsonLdData | null | undefined> }) {
  const items = (Array.isArray(data) ? data : [data]).filter((item): item is JsonLdData => Boolean(item));
  if (items.length === 0) return null;
  const json = JSON.stringify(items.length === 1 ? items[0] : items)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
