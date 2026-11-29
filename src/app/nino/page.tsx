// "Developed by Nino" leads here: who built the system, what is live, and how to reach them. Kept small and short:
// few words, no boxed buttons. Words and projects: work.ts. Moving parts: Motion.tsx, Gallery.tsx, TechWorld.tsx.

import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowDown, ArrowLeft, ArrowUpRight } from 'lucide-react';
import { Reveal } from '@/components/motion/Reveal';
import { Gallery } from './Gallery';
import { Progress, ReadingLight, Screens, Tilt, Timeline, Typed } from './Motion';
import { TechWorld } from './TechWorld';
import { ABOUT, CONTACT, FEATURED, LIVE, MORE_WORK, ROLES, STACK, STEPS, TYPED } from './work';
import styles from './nino.module.css';

const WRAP = 'mx-auto w-full max-w-5xl px-5 sm:px-6';
const external = { target: '_blank', rel: 'noopener noreferrer' } as const;
const wa = (digits: string) => `https://wa.me/${digits}`;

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
  const nav = [['#about', 'About'], ['#work', 'Work'], ['#stack', 'Stack']] as const;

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
              <span key={i} aria-hidden style={{ animationDelay: `${0.1 + i * 0.08}s` }}>{letter}</span>
            ))}
          </h1>
          <ul className={`${styles.roles} ${styles.fade}`} style={{ animationDelay: '0.45s' }}>
            {ROLES.map((role) => <li key={role.title}>{role.title}</li>)}
          </ul>
          <p className={`${styles.build} ${styles.fade}`} style={{ animationDelay: '0.58s' }}>
            I design and build <br className="sm:hidden" />
            <Typed words={TYPED} />
          </p>
          <div className={`mt-4 flex flex-wrap items-center gap-x-7 ${styles.fade}`} style={{ animationDelay: '0.72s' }}>
            <a href="#work" className={styles.link}>
              See the work <ArrowDown aria-hidden className="size-4" />
            </a>
            <a href={wa(phone.digits)} {...external} className={`${styles.link} ${styles.plain}`}>
              WhatsApp me <ArrowUpRight aria-hidden className="size-4" />
            </a>
          </div>
          <p className={`${styles.count} ${styles.fade}`} style={{ animationDelay: '0.84s' }}>
            <b>{LIVE.length}</b> sites live <span aria-hidden>·</span> <b>{LIVE.length + MORE_WORK.length}</b> projects
          </p>
        </section>

        <Section id="about" title="What I do">
          <ReadingLight text={ABOUT} className={styles.statement} />
          <ul className={`${styles.lines} mt-5 sm:grid-cols-2`}>
            {ROLES.map((role, i) => (
              <Reveal as="li" key={role.title} delay={i * 80}>
                <h3>{role.title}</h3>
                <p>{role.line}</p>
              </Reveal>
            ))}
          </ul>
        </Section>

        <Section id="work" title="Selected work">
          <ol className="mt-5 grid gap-x-5 gap-y-7 sm:grid-cols-2">
            {FEATURED.map((feature, i) => {
              const site = LIVE.find((s) => s.key === feature.key)!;
              const domain = new URL(site.url).hostname.replace(/^www\./, '');
              const shots = Array.from({ length: feature.views }, (_, n) => `/media/work/${feature.key}-view${n + 1}.webp`);
              return (
                <Reveal as="li" key={feature.key} delay={(i % 2) * 110}>
                  <Tilt>
                    <a href={site.url} {...external} className="group block">
                      <span className={styles.frame}>
                        <span className={styles.bar}><i /><i /><i /><b>{domain}</b></span>
                        <Screens name={site.name} shots={shots} />
                      </span>
                      <span className="mt-2.5 flex items-center gap-1.5">
                        <span className="text-[1.05rem] font-bold text-white">{site.name}</span>
                        <ArrowUpRight aria-hidden className="size-4 text-[#ff6a5a] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                      </span>
                      <span className="block text-[0.875rem] text-[#aab5cd]">{feature.headline}</span>
                    </a>
                  </Tilt>
                </Reveal>
              );
            })}
          </ol>
        </Section>

        <Section id="live" title="All live sites">
          <Gallery sites={LIVE} />
        </Section>

        <Section id="more" title="More work">
          <ul className={`${styles.lines} mt-4 grid-cols-2 lg:grid-cols-3`}>
            {MORE_WORK.map((work) => {
              const body = (
                <>
                  <h3 className="flex items-center gap-1">
                    {work.name}
                    {work.code && <ArrowUpRight aria-hidden className="size-3.5 shrink-0 text-[#ff6a5a]" />}
                  </h3>
                  <p>{work.kind}</p>
                </>
              );
              return <li key={work.name}>{work.code ? <a href={work.code} {...external} className="block hover:text-white">{body}</a> : body}</li>;
            })}
          </ul>
        </Section>

        <Section id="process" title="How I work">
          <Timeline>
            {STEPS.map((step) => (
              <li key={step.title}>
                <h3 className="text-[1rem]">{step.title}</h3>
                <p className="mt-0.5 text-[0.875rem]">{step.line}</p>
              </li>
            ))}
          </Timeline>
        </Section>

        <Section id="stack" title="Tech stack">
          <dl className={styles.stack}>
            {STACK.map((group, i) => (
              <Reveal key={group.area} delay={i * 60} className={styles.stackRow}>
                <dt>{group.area}</dt>
                <dd>
                  {group.tools.map((tool) => <span key={tool}>{tool}</span>)}
                </dd>
              </Reveal>
            ))}
          </dl>
        </Section>

        <Section id="contact" title="Have something to build?">
          <ul className={`${styles.lines} mt-4 sm:grid-cols-3`}>
            {[
              { label: 'Email', value: CONTACT.email, href: `mailto:${CONTACT.email}` },
              ...CONTACT.whatsapp.map((n) => ({ label: `WhatsApp · ${n.place}`, value: n.shown, href: wa(n.digits) })),
            ].map(({ label, value, href }) => (
              <li key={label}>
                <a href={href} {...(href.startsWith('mailto') ? {} : external)} className="group block">
                  <p>{label}</p>
                  <h3 className="flex items-center gap-1.5 break-all">
                    {value}
                    <ArrowUpRight aria-hidden className="size-4 shrink-0 text-[#ff6a5a] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </h3>
                </a>
              </li>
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
