// Company contact details from Settings as a compact ruled list, light on the dark world. Only rows that have a
// value are shown; with none it renders nothing.
import type { ReactNode } from 'react';
import { Clock, Mail, MapPin, Phone } from 'lucide-react';
import type { Settings } from '@/lib/settings';
import { cn } from '@/lib/cn';

type Props = {
  company: Settings['company'];
  labels: { address: string; hours: string; phone: string; email: string };
  className?: string;
};

const LINK = 'inline-flex min-h-8 items-center underline decoration-transparent underline-offset-4 transition-colors hover:decoration-sun';

export function ContactList({ company, labels, className }: Props) {
  const rows: { key: string; label: string; icon: ReactNode; value: ReactNode }[] = [];
  if (company.address) {
    rows.push({ key: 'address', label: labels.address, icon: <MapPin />, value: company.address });
  }
  if (company.openingHours) {
    rows.push({ key: 'hours', label: labels.hours, icon: <Clock />, value: company.openingHours });
  }
  if (company.phone) {
    rows.push({
      key: 'phone',
      label: labels.phone,
      icon: <Phone />,
      value: (
        <a href={`tel:${company.phone.replace(/[^\d+]/g, '')}`} className={LINK}>
          {company.phone}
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
        <a href={`mailto:${company.email}`} className={cn(LINK, 'break-all')}>
          {company.email}
        </a>
      ),
    });
  }
  if (rows.length === 0) return null;

  return (
    <dl className={cn('grid gap-x-8 sm:grid-cols-2', className)}>
      {rows.map((row) => (
        <div key={row.key} className="flex gap-3 border-t border-white/10 py-3">
          <span aria-hidden className="mt-0.5 shrink-0 text-sun [&>svg]:size-4">
            {row.icon}
          </span>
          <div className="min-w-0">
            <dt className="text-xs text-mist">{row.label}</dt>
            <dd className="mt-0.5 text-[0.9063rem] leading-snug text-paper">{row.value}</dd>
          </div>
        </div>
      ))}
    </dl>
  );
}
