// A quiet "Chat" text link to WhatsApp for the journal pages (the secondary action beside one small button).
// Renders nothing until a number is saved in Settings.

import { getTranslations } from 'next-intl/server';
import { WhatsAppIcon } from '@/components/site/WhatsAppIcon';
import { getSettings, whatsappLink } from '@/lib/settings';
import { cn } from '@/lib/cn';
import { QUIET } from './ui';

export async function WhatsAppLink({ className }: { className?: string }) {
  const [settings, t] = await Promise.all([getSettings(), getTranslations('common')]);
  const href = whatsappLink(settings, t('whatsapp.greeting', { name: settings.company.name }));
  if (!href) return null;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={cn(QUIET, className)}>
      <WhatsAppIcon className="size-4 text-[#25d366]" />
      {t('whatsapp.label')}
    </a>
  );
}
