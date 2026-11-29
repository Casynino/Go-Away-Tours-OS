import type { ReactNode } from 'react';
import { Section } from '@/components/site/Section';

/** A small glass panel under a short title: the shape of every sign-in style page. */
export function AccountShell({ title, intro, children, footer }: { title: string; intro: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <Section space="none" className="pb-12 pt-[5.5rem] md:pb-16 md:pt-32">
      <div className="mx-auto max-w-md">
        <h1 className="font-display text-[clamp(1.9rem,5vw,2.5rem)] leading-tight text-paper on-world">{title}</h1>
        <p className="mt-2 text-[0.9375rem] text-paper/85 on-world">{intro}</p>
        <div className="glass mt-5 p-5 sm:p-6">{children}</div>
        {footer && <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-[0.875rem]">{footer}</div>}
      </div>
    </Section>
  );
}
