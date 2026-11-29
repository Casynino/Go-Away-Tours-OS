import { getTranslations } from 'next-intl/server';
import { MessageCircle } from 'lucide-react';
import { buttonClass } from '@/components/ui/Button';
import { getSettings, whatsappLink } from '@/lib/settings';
import { cn } from '@/lib/cn';

type Props = {
  /** "floating" sits bottom right on every screen (the layout mounts it once). "inline" is a normal button. */
  variant?: 'floating' | 'inline';
  /** For "inline": "auto" follows the Section it sits in, "night" and "paper" force light or ink colours. */
  tone?: 'auto' | 'night' | 'paper';
  /** Replaces the default greeting, for example to name the tour being viewed. */
  message?: string;
  label?: string;
  className?: string;
};

const INK = {
  auto: 'group-data-[surface=light]/section:!border-ink/20 group-data-[surface=light]/section:!text-ink group-data-[surface=light]/section:hover:!border-ink/50 group-data-[surface=light]/section:hover:!bg-ink/5',
  night: '',
  paper: '!border-ink/20 !text-ink hover:!border-ink/50 hover:!bg-ink/5',
} as const;

/** Opens a WhatsApp chat with the business number. Renders nothing until a number is saved in Settings. */
export async function WhatsAppButton({ variant = 'floating', tone = 'auto', message, label, className }: Props) {
  const [settings, t] = await Promise.all([getSettings(), getTranslations('common')]);
  const href = whatsappLink(settings, message ?? t('whatsapp.greeting', { name: settings.company.name }));
  if (!href) return null;
  const text = label ?? t('whatsapp.label');

  if (variant === 'inline') {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" className={buttonClass('secondary', 'md', cn('!rounded-full', INK[tone], className))}>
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
        // A round button on phones, a labelled pill from tablets up. z-20 keeps it under the header, the menu and
        // any bottom action bar; `.wa-float` (globals.css) also lifts it clear of such a bar on phones.
        'wa-float group/wa fixed bottom-[calc(1rem+env(safe-area-inset-bottom,0px))] right-[max(1rem,env(safe-area-inset-right))] z-20 inline-flex size-12 items-center justify-center rounded-full bg-teal text-paper shadow-card-lg transition-[transform,background-color] duration-300 hover:bg-forest md:bottom-6 md:right-6 md:size-auto md:min-h-12 md:gap-2.5 md:pl-4 md:pr-5 md:text-[0.95rem] md:font-semibold',
        className,
      )}
    >
      <MessageCircle aria-hidden className="size-[1.35rem] transition-transform duration-300 group-hover/wa:-rotate-6 md:size-5" strokeWidth={1.75} />
      <span className="max-md:sr-only">{text}</span>
    </a>
  );
}
