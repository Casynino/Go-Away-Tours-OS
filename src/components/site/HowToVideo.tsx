'use client';

// "Watch how to log in": plain words that open the half-minute film over the page. The film (upright, with
// sound) is only fetched once it is asked for.
import { useEffect, useRef, useState } from 'react';
import { Play, X } from 'lucide-react';
import { useBackToClose } from '@/components/nav/history';
import { cn } from '@/lib/cn';

const FILM = { src: '/media/video/how-to-log-in.mp4', poster: '/media/video/how-to-log-in.jpg' };

export function HowToVideo({ label, title, closeLabel, className }: { label: string; title: string; closeLabel: string; className?: string }) {
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  // The phone's Back button closes the film rather than leaving the page.
  useBackToClose(open, () => setOpen(false));

  useEffect(() => {
    const box = dialog.current;
    if (!box) return;
    if (open && !box.open) box.showModal();
    if (!open && box.open) box.close();
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn('inline-flex min-h-10 cursor-pointer items-center gap-2 text-[0.875rem] font-semibold text-paper underline decoration-paper/35 underline-offset-[5px] transition-colors hover:decoration-sun', className)}
      >
        <Play aria-hidden className="size-3.5 fill-sun text-sun" />
        {label}
      </button>
      <dialog
        ref={dialog}
        aria-label={title}
        onClose={() => setOpen(false)}
        // A press on the dark space around the film closes it.
        onClick={(event) => event.target === event.currentTarget && setOpen(false)}
        onKeyDown={(event) => event.stopPropagation()}
        className="m-0 h-dvh max-h-none w-dvw max-w-none bg-night/95 p-3 text-paper backdrop:bg-transparent open:grid open:place-items-center"
      >
        {open && (
          <div className="grid w-[min(26rem,100%,calc((100dvh-7rem)*9/16))] gap-2">
            <div className="flex items-center justify-between gap-3">
              <p className="truncate font-display text-lg leading-tight">{title}</p>
              <button type="button" onClick={() => setOpen(false)} aria-label={closeLabel} className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full text-mist hover:bg-paper/10 hover:text-paper">
                <X aria-hidden className="size-5" />
              </button>
            </div>
            <video src={FILM.src} poster={FILM.poster} controls autoPlay playsInline preload="metadata" className="aspect-[9/16] w-full rounded-[12px] bg-black" />
          </div>
        )}
      </dialog>
    </>
  );
}
