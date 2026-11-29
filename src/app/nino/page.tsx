// "Developed by Nino" leads here: who built the system, their work and how to reach them. Few words, work first.
// Words and projects: work.ts. The stage of work: Stage.tsx. Moving parts: Motion.tsx and the picture in TechWorld.tsx.

import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowDown, ArrowLeft, ArrowUpRight, Mail, MessageCircle, PenTool, Server, TrendingUp } from 'lucide-react';
import { Reveal } from '@/components/motion/Reveal';
import { Progress, Typed } from './Motion';
import { TechWorld } from './TechWorld';
import { Stage } from './Stage';
import { CONTACT, LIVE_COUNT, PROJECTS, ROLES, STACK, STEPS, TITLE, TYPED } from './work';
import styles from './nino.module.css';

const WRAP = 'mx-auto w-full max-w-6xl px-5 sm:px-6';
const external = { target: '_blank', rel: 'noopener noreferrer' } as const;
const wa = (digits: string) => `https://wa.me/${digits}`;
const ROLE_ICONS = [Server, TrendingUp, PenTool];

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={`${WRAP} ${styles.section}`}>
      <Reveal>
        <h2 id={`${id}-title`} className={styles.title}>{title}</h2>
      </Reveal>
      {children}
    </section>
  );
}

export default function NinoPage() {
  const phone = CONTACT.whatsapp[0];
  const nav = [['#work', 'Work'], ['#about', 'About'], ['#stack', 'Stack']] as const;

  return (
    <div className={styles.page}>
      <TechWorld />
      <Progress />

      <header className={styles.header}>
        <div className={`${WRAP} flex h-12 items-center gap-5 text-[0.8125rem]`}>
          <a href="#top" className={styles.mark}>NINO<i>.</i></a>
          <nav aria-label="On this page" className="ml-2 hidden gap-5 md:flex">
            {nav.map(([href, label]) => <a key={href} href={href} className="py-2 transition-colors hover:text-white">{label}</a>)}
          </nav>
          <Link href="/" className="ml-auto inline-flex min-h-11 items-center gap-1.5 hover:text-white">
            <ArrowLeft aria-hidden className="size-3.5" />
            Go Away Tours
          </Link>
          <a href="#contact" className={styles.link}>Contact</a>
        </div>
      </header>

      <main id="top">
        <section aria-label="Introduction" className={`${WRAP} ${styles.hero}`}>
          <h1 className={styles.name} aria-label="Nino">
            {['N', 'I', 'N', 'O', '.'].map((letter, i) => (
              <span key={i} aria-hidden style={{ animationDelay: `${0.05 + i * 0.06}s` }}>{letter}</span>
            ))}
          </h1>
          <p className={`${styles.role} ${styles.fade}`} style={{ animationDelay: '0.3s' }}>{TITLE}</p>
          <p className={`${styles.build} ${styles.fade}`} style={{ animationDelay: '0.4s' }}>
            I design and build <br className="sm:hidden" />
            <Typed words={TYPED} />
          </p>
          <div className={`mt-4 flex flex-wrap items-center justify-center gap-x-7 ${styles.fade}`} style={{ animationDelay: '0.5s' }}>
            <a href="#work" className={styles.link}>
              See the work <ArrowDown aria-hidden className="size-4" />
            </a>
            <a href={wa(phone.digits)} {...external} className={`${styles.link} ${styles.plain}`}>
              WhatsApp me <ArrowUpRight aria-hidden className="size-4" />
            </a>
          </div>
          <p className={`${styles.count} ${styles.fade}`} style={{ animationDelay: '0.6s' }}>
            <b>{LIVE_COUNT}</b> sites live <span aria-hidden>·</span> <b>{PROJECTS.length}</b> projects
          </p>
        </section>

        <Section id="work" title="My work">
          <Stage />
        </Section>

        <Section id="about" title="What I do">
          <ul className={`${styles.grid} md:grid-cols-3`}>
            {ROLES.map((role, i) => {
              const Icon = ROLE_ICONS[i];
              return (
                <Reveal as="li" key={role.title} delay={i * 90} className="h-full">
                  <div className={styles.panel}>
                    <span className={styles.mini}><Icon aria-hidden className="size-4" /></span>
                    <h3>{role.title}</h3>
                    <p>{role.line}</p>
                  </div>
                </Reveal>
              );
            })}
          </ul>
        </Section>

        <Section id="process" title="How I work">
          <ol className={`${styles.grid} grid-cols-2 lg:grid-cols-4`}>
            {STEPS.map((step, i) => (
              <Reveal as="li" key={step.title} delay={i * 90} className="h-full">
                <div className={styles.panel}>
                  <span aria-hidden className={styles.step}>{`0${i + 1}`}</span>
                  <h3>{step.title}</h3>
                  <p>{step.line}</p>
                </div>
              </Reveal>
            ))}
          </ol>
        </Section>

        <Section id="stack" title="Tech stack">
          <ul className={`${styles.grid} grid-cols-2 lg:grid-cols-3`}>
            {STACK.map((group, i) => (
              <Reveal as="li" key={group.area} delay={i * 60} className="h-full">
                <div className={styles.panel}>
                  <p className={styles.area}>{group.area}</p>
                  <span className={styles.tools}>
                    {group.tools.map((tool) => <span key={tool} className={styles.tag}>{tool}</span>)}
                  </span>
                </div>
              </Reveal>
            ))}
          </ul>
        </Section>

        <Section id="contact" title="Have something to build?">
          <ul className={`${styles.grid} sm:grid-cols-3`}>
            {[
              { label: 'Email', value: CONTACT.email, href: `mailto:${CONTACT.email}`, icon: Mail },
              ...CONTACT.whatsapp.map((n) => ({ label: `WhatsApp · ${n.place}`, value: n.shown, href: wa(n.digits), icon: MessageCircle })),
            ].map(({ label, value, href, icon: Icon }, i) => (
              <Reveal as="li" key={label} delay={i * 90} className="h-full">
                <a href={href} {...(href.startsWith('mailto') ? {} : external)} className={`${styles.panel} ${styles.contact}`}>
                  <span className={styles.mini}><Icon aria-hidden className="size-4" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs text-[#9aa7c4]">{label}</span>
                    <span className="block break-words text-[0.9rem] font-bold text-white">{value}</span>
                  </span>
                  <ArrowUpRight aria-hidden className="size-4 shrink-0 text-[#ff6a5a]" />
                </a>
              </Reveal>
            ))}
          </ul>
        </Section>
      </main>

      <footer className={`${WRAP} mt-12 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pb-[calc(0.75rem+env(safe-area-inset-bottom))] pt-2 text-xs text-[#9aa7c4]`}>
        <p>© {new Date().getFullYear()} Nino</p>
        <Link href="/" className="inline-flex min-h-9 items-center hover:text-white">Back to Go Away Tours</Link>
      </footer>
    </div>
  );
}
