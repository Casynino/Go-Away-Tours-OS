import { ArrowUpRight } from 'lucide-react';
import { cn } from '@/lib/cn';

/** "… by Nino": who built the system, opening their own site. */
export function Credit({ label, className }: { label: string; className?: string }) {
  return (
    <p className={cn('flex text-[0.78rem] text-mist/60', className)}>
      <a href="https://www.casynino.com/" target="_blank" rel="noopener noreferrer" className="group inline-flex min-h-9 items-center gap-1 transition-colors hover:text-paper">
        {label} <span className="font-semibold text-paper">Nino</span>
        <ArrowUpRight aria-hidden className="size-3.5 transition-transform group-hover:-translate-y-px group-hover:translate-x-px" />
      </a>
    </p>
  );
}
