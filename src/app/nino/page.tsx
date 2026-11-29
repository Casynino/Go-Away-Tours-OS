// "Developed by Nino" leads here: who built the system, how they work, what is live, and how to reach them.
// Words and projects: work.ts. Moving parts: Motion.tsx, Gallery.tsx and the live picture in TechWorld.tsx.

import Link from 'next/link';
import type { ReactNode } from 'react';
import { ArrowDown, ArrowLeft, ArrowUpRight, Mail, MessageCircle } from 'lucide-react';
import { Reveal } from '@/components/motion/Reveal';
import { Gallery } from './Gallery';
import { Count, Progress, ReadingLight, Screens, Tilt, Timeline, Typed } from './Motion';
import { TechWorld } from './TechWorld';
import { ABOUT, BUILT_WITH, CONTACT, FEATURED, LIVE, MORE_WORK, SKILLS, STEPS, STRENGTHS, TYPED, WHY } from './work';
import styles from './nino.module.css';

const WRAP = 'mx-auto w-full max-w-6xl px-4 sm:px-6';
const external = { target: '_blank', rel: 'noopener noreferrer' } as const;
const wa = (digits: string) => `https://wa.me/${digits}`;
const two = (n: number) => String(n).padStart(2, '0');

function Section({ id, kicker, title, children }: { id: string; kicker: string; title: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={`${WRAP} ${styles.section}`}>
      <Reveal>
        <p className={styles.kicker}>{kicker}</p>
        <h2 id={`${id}-title`} className={styles.title}>{title}</h2>
      </Reveal>
      {children}
    </section>
  );
}

export default function NinoPage() {
  const phone = CONTACT.whatsapp[0];
  const nav = [['#about', 'About'], ['#featured', 'Work'], ['#process', 'How I work']] as const;

  return (
    <div className={styles.page}>
      <TechWorld />
      <Progress />

      <header className={styles.header}>
        <div className={`${WRAP} flex h-14 items-center gap-3`}>
          <a href="#top" className={styles.mark}>NINO<i>.</i></a>
          <nav aria-label="On this page" className="ml-6 hidden gap-5 text-sm md:flex">
            {nav.map(([href, label]) => <a key={href} href={href} className="py-2 transition-colors hover:text-white">{label}</a>)}
          </nav>
          <Link href="/" className="ml-auto inline-flex min-h-11 items-center gap-1.5 text-[0.8125rem] hover:text-white">
            <ArrowLeft aria-hidden className="size-4" />
            Go Away Tours
          </Link>
          <a href="#contact" className={`${styles.solid} !min-h-9 !px-3.5 !text-[0.8125rem]`}>Work with me</a>
        </div>
      </header>

      <main id="top">
        <section aria-label="Introduction" className={`${WRAP} ${styles.hero}`}>
          <p className={`${styles.kicker} ${styles.fade}`}>Systems scientist · Designer · Developer</p>
          <h1 className={styles.name} aria-label="Nino">
            {['N', 'I', 'N', 'O', '.'].map((letter, i) => (
              <span key={i} aria-hidden style={{ animationDelay: `${0.1 + i * 0.09}s` }}>{letter}</span>
            ))}
          </h1>
          <p className={`${styles.build} ${styles.fade}`} style={{ animationDelay: '0.55s' }}>
            I design and build <br className="sm:hidden" />
            <Typed words={TYPED} />
          </p>
          <p className={`${styles.lead} ${styles.fade}`} style={{ animationDelay: '0.7s' }}>
            I turn the way a business really runs into software people use every day: the website customers see and the system the team works in behind it.
          </p>
          <div className={`mt-5 flex flex-wrap gap-2.5 ${styles.fade}`} style={{ animationDelay: '0.82s' }}>
            <a href="#featured" className={styles.solid}>
              See the work <ArrowDown aria-hidden className="size-4" />
            </a>
            <a href={wa(phone.digits)} {...external} className={styles.ghost}>
              <MessageCircle aria-hidden className="size-4" /> WhatsApp me
            </a>
          </div>
          <div className={`${styles.figures} ${styles.fade}`} style={{ animationDelay: '0.95s' }}>
            <p className={styles.figure}><b><Count to={LIVE.length} /></b><small>sites live right now</small></p>
            <p className={styles.figure}><b><Count to={LIVE.length + MORE_WORK.length} /></b><small>projects shown here</small></p>
          </div>
        </section>

        <Section id="about" kicker="Who is Nino" title="One person, from the business question to the shipped product.">
          <ReadingLight text={ABOUT} className={styles.statement} />
          <ul className="mt-6 grid gap-2.5 sm:gap-4 md:grid-cols-3">
            {STRENGTHS.map((strength, i) => (
              <Reveal as="li" key={strength.title} delay={i * 110} className="h-full">
                <div className={styles.glass}>
                  <span className={styles.number}>{two(i + 1)}</span>
                  <h3 className="mt-1.5 text-[1.2rem]">{strength.title}</h3>
                  <p className="mt-2 text-[0.9rem] leading-relaxed">{strength.text}</p>
                  <ul className={styles.chips}>
                    {strength.skills.map((skill) => <li key={skill}>{skill}</li>)}
                  </ul>
                </div>
              </Reveal>
            ))}
          </ul>
          <Reveal>
            <p className={styles.why}>
              <strong className="mr-1.5 text-[#ff8b7e]">Why I work this way.</strong>
              {WHY}
            </p>
          </Reveal>
        </Section>

        <Section id="featured" kicker="Selected work" title="Six systems, up close.">
          <ol className="mt-6 grid gap-12 sm:gap-20">
            {FEATURED.map((feature, i) => {
              const site = LIVE.find((s) => s.key === feature.key)!;
              const domain = new URL(site.url).hostname.replace(/^www\./, '');
              const shots = Array.from({ length: feature.views }, (_, n) => `/media/work/${feature.key}-view${n + 1}.webp`);
              return (
                <li key={feature.key} className="grid items-center gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-10">
                  <Reveal className={i % 2 ? 'lg:order-last' : ''}>
                    <Tilt>
                      <a href={site.url} {...external} className={styles.frame} aria-label={`Visit ${site.name}`}>
                        <span className={styles.bar}><i /><i /><i /><b>{domain}</b></span>
                        <Screens name={site.name} shots={shots} />
                      </a>
                    </Tilt>
                  </Reveal>
                  <Reveal delay={120}>
                    <p className="font-mono text-[0.7rem] uppercase tracking-[0.14em] text-[#5ce6ff]">
                      <span className="text-[#ff6a5a]">{two(i + 1)}</span> {site.kind}
                    </p>
                    <h3 className="mt-1.5 text-[1.55rem] leading-tight sm:text-[2rem]">{site.name}</h3>
                    <p className="mt-1 text-[1rem] font-semibold text-white">{feature.headline}</p>
                    <p className="mt-1.5 text-[0.9rem] leading-relaxed">{site.about}</p>
                    <ul className={styles.inside}>
                      {feature.inside.map((item) => <li key={item}>{item}</li>)}
                    </ul>
                    <a href={site.url} {...external} className={`${styles.ghost} mt-4`}>
                      Visit the site <ArrowUpRight aria-hidden className="size-4" />
                    </a>
                  </Reveal>
                </li>
              );
            })}
          </ol>
        </Section>

        <Section id="live" kicker="Live work" title={`${LIVE.length} sites you can open today.`}>
          <Gallery sites={LIVE} />
        </Section>

        <Section id="process" kicker="How I work" title="Four steps, and you see it the whole way.">
          <Timeline>
            {STEPS.map((step, i) => (
              <li key={step.title}>
                <div className={styles.glass}>
                  <span className={styles.number}>{two(i + 1)}</span>
                  <h3 className="mt-1 text-[1.15rem]">{step.title}</h3>
                  <p className="mt-1.5 text-[0.9rem] leading-relaxed">{step.text}</p>
                </div>
              </li>
            ))}
          </Timeline>
        </Section>

        <Section id="tools" kicker="What I do" title="The tools behind it.">
          <ul className="mt-5 grid gap-2.5 sm:gap-4 md:grid-cols-3">
            {SKILLS.map((group, i) => (
              <Reveal as="li" key={group.group} delay={i * 100} className="h-full">
                <div className={styles.glass}>
                  <h3 className="text-[1.05rem]">{group.group}</h3>
                  <ul className={styles.chips}>{group.items.map((item) => <li key={item}>{item}</li>)}</ul>
                </div>
              </Reveal>
            ))}
          </ul>
          <dl className="mt-2.5 grid gap-2.5 sm:mt-4 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
            {BUILT_WITH.map(([area, tools]) => (
              <div key={area} className={styles.row}>
                <dt className="font-mono text-[0.7rem] uppercase tracking-wide text-[#5ce6ff]">{area}</dt>
                <dd className="mt-1 text-sm text-white">{tools}</dd>
              </div>
            ))}
          </dl>
        </Section>

        <Section id="more" kicker="Also built" title="More work.">
          {/* Two across on a phone too, there with names only, so the list stays short. */}
          <ul className="mt-5 grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-3">
            {MORE_WORK.map((work) => {
              const body = (
                <>
                  <span className="block truncate font-mono text-[0.7rem] uppercase tracking-wide text-[#9aa7c4]">{work.kind}</span>
                  <span className="mt-1 block text-[0.95rem] font-bold text-white">{work.name}</span>
                  <span className="mt-1 line-clamp-2 text-sm leading-[1.4] text-[#aab5cd] max-sm:hidden">{work.about}</span>
                  <span className={`mt-2 flex items-center gap-1 text-[0.7rem] font-semibold ${work.code ? 'text-[#ff8b7e]' : 'text-[#9aa7c4]'}`}>
                    {work.code ? <>See the code <ArrowUpRight aria-hidden className="size-3" /></> : work.note}
                  </span>
                </>
              );
              return <li key={work.name}>{work.code ? <a href={work.code} {...external} className={styles.row}>{body}</a> : <div className={styles.row}>{body}</div>}</li>;
            })}
          </ul>
        </Section>

        <section id="contact" aria-labelledby="contact-title" className={`${WRAP} ${styles.section}`}>
          <Reveal>
            <div className={styles.finale}>
              <p className={styles.kicker}>Available for select projects</p>
              <h2 id="contact-title" className={styles.title}>Have something to build?</h2>
              <p className="mt-3 max-w-xl text-[0.975rem] leading-relaxed text-white">Tell me what the business needs. I will come back with how I would build it, how long it takes and what it costs.</p>
              <a href={wa(phone.digits)} {...external} className={`${styles.solid} mt-5`}>
                <MessageCircle aria-hidden className="size-4" /> Start on WhatsApp
              </a>
              <ul className="mt-5 grid gap-2.5 sm:grid-cols-3">
                {[
                  { label: 'Email', value: CONTACT.email, href: `mailto:${CONTACT.email}`, icon: Mail },
                  ...CONTACT.whatsapp.map((n) => ({ label: `WhatsApp · ${n.place}`, value: n.shown, href: wa(n.digits), icon: MessageCircle })),
                ].map(({ label, value, href, icon: Icon }) => (
                  <li key={label}>
                    <a href={href} {...(href.startsWith('mailto') ? {} : external)} className={`${styles.row} !flex items-center gap-3`}>
                      <Icon aria-hidden className="size-4 shrink-0 text-[#ff6a5a]" />
                      <span className="min-w-0">
                        <span className="block text-xs text-[#9aa7c4]">{label}</span>
                        <span className="block break-words text-sm font-semibold text-white">{value}</span>
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        </section>
      </main>

      <footer className={`${WRAP} mt-10 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3 text-xs text-[#9aa7c4]`}>
        <p>© {new Date().getFullYear()} Nino</p>
        <Link href="/" className="inline-flex min-h-9 items-center hover:text-white">Back to Go Away Tours</Link>
      </footer>
    </div>
  );
}
