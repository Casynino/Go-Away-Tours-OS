import Link from 'next/link';
import { Mail, MessageCircle, Phone, Search } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { TIME_ZONE } from '@/lib/format';
import { CHANNEL_LABELS } from '@/lib/request-status';
import type { CommChannel, CommDirection } from '@prisma/client';

// Server-rendered pieces shared by the bookings and inquiries screens.

export { BackLink } from './BackLink';

const dateTimeFmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: TIME_ZONE });
export const formatDateTime = (date: Date) => dateTimeFmt.format(date);

export function travellerText(adults: number | null, children: number | null) {
  if (adults === null) return null;
  const a = `${adults} ${adults === 1 ? 'adult' : 'adults'}`;
  return children ? `${a}, ${children} ${children === 1 ? 'child' : 'children'}` : a;
}

export type Tone = 'new' | 'working' | 'good' | 'off';
const TONES: Record<Tone, string> = {
  new: 'bg-sun/20 text-sun',
  working: 'bg-lagoon/25 text-mist',
  good: 'bg-success/15 text-success',
  off: 'bg-white/10 text-mist',
};

export function StatusBadge({ label, tone }: { label: string; tone: Tone }) {
  return <span className={cn('inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold', TONES[tone])}>{label}</span>;
}

export type ListView = { key: string; label: string; count: number };

/**
 * View tabs and a search box at the head of a list card. Plain links and a GET form, so the address always says
 * what is shown.
 */
export function ListControls({ path, views, view, q }: { path: string; views: ListView[]; view: string; q: string }) {
  return (
    <div className="box-head flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <nav aria-label="Show" className="segmented self-start">
        {views.map((v) => (
          <Link
            key={v.key}
            href={`${path}?view=${v.key}${q ? `&q=${encodeURIComponent(q)}` : ''}`}
            // Changing the view is not a new page to go back through.
            replace
            aria-current={v.key === view ? 'page' : undefined}
          >
            {v.label}
            <span className="rounded-full bg-white/10 px-1.5 py-px text-xs tabular-nums">{v.count}</span>
          </Link>
        ))}
      </nav>
      <SearchBox action={path} q={q} placeholder="Name, email or reference">
        <input type="hidden" name="view" value={view} />
      </SearchBox>
    </div>
  );
}

export function SearchBox({ action, q, placeholder, children }: { action?: string; q: string; placeholder: string; children?: ReactNode }) {
  return (
    <form action={action} role="search" className="relative w-full lg:w-72">
      {children}
      <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-mist" />
      <input type="search" name="q" defaultValue={q} maxLength={80} placeholder={placeholder} aria-label="Search" className="field !pl-9" />
    </form>
  );
}

export function Pager({ path, view, q, page, pages }: { path: string; view: string; q: string; page: number; pages: number }) {
  if (pages <= 1) return null;
  const href = (n: number) => `${path}?view=${view}&page=${n}${q ? `&q=${encodeURIComponent(q)}` : ''}`;
  return (
    <nav aria-label="Pages" className="mt-5 flex items-center justify-between text-sm text-mist">
      {page > 1 ? <Link href={href(page - 1)} className="inline-flex min-h-11 items-center text-paper">Newer</Link> : <span />}
      <span>Page {page} of {pages}</span>
      {page < pages ? <Link href={href(page + 1)} className="inline-flex min-h-11 items-center text-paper">Older</Link> : <span />}
    </nav>
  );
}

export function Card({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn('panel min-w-0 p-4 sm:p-5', className)}>
      <h2 className="mb-4 text-paper">{title}</h2>
      {children}
    </section>
  );
}

/** Label and value pairs; empty ones are left out. */
export function Facts({ rows }: { rows: Array<readonly [string, string | null | undefined]> }) {
  return (
    <dl className="grid gap-x-6 gap-y-3.5 sm:grid-cols-2">
      {rows
        .filter((row): row is readonly [string, string] => Boolean(row[1]))
        .map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-xs text-mist">{label}</dt>
            <dd className="mt-0.5 break-words text-[0.95rem] text-sand">{value}</dd>
          </div>
        ))}
    </dl>
  );
}

/** Text the customer typed, shown exactly as written. */
export function Written({ label, text }: { label: string; text: string | null }) {
  if (!text) return null;
  return (
    <div className="mt-5 border-t hairline pt-4">
      <h3 className="text-xs text-mist">{label}</h3>
      <p className="mt-1.5 whitespace-pre-wrap break-words text-[0.95rem] text-sand">{text}</p>
    </div>
  );
}

/** Opens the staff member's own email, phone or WhatsApp. The website sends nothing from here. */
export function ContactCard({ name, email, phone, reference, company, className }: { name: string; email: string | null; phone: string | null; reference: string; company: string; className?: string }) {
  const digits = phone?.replace(/\D/g, '') ?? '';
  const international = phone?.trim().startsWith('+') ?? false;
  const subject = encodeURIComponent(`Your request ${reference} | ${company}`);
  const link = 'inline-flex min-h-11 items-center gap-2 rounded-[10px] border border-mist/30 px-4 text-sm font-semibold text-paper hover:border-mist/60 hover:bg-paper/5';
  return (
    <Card title="Reply to the customer" className={className}>
      <p className="text-sm text-sand">{name}</p>
      {email && <p className="break-all text-sm text-mist">{email}</p>}
      {phone && <p className="text-sm text-mist">{phone}</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        {email && (
          <a className={link} href={`mailto:${encodeURIComponent(email).replace('%40', '@')}?subject=${subject}`}>
            <Mail aria-hidden className="size-4" /> Email
          </a>
        )}
        {phone && (
          <a className={link} href={`tel:${international ? '+' : ''}${digits}`}>
            <Phone aria-hidden className="size-4" /> Call
          </a>
        )}
        {phone && international && (
          <a className={link} href={`https://wa.me/${digits}`} target="_blank" rel="noopener noreferrer">
            <MessageCircle aria-hidden className="size-4" /> WhatsApp
          </a>
        )}
      </div>
      <p className="mt-3 text-xs text-mist">This opens your own email or phone. Write down what was said in the history.</p>
    </Card>
  );
}

export type TimelineEntry = { id: string; at: Date; title: string; body: string | null; by: string | null };

export function logTitle(channel: CommChannel, direction: CommDirection) {
  if (channel === 'SYSTEM') return 'Update';
  if (channel === 'NOTE') return CHANNEL_LABELS.NOTE;
  return `${CHANNEL_LABELS[channel]} ${direction === 'INBOUND' ? 'from the customer' : 'to the customer'}`;
}

export function Timeline({ entries }: { entries: TimelineEntry[] }) {
  return (
    <ol className="space-y-4 border-l hairline pl-4">
      {[...entries]
        .sort((a, b) => b.at.getTime() - a.at.getTime())
        .map((entry) => (
          <li key={entry.id}>
            <p className="text-sm font-semibold text-paper">{entry.title}</p>
            <p className="text-xs text-mist">{formatDateTime(entry.at)}{entry.by ? ` · ${entry.by}` : ''}</p>
            {entry.body && <p className="mt-1 whitespace-pre-wrap break-words text-sm text-sand">{entry.body}</p>}
          </li>
        ))}
    </ol>
  );
}
