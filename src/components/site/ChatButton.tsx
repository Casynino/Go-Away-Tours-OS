'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { ChevronsRight, X } from 'lucide-react';
import { useBackToClose } from '@/components/nav/history';
import { cn } from '@/lib/cn';
import { WhatsAppIcon } from './WhatsAppIcon';

type Props = {
  label: string;
  title: string;
  closeLabel: string;
  /** Ready messages: what the button says, and the WhatsApp address that opens with it typed. */
  quick: { text: string; href: string }[];
  className?: string;
};

/**
 * The floating "Chat" button. Pressing it offers a few ready messages; choosing one opens WhatsApp with it
 * typed, and the visitor sends it themselves.
 */
export function ChatButton({ label, title, closeLabel, quick, className }: Props) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const first = useRef<HTMLAnchorElement>(null);
  // The phone's Back button closes the panel rather than leaving the page.
  useBackToClose(open, () => setOpen(false));

  useEffect(() => {
    if (!open) return;
    first.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      button.current?.focus();
    };
    const onPress = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('pointerdown', onPress);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onPress);
    };
  }, [open]);

  return (
    // z-20 keeps it under the header and the menu; `.wa-float` (globals.css) lifts it clear of a bottom action bar on phones.
    <div ref={box} className={cn('wa-float fixed bottom-[calc(1rem+env(safe-area-inset-bottom,0px))] right-[max(1rem,env(safe-area-inset-right))] z-20 transition-transform duration-300 md:bottom-6 md:right-6', className)}>
      {open && (
        <div id={panelId} role="dialog" aria-label={title} className="rise-in absolute bottom-full right-0 mb-3 max-h-[calc(100dvh-10rem)] w-[min(18.5rem,calc(100vw-2rem))] overflow-y-auto rounded-[16px] border border-paper/12 bg-night/96 p-2 shadow-[0_24px_50px_-20px_rgb(0_0_0/0.8)] backdrop-blur-xl">
          <div className="flex items-center justify-between gap-3 pl-3">
            <p className="text-[0.8125rem] font-semibold text-mist">{title}</p>
            <button type="button" onClick={() => { setOpen(false); button.current?.focus(); }} aria-label={closeLabel} className="grid size-10 place-items-center rounded-full text-mist hover:bg-paper/10 hover:text-paper">
              <X aria-hidden className="size-4" />
            </button>
          </div>
          <ul className="divide-y divide-paper/10">
            {quick.map((q, i) => (
              <li key={q.href}>
                <a ref={i === 0 ? first : undefined} href={q.href} target="_blank" rel="noopener noreferrer" onClick={() => setOpen(false)} className="group/q flex min-h-12 items-center justify-between gap-3 rounded-[8px] px-3 py-2 text-[0.9375rem] leading-snug text-paper transition-colors hover:bg-paper/[0.06] hover:text-sun">
                  {q.text}
                  <ChevronsRight aria-hidden className="size-4 shrink-0 text-sun transition-transform duration-200 group-hover/q:translate-x-1" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
      <button
        ref={button}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        className="ml-auto flex min-h-12 items-center gap-2 rounded-full bg-teal pl-4 pr-5 text-[0.95rem] font-semibold text-paper shadow-card-lg transition-colors hover:bg-forest"
      >
        <WhatsAppIcon className="size-[1.35rem] text-[#25d366]" />
        {label}
      </button>
    </div>
  );
}
