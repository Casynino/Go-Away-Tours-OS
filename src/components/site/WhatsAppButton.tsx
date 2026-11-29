import { getTranslations } from 'next-intl/server';
import { getSettings, whatsappLink } from '@/lib/settings';
import { cn } from '@/lib/cn';
import { ChatButton } from './ChatButton';
import { WhatsAppIcon } from './WhatsAppIcon';

/** The ready messages offered by the floating button, in this order (messages/<language>/common.json). */
const QUICK = ['hello', 'safari', 'climb', 'zanzibar', 'price'] as const;

type Props = {
  /** "floating" is the round WhatsApp button bottom right, with ready messages (the layout mounts it once). "inline" is a text link. */
  variant?: 'floating' | 'inline';
  /** For "inline": "auto" follows the Section it sits in, "night" and "paper" force light or ink colours. */
  tone?: 'auto' | 'night' | 'paper';
  /** Replaces the default greeting, for example to name the tour being viewed. */
  message?: string;
  label?: string;
  className?: string;
};


/** Opens a WhatsApp chat with the business number. Renders nothing until a number is saved in Settings. */
export async function WhatsAppButton({ variant = 'floating', message, label, className }: Props) {
  const [settings, t] = await Promise.all([getSettings(), getTranslations('common')]);
  const href = whatsappLink(settings, message ?? t('whatsapp.greeting', { name: settings.company.name }));
  if (!href) return null;
  const text = label ?? t('whatsapp.label');

  if (variant === 'inline') {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={cn('inline-flex min-h-10 items-center gap-1.5 text-[0.9rem] font-semibold text-paper underline decoration-paper/35 underline-offset-[5px] transition-colors hover:decoration-sun', className)}>
        <WhatsAppIcon className="size-4 text-[#25d366]" />
        {text}
      </a>
    );
  }

  const quick = QUICK.map((key) => ({
    // The greeting names the company as it is saved in Settings.
    text: t(`whatsapp.quick.${key}.show`, { name: settings.company.name }),
    href: whatsappLink(settings, t(`whatsapp.quick.${key}.send`, { name: settings.company.name }))!,
  }));
  return <ChatButton label={label ?? t('whatsapp.open')} title={t('whatsapp.title')} closeLabel={t('whatsapp.close')} quick={quick} className={className} />;
}
