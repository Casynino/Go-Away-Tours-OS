// "Developed by Nino" leads here: who built the system, what is live, and how to reach them.

import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowDown, ArrowLeft, ArrowUpRight, Mail, MessageCircle } from 'lucide-react';
import { BUILT_WITH, CONTACT, LIVE, MORE_WORK, SKILLS } from './work';

const WRAP = 'mx-auto w-full max-w-6xl px-4 sm:px-6';
const external = { target: '_blank', rel: 'noopener noreferrer' } as const;
const wa = (digits: string) => `https://wa.me/${digits}`;

function Heading({ number, title, note }: { number: string; title: string; note?: string }) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-white/10 pb-3">
      <span aria-hidden className="font-mono text-xs text-mist/60">{number}</span>
      <h2 className="!font-sans text-[1.5rem] !font-bold leading-none tracking-tight text-paper sm:text-[2rem]">{title}</h2>
      {note && <p className="ml-auto text-xs text-mist sm:text-sm">{note}</p>}
    </div>
  );
}

function Action({ href, children, strong }: { href: string; children: ReactNode; strong?: boolean }) {
  return (
    <a href={href} {...(href.startsWith('#') ? {} : external)} className={`inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-sm font-semibold transition-colors ${strong ? 'bg-sun text-night hover:bg-paper' : 'border border-white/20 text-paper hover:border-white/45'}`}>
      {children}
    </a>
  );
}

export default function NinoPage() {
  const phone = CONTACT.whatsapp[0];
  return (
    <div className="min-h-dvh text-sand">
      <header className="sticky top-0 z-20 border-b border-white/10 bg-night/95 pt-[env(safe-area-inset-top)]">
        <div className={`${WRAP} flex h-14 items-center gap-3`}>
          <p className="text-base font-extrabold tracking-tight text-paper">NINO<span className="text-sun">.</span></p>
          <Link href="/" className="ml-auto inline-flex min-h-11 items-center gap-1.5 text-sm text-mist hover:text-paper">
            <ArrowLeft aria-hidden className="size-4" />
            Go Away Tours
          </Link>
          <a href="#contact" className="inline-flex min-h-9 items-center rounded-full bg-sun px-4 text-sm font-semibold text-night hover:bg-paper">Work with me</a>
        </div>
      </header>

      <main>
        <section className={`${WRAP} grid items-end gap-x-12 gap-y-5 pb-7 pt-8 md:grid-cols-[auto_minmax(0,1fr)] md:pb-10 md:pt-16`}>
          <div>
            <p className="font-mono text-[0.7rem] uppercase tracking-[0.18em] text-mist">Systems scientist &amp; developer</p>
            <h1 className="mt-2 !font-sans text-[clamp(4rem,17vw,9rem)] !font-extrabold leading-[0.85] !tracking-[-0.05em] text-paper">
              NINO<span className="text-sun">.</span>
            </h1>
          </div>
          <div>
            <p className="max-w-xl text-[1rem] leading-relaxed text-paper sm:text-[1.15rem]">
              Before I design a screen, I map how the business really works: who does what, where the money goes. <span className="text-mist">Then I design the system and build it around that.</span>
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <Action href="#live" strong>
                See the work <ArrowDown aria-hidden className="size-4" />
              </Action>
              <Action href={wa(phone.digits)}>
                <MessageCircle aria-hidden className="size-4" /> WhatsApp me
              </Action>
            </div>
            <p className="mt-3 flex items-center gap-2 text-xs text-mist">
              <span aria-hidden className="size-2 rounded-full bg-success" /> Available for select projects
            </p>
          </div>
        </section>

        <div className={WRAP}>
          <dl className="grid grid-cols-2 divide-x divide-white/10 border-y border-white/10">
            {[
              [LIVE.length, 'sites live right now'],
              [LIVE.length + MORE_WORK.length, 'projects shown here'],
            ].map(([value, label]) => (
              <div key={label} className="flex flex-col-reverse py-3 first:pr-4 last:pl-4 sm:flex-row-reverse sm:items-baseline sm:justify-end sm:gap-2">
                <dt className="text-xs text-mist sm:text-sm">{label}</dt>
                <dd className="text-2xl font-bold tabular-nums text-paper">{value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <section id="live" aria-label="Live work" className={`${WRAP} scroll-mt-16 pt-10`}>
          <Heading number="01" title="Live work" note="Tap one to visit it" />
          {/* Every card is the same size: two across on a phone, three on wider screens. */}
          <ul className="mt-4 grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-3">
            {LIVE.map((site) => {
              const domain = new URL(site.url).hostname.replace(/^www\./, '');
              return (
                <li key={site.key}>
                  <a href={site.url} {...external} className="group flex h-full flex-col overflow-hidden rounded-[14px] border border-white/10 bg-white/3 transition-colors hover:border-sun/50">
                    <span className="flex items-center gap-1 border-b border-white/10 px-2 py-1.5">
                      {[0, 1, 2].map((dot) => <span key={dot} aria-hidden className="size-1.5 shrink-0 rounded-full bg-white/25" />)}
                      <span className="ml-1 min-w-0 truncate font-mono text-[0.7rem] text-mist">{domain}</span>
                    </span>
                    <span className="relative block aspect-[16/10]">
                      <Image src={`/media/work/${site.key}.webp`} alt={`${site.name}: the home page`} fill sizes="(min-width: 1024px) 23rem, 50vw" className="object-cover object-top" />
                      {site.here && <span className="absolute bottom-1.5 left-1.5 rounded-full bg-sun px-2 py-0.5 text-[0.7rem] font-bold text-night">You are here</span>}
                    </span>
                    <span className="flex flex-1 flex-col p-2.5 sm:p-4">
                      <span className="truncate font-mono text-[0.7rem] uppercase tracking-wide text-mist">{site.kind}</span>
                      <span className="mt-1 flex items-start gap-1">
                        <span className="line-clamp-2 min-h-[2.5em] min-w-0 flex-1 text-[0.9rem] font-bold leading-tight text-paper sm:text-[1.1rem]">{site.name}</span>
                        <ArrowUpRight aria-hidden className="size-4 shrink-0 text-sun transition-transform group-hover:-translate-y-px group-hover:translate-x-px" />
                      </span>
                      <span className="mt-1.5 line-clamp-3 min-h-[4.2em] text-sm leading-[1.4] text-mist max-sm:hidden">{site.about}</span>
                      <span className="mt-3 flex h-6 flex-wrap gap-1.5 overflow-hidden max-sm:hidden">
                        {site.tags.map((tag) => <span key={tag} className="rounded-full border border-white/12 px-2.5 text-xs leading-[1.4rem] text-sand">{tag}</span>)}
                      </span>
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
        </section>

        <section aria-label="More work" className={`${WRAP} pt-10`}>
          <Heading number="02" title="More work" note="Code you can read, and private projects" />
          {/* Two across on a phone too, there with names only, so the list stays short. */}
          <ul className="mt-4 grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-3">
            {MORE_WORK.map((work) => {
              const body = (
                <>
                  <span className="flex items-center justify-between gap-2 max-sm:flex-col-reverse max-sm:items-start max-sm:gap-1">
                    <span className="max-w-full min-w-0 truncate font-mono text-[0.7rem] uppercase tracking-wide text-mist">{work.kind}</span>
                    <span className={`inline-flex shrink-0 items-center gap-0.5 text-[0.7rem] font-semibold ${work.code ? 'text-sun' : 'text-mist/70'}`}>
                      {work.code ? <>See the code <ArrowUpRight aria-hidden className="size-3" /></> : work.note}
                    </span>
                  </span>
                  <span className="mt-1 block text-[0.95rem] font-bold text-paper">{work.name}</span>
                  <span className="mt-1 line-clamp-2 text-sm leading-[1.4] text-mist max-sm:hidden">{work.about}</span>
                </>
              );
              const box = 'block h-full rounded-[14px] border border-white/10 bg-white/3 p-3 sm:p-3.5';
              return <li key={work.name}>{work.code ? <a href={work.code} {...external} className={`${box} hover:border-sun/50`}>{body}</a> : <div className={box}>{body}</div>}</li>;
            })}
          </ul>
        </section>

        <section aria-label="What I do" className={`${WRAP} pt-10`}>
          <Heading number="03" title="What I do" note="From the business question to the shipped product" />
          <div className="mt-4 grid gap-6 lg:grid-cols-2">
            <ul className="flex flex-wrap content-start gap-2">
              {SKILLS.map((skill) => <li key={skill} className="rounded-full border border-white/12 px-3 py-1.5 text-sm text-sand">{skill}</li>)}
            </ul>
            <dl className="divide-y divide-white/10 border-y border-white/10">
              {BUILT_WITH.map(([area, tools]) => (
                <div key={area} className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-3 py-2.5 text-sm">
                  <dt className="text-mist">{area}</dt>
                  <dd className="text-paper">{tools}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section id="contact" aria-label="Work with me" className={`${WRAP} scroll-mt-16 pt-10`}>
          <Heading number="04" title="Have something to build?" />
          <p className="mt-3 max-w-xl text-sm text-mist sm:text-base">Tell me what the business needs. I will come back with how I would build it, how long it takes and what it costs.</p>
          <ul className="mt-4 grid gap-2.5 sm:grid-cols-3 sm:gap-4">
            {[
              { label: 'Email', value: CONTACT.email, href: `mailto:${CONTACT.email}`, icon: Mail },
              ...CONTACT.whatsapp.map((n) => ({ label: `WhatsApp · ${n.place}`, value: n.shown, href: wa(n.digits), icon: MessageCircle })),
            ].map(({ label, value, href, icon: Icon }) => (
              <li key={label}>
                <a href={href} {...(href.startsWith('mailto') ? {} : external)} className="flex min-h-16 items-center gap-3 rounded-[14px] border border-white/10 bg-white/3 px-3.5 py-2.5 hover:border-sun/50">
                  <Icon aria-hidden className="size-4 shrink-0 text-sun" />
                  <span className="min-w-0">
                    <span className="block text-xs text-mist">{label}</span>
                    <span className="block break-words text-sm font-semibold text-paper">{value}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      </main>

      <footer className={`${WRAP} mt-10 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3 text-xs text-mist/70`}>
        <p>© {new Date().getFullYear()} Nino</p>
        <Link href="/" className="inline-flex min-h-9 items-center hover:text-paper">Back to Go Away Tours</Link>
      </footer>
    </div>
  );
}
