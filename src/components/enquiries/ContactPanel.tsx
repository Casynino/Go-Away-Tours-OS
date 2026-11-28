// Company contact details from Settings, for a dark panel. Each row appears only when the value is saved;
// with nothing saved the panel says so plainly instead of showing invented details.

import type { ReactNode } from 'react';
import { Clock, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { whatsappLink, type Settings } from '@/lib/settings';

type Labels = { address: string; phone: string; whatsapp: string; whatsappAction: string; email: string; hours: string; empty: string };

type Props = { settings: Settings; labels: Labels; whatsappMessage: string };

const link = 'underline decoration-sun/50 underline-offset-4 transition-colors hover:text-paper hover:decoration-sun';

export function ContactPanel({ settings, labels, whatsappMessage }: Props) {
  const { company } = settings;
  const whatsapp = whatsappLink(settings, whatsappMessage);
  const rows: { key: string; label: string; icon: ReactNode; value: ReactNode }[] = [];

  if (company.phone) {
    rows.push({
      key: 'phone',
      label: labels.phone,
      icon: <Phone />,
      value: (
        <a href={`tel:${company.phone.replace(/[^\d+]/g, '')}`} className={link}>
          {company.phone}
        </a>
      ),
    });
  }
  if (whatsapp) {
    rows.push({
      key: 'whatsapp',
      label: labels.whatsapp,
      icon: <MessageCircle />,
      value: (
        <a href={whatsapp} target="_blank" rel="noopener noreferrer" className={link}>
          {labels.whatsappAction}
        </a>
      ),
    });
  }
  if (company.email) {
    rows.push({
      key: 'email',
      label: labels.email,
      icon: <Mail />,
      value: (
        <a href={`mailto:${company.email}`} className={`${link} break-all`}>
          {company.email}
        </a>
      ),
    });
  }
  if (company.address) rows.push({ key: 'address', label: labels.address, icon: <MapPin />, value: company.address });
  if (company.openingHours) rows.push({ key: 'hours', label: labels.hours, icon: <Clock />, value: company.openingHours });

  if (rows.length === 0) return <p className="text-[1.0625rem] leading-relaxed text-mist">{labels.empty}</p>;

  return (
    <dl className="border-t hairline">
      {rows.map((row) => (
        <div key={row.key} className="flex gap-4 border-b py-4 hairline">
          <span aria-hidden className="mt-0.5 shrink-0 text-sun [&>svg]:size-5 [&>svg]:stroke-[1.5]">
            {row.icon}
          </span>
          <div className="min-w-0">
            <dt className="text-sm text-mist">{row.label}</dt>
            <dd className="mt-0.5 text-[1.0625rem] leading-snug text-paper">{row.value}</dd>
          </div>
        </div>
      ))}
    </dl>
  );
}
