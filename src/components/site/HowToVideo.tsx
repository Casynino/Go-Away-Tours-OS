'use client';

// "Watch how to log in": plain words that open the half-minute film over the page. The film is only fetched
// once it is asked for. A screen held upright gets the upright film, any other the wide one.
import { useEffect, useRef, useState } from 'react';
import { Play, X } from 'lucide-react';
import { useBackToClose } from '@/components/nav/history';
import { cn } from '@/lib/cn';

const FILMS = {
  wide: { src: '/media/video/how-to-log-in.mp4', poster: '/media/video/how-to-log-in.jpg', frame: 'aspect-video w-[min(60rem,100%,calc((100dvh-7rem)*16/9))]' },
  tall: { src: '/media/video/how-to-log-in-tall.mp4', poster: '/media/video/how-to-log-in-tall.jpg', frame: 'aspect-[9/16] w-[min(26rem,100%,calc((100dvh-7rem)*9/16))]' },
};

export function HowToVideo({ label, title, closeLabel, className }: { label: string; title: string; closeLabel: string; className?: string }) {
  const [shape, setShape] = useState<keyof typeof FILMS | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const open = shape !== null;
  // The phone's Back button closes the film rather than leaving the page.
  useBackToClose(open, () => setShape(null));

  useEffect(() => {
    const box = dialog.current;
    if (!box) return;
    if (open && !box.open) box.showModal();
    if (!open && box.open) box.close();
  }, [open]);

  const film = shape && FILMS[shape];

  return (
    <>
      <button
        type="button"
        onClick={() => setShape(window.matchMedia('(orientation: portrait)').matches ? 'tall' : 'wide')}
        className={cn('inline-flex min-h-10 cursor-pointer items-center gap-2 text-[0.875rem] font-semibold text-paper underline decoration-paper/35 underline-offset-[5px] transition-colors hover:decoration-sun', className)}
      >
        <Play aria-hidden className="size-3.5 fill-sun text-sun" />
        {label}
      </button>
      <dialog
        ref={dialog}
        aria-label={title}
        onClose={() => setShape(null)}
        // A press on the dark space around the film closes it.
        onClick={(event) => event.target === event.currentTarget && setShape(null)}
        onKeyDown={(event) => event.stopPropagation()}
        className="m-0 h-dvh max-h-none w-dvw max-w-none bg-night/95 p-3 text-paper backdrop:bg-transparent open:grid open:place-items-center"
      >
        {film && (
          <div className={cn('grid gap-2', film.frame)}>
            <div className="flex items-center justify-between gap-3">
              <p className="truncate font-display text-lg leading-tight">{title}</p>
              <button type="button" onClick={() => setShape(null)} aria-label={closeLabel} className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full text-mist hover:bg-paper/10 hover:text-paper">
                <X aria-hidden className="size-5" />
              </button>
            </div>
            <video src={film.src} poster={film.poster} controls autoPlay playsInline preload="metadata" className={cn('w-full rounded-[12px] bg-black', shape === 'tall' ? 'aspect-[9/16]' : 'aspect-video')} />
          </div>
        )}
      </dialog>
    </>
  );
}
