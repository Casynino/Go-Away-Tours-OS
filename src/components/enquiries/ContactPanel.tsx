// Company contact details from Settings, as a short list of tappable rows for a small glass panel on the dark
// world. Each row appears only when the value is saved; with nothing saved the panel says so plainly instead of
// showing invented details.

import type { ReactNode } from 'react';
import { ArrowUpRight, CalendarCheck, Clock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { whatsappLink, type Settings } from '@/lib/settings';
import { cn } from '@/lib/cn';

type Labels = { address: string; phone: string; whatsapp: string; whatsappAction: string; email: string; bookingEmail: string; hours: string; empty: string };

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
  if (company.bookingEmail && company.bookingEmail !== company.email) {
    rows.push({ key: 'bookingEmail', label: labels.bookingEmail, icon: <CalendarCheck />, value: <span className="break-all">{company.bookingEmail}</span>, href: `mailto:${company.bookingEmail}` });
  }
  if (company.address) {
    rows.push({ key: 'address', label: labels.address, icon: <MapPin />, value: company.address, href: mapsHref ?? undefined, external: true });
  }
  if (company.openingHours) rows.push({ key: 'hours', label: labels.hours, icon: <Clock />, value: company.openingHours });

  if (rows.length === 0) return <p className={cn('text-[0.875rem] leading-relaxed text-sand/90', className)}>{labels.empty}</p>;

  return (
    <ul className={cn('divide-y divide-white/10 border-y border-white/10', className)}>
      {rows.map((row) => {
        const body = (
          <>
            <span aria-hidden className="mt-[0.2rem] shrink-0 text-sun [&>svg]:size-4 [&>svg]:stroke-[1.75]">
              {row.icon}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-xs leading-snug text-mist">{row.label}</span>
              <span className="mt-0.5 block text-[0.9063rem] font-medium leading-snug text-paper">{row.value}</span>
            </span>
            {row.href && (
              <ArrowUpRight
                aria-hidden
                className="mt-1 size-4 shrink-0 text-mist/60 transition-[color,transform] duration-300 group-hover/row:-translate-y-0.5 group-hover/row:translate-x-0.5 group-hover/row:text-sun"
              />
            )}
          </>
        );
        return (
          <li key={row.key}>
            {row.href ? (
              <a href={row.href} {...(row.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})} className="group/row flex min-h-12 items-start gap-3 py-2.5">
                {body}
              </a>
            ) : (
              <div className="flex min-h-12 items-start gap-3 py-2.5">{body}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
