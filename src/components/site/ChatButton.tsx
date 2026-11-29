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
 * The floating WhatsApp button: the icon alone, with a ring that spreads from it so people notice it can be
 * tapped. Pressing it offers a few ready messages; choosing one opens WhatsApp with it typed, and the visitor
 * sends it themselves.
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
        <div id={panelId} role="dialog" aria-label={title} className="rise-in absolute bottom-full right-0 mb-2.5 max-h-[calc(100dvh-10rem)] w-60 max-w-[calc(100vw-2rem)] overflow-y-auto rounded-[14px] border border-paper/12 bg-night/96 p-1 shadow-[0_18px_40px_-18px_rgb(0_0_0/0.8)] backdrop-blur-xl">
          <div className="flex items-center justify-between gap-2 border-b border-paper/10 pl-2.5">
            <p className="text-xs font-semibold text-mist">{title}</p>
            <button type="button" onClick={() => { setOpen(false); button.current?.focus(); }} aria-label={closeLabel} className="grid size-9 place-items-center rounded-full text-mist hover:bg-paper/10 hover:text-paper">
              <X aria-hidden className="size-3.5" />
            </button>
          </div>
          <ul>
            {quick.map((q, i) => (
              <li key={q.href}>
                <a ref={i === 0 ? first : undefined} href={q.href} target="_blank" rel="noopener noreferrer" onClick={() => setOpen(false)} className="group/q flex min-h-10 items-center justify-between gap-2 rounded-[8px] px-2.5 py-1.5 text-[0.84rem] leading-snug text-paper transition-colors hover:bg-paper/[0.07] hover:text-sun">
                  {q.text}
                  <ChevronsRight aria-hidden className="size-3.5 shrink-0 text-sun transition-transform duration-200 group-hover/q:translate-x-0.5" />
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
        aria-label={label}
        title={label}
        className="relative ml-auto grid size-12 place-items-center md:size-14 rounded-full bg-[#25d366] text-white shadow-card-lg transition-transform hover:scale-105 active:scale-95"
      >
        {!open && <span aria-hidden className="wa-ring" />}
        <WhatsAppIcon className="relative size-6 md:size-7" />
      </button>
    </div>
  );
}
