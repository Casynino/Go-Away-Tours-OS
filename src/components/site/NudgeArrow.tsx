import { ChevronsRight } from 'lucide-react';
import { cn } from '@/lib/cn';

/** The ZELab wallet's double arrow, nudging sideways to say "press here". Put it after the words of a planning link. */
export function NudgeArrow({ className }: { className?: string }) {
  return <ChevronsRight aria-hidden className={cn('nudge-go size-[1.2em] shrink-0', className)} strokeWidth={2.4} />;
}
