import { getTranslations } from 'next-intl/server';
import { MessageCircle } from 'lucide-react';
import { buttonClass } from '@/components/ui/Button';
import { getSettings, whatsappLink } from '@/lib/settings';
import { cn } from '@/lib/cn';

type Props = {
  /** "floating" sits bottom right on tablet and desktop (phones use the tab bar menu). "inline" is a normal button. */
  variant?: 'floating' | 'inline';
  /** For "inline" on a light section. */
  tone?: 'night' | 'paper';
  /** Replaces the default greeting, for example to name the tour being viewed. */
  message?: string;
  label?: string;
  className?: string;
};

/** Opens a WhatsApp chat with the business number. Renders nothing until a number is saved in Settings. */
export async function WhatsAppButton({ variant = 'floating', tone = 'night', message, label, className }: Props) {
  const [settings, t] = await Promise.all([getSettings(), getTranslations('common')]);
  const href = whatsappLink(settings, message ?? t('whatsapp.greeting', { name: settings.company.name }));
  if (!href) return null;
  const text = label ?? t('whatsapp.label');

  if (variant === 'inline') {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={buttonClass(
          'secondary',
          'md',
          cn(tone === 'paper' && '!border-ink/25 !text-ink hover:!border-ink/55 hover:!bg-ink/5', className),
        )}
      >
        <MessageCircle aria-hidden className="size-[1.1rem]" strokeWidth={1.75} />
        {text}
      </a>
    );
  }

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        // Hidden below md, where the bottom tab bar lives and its menu already offers WhatsApp.
        'group/wa fixed bottom-6 right-6 z-30 hidden min-h-12 items-center gap-2.5 rounded-[12px] border border-mist/25 bg-teal pl-3.5 pr-4 text-[0.95rem] font-semibold text-paper shadow-[0_14px_30px_-14px_rgb(0_0_0/0.75)] transition-colors hover:bg-forest md:inline-flex',
        className,
      )}
    >
      <MessageCircle aria-hidden className="size-5 text-sun transition-transform duration-300 group-hover/wa:-rotate-6" strokeWidth={1.75} />
      {text}
    </a>
  );
}
