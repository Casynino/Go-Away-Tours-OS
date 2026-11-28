// Company contact details from Settings as a ruled list. Only rows that have a value are shown; with none it renders nothing.
import type { ReactNode } from 'react';
import { Clock, Mail, MapPin, Phone } from 'lucide-react';
import type { Settings } from '@/lib/settings';
import { cn } from '@/lib/cn';

type Props = {
  company: Settings['company'];
  labels: { address: string; hours: string; phone: string; email: string };
  tone?: 'paper' | 'night';
  className?: string;
};

export function ContactList({ company, labels, tone = 'paper', className }: Props) {
  const paper = tone === 'paper';
  const link = cn(
    'underline decoration-transparent underline-offset-4 transition-colors',
    paper ? 'hover:text-teal hover:decoration-teal' : 'hover:text-paper hover:decoration-sun',
  );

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
        <a href={`tel:${company.phone.replace(/[^\d+]/g, '')}`} className={link}>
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
        <a href={`mailto:${company.email}`} className={cn(link, 'break-all')}>
          {company.email}
        </a>
      ),
    });
  }
  if (rows.length === 0) return null;

  return (
    <dl className={cn('border-t', paper ? 'border-ink/15' : 'hairline', className)}>
      {rows.map((row) => (
        <div key={row.key} className={cn('flex gap-4 border-b py-4', paper ? 'border-ink/15' : 'hairline')}>
          <span
            aria-hidden
            className={cn('mt-0.5 shrink-0 [&>svg]:size-5 [&>svg]:stroke-[1.5]', paper ? 'text-teal' : 'text-sun')}
          >
            {row.icon}
          </span>
          <div className="min-w-0">
            <dt className={cn('text-sm', paper ? 'text-ink/60' : 'text-mist')}>{row.label}</dt>
            <dd className={cn('mt-0.5 text-[1.0625rem] leading-snug', paper ? 'text-ink' : 'text-paper')}>{row.value}</dd>
          </div>
        </div>
      ))}
    </dl>
  );
}
