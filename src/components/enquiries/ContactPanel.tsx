// Company contact details from Settings, as a short list of tappable rows for an ivory surface (the sheet that
// overlaps the contact hero). Each row appears only when the value is saved; with nothing saved the panel says
// so plainly instead of showing invented details.

import type { ReactNode } from 'react';
import { ArrowUpRight, Clock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { whatsappLink, type Settings } from '@/lib/settings';
import { cn } from '@/lib/cn';

type Labels = { address: string; phone: string; whatsapp: string; whatsappAction: string; email: string; hours: string; empty: string };

type Props = {
  settings: Settings;
  labels: Labels;
  whatsappMessage: string;
  /** Opens the office address in a maps app. Without it the address is plain text. */
  mapsHref?: string | null;
  className?: string;
};

type Row = { key: string; label: string; icon: ReactNode; value: ReactNode; href?: string; external?: boolean };

export function ContactPanel({ settings, labels, whatsappMessage, mapsHref, className }: Props) {
  const { company } = settings;
  const whatsapp = whatsappLink(settings, whatsappMessage);
  const rows: Row[] = [];

  if (company.phone) {
    rows.push({ key: 'phone', label: labels.phone, icon: <Phone />, value: company.phone, href: `tel:${company.phone.replace(/[^\d+]/g, '')}` });
  }
  if (whatsapp) {
    rows.push({ key: 'whatsapp', label: labels.whatsapp, icon: <MessageCircle />, value: labels.whatsappAction, href: whatsapp, external: true });
  }
  if (company.email) {
    rows.push({ key: 'email', label: labels.email, icon: <Mail />, value: <span className="break-all">{company.email}</span>, href: `mailto:${company.email}` });
  }
  if (company.address) {
    rows.push({ key: 'address', label: labels.address, icon: <MapPin />, value: company.address, href: mapsHref ?? undefined, external: true });
  }
  if (company.openingHours) rows.push({ key: 'hours', label: labels.hours, icon: <Clock />, value: company.openingHours });

  if (rows.length === 0) return <p className={cn('text-base leading-relaxed text-ink/75', className)}>{labels.empty}</p>;

  return (
    <ul className={cn('border-t border-ink/10', className)}>
      {rows.map((row) => {
        const body = (
          <>
            <span aria-hidden className="mt-[0.2rem] shrink-0 text-teal [&>svg]:size-[1.125rem] [&>svg]:stroke-[1.6]">
              {row.icon}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[0.8125rem] leading-snug text-ink/60">{row.label}</span>
              <span className="mt-0.5 block font-semibold leading-snug text-ink">{row.value}</span>
            </span>
            {row.href && (
              <ArrowUpRight
                aria-hidden
                className="mt-1 size-4 shrink-0 text-ink/35 transition-[color,transform] duration-300 group-hover/row:-translate-y-0.5 group-hover/row:translate-x-0.5 group-hover/row:text-teal"
              />
            )}
          </>
        );
        return (
          <li key={row.key} className="border-b border-ink/10">
            {row.href ? (
              <a
                href={row.href}
                {...(row.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                className="group/row -mx-2 flex min-h-[3.75rem] items-start gap-3.5 rounded-[12px] px-2 py-3 transition-colors hover:bg-sand/60"
              >
                {body}
              </a>
            ) : (
              <div className="flex min-h-[3.75rem] items-start gap-3.5 py-3">{body}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
