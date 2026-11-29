'use client';

// The custom trip planner: five steps (where, when and who, style, about you, review), one per screen, with a
// segmented progress bar, photo tiles and chips to choose from, a Back / Continue bar that stays at the foot of
// the screen on phones, and a trip card beside the form (from tablets up) that fills in as you go. Every field
// stays in the page between steps, so nothing is lost going back. Before the page is interactive, or with
// JavaScript off, all the steps are shown as one long form that posts normally.

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import type { AccommodationTier, Currency } from '@prisma/client';
import { SubmitButton, useFormAction, type FormState } from '@/components/ui/form';
import { Photo } from '@/components/media/Photo';
import { Scrim } from '@/components/media/Scrim';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/cn';
import { formatDate, formatDateRange } from '@/lib/format';
import { Confirmation } from './Confirmation';
import { GuardFields } from './GuardFields';
import { CheckField, Counter, Field, FieldNote, Notice, PlainNote, Select, TextArea, groupClass, paperSubmitClass } from './fields';
import { INTEREST_TILES } from './interests';
import { useEnhanced } from './useEnhanced';
import styles from './enquiries.module.css';

export type PlannerDestination = { slug: string; name: string; imageUrl: string | null };

type Props = {
  locale: string;
  token: string;
  send: (prev: FormState, formData: FormData) => Promise<FormState>;
  sendPlain: (formData: FormData) => Promise<void>;
  failure?: string;
  destinations: PlannerDestination[];
  /** Slugs that start ticked (the visitor came from that place's page). */
  initialDestinations?: string[];
  currencies: readonly Currency[];
  defaultCurrency: Currency;
  /** Earliest and latest travel dates offered by the date pickers, as yyyy-mm-dd. */
  minDate: string;
  maxDate: string;
};

const STEPS = ['where', 'when', 'style', 'you', 'review'] as const;
const LAST = STEPS.length - 1;
const TIERS = ['BUDGET', 'STANDARD', 'MID_RANGE', 'LUXURY'] as const satisfies readonly AccommodationTier[];

/** Which step holds each field, so an error sent back by the server opens the right one. */
const FIELD_STEP: Record<string, number> = {
  destinations: 0,
  otherPlaces: 0,
  interests: 0,
  travelStart: 1,
  travelEnd: 1,
  travelWindow: 1,
  adults: 1,
  children: 1,
  accommodationTier: 2,
  budgetMin: 2,
  budgetMax: 2,
  budgetCurrency: 2,
  specialRequirements: 2,
  fullName: 3,
  email: 3,
  phone: 3,
  country: 3,
  comments: 3,
};

type Snapshot = {
  destinations: string[];
  otherPlaces: string;
  interests: string[];
  travelStart: string;
  travelEnd: string;
  flexible: boolean;
  travelWindow: string;
  adults: string;
  children: string;
  tier: string;
  budgetMin: string;
  budgetMax: string;
  budgetCurrency: string;
  requirements: string;
  fullName: string;
  email: string;
};

const EMPTY: Snapshot = {
  destinations: [],
  otherPlaces: '',
  interests: [],
  travelStart: '',
  travelEnd: '',
  flexible: false,
  travelWindow: '',
  adults: '2',
  children: '0',
  tier: '',
  budgetMin: '',
  budgetMax: '',
  budgetCurrency: '',
  requirements: '',
  fullName: '',
  email: '',
};

function readSnapshot(form: HTMLFormElement): Snapshot {
  const data = new FormData(form);
  const one = (name: string) => {
    const value = data.get(name);
    return typeof value === 'string' ? value.trim() : '';
  };
  const many = (name: string) => data.getAll(name).filter((value): value is string => typeof value === 'string');
  return {
    destinations: many('destinations'),
    otherPlaces: one('otherPlaces'),
    interests: many('interests'),
    travelStart: one('travelStart'),
    travelEnd: one('travelEnd'),
    flexible: data.has('datesFlexible'),
    travelWindow: one('travelWindow'),
    adults: one('adults'),
    children: one('children'),
    tier: one('accommodationTier'),
    budgetMin: one('budgetMin'),
    budgetMax: one('budgetMax'),
    budgetCurrency: one('budgetCurrency'),
    requirements: one('specialRequirements'),
    fullName: one('fullName'),
    email: one('email'),
  };
}

const legendClass = 'mb-3 block w-full text-[0.9375rem] font-semibold leading-snug text-ink';
const radioDot = 'grid size-5 shrink-0 place-items-center rounded-full border-[1.5px] border-ink/30 bg-paper';
const MONEY = /^\d{1,9}([.,]\d{1,2})?$/;

export function TripPlanner({ locale, token, send, sendPlain, failure, destinations, initialDestinations = [], currencies, defaultCurrency, minDate, maxDate }: Props) {
  const t = useTranslations('planner');
  const f = useTranslations('forms');
  const m = useTranslations('meta');
  const enhanced = useEnhanced();
  const form = useFormAction(send);

  const formRef = useRef<HTMLFormElement>(null);
  const progressRef = useRef<HTMLElement>(null);
  const headings = useRef<Array<HTMLHeadingElement | null>>([]);
  const shownStep = useRef(0);

  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState<'forward' | 'back'>('forward');
  const [reached, setReached] = useState(0);
  const [snap, setSnap] = useState<Snapshot>(() => ({ ...EMPTY, destinations: initialDestinations }));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [handled, setHandled] = useState<FormState>(form.state);

  // A new answer from the server: show its field errors and open the first step that has one.
  if (form.state !== handled) {
    setHandled(form.state);
    const serverErrors = form.state.errors ?? {};
    setErrors(serverErrors);
    const steps = Object.keys(serverErrors)
      .map((name) => FIELD_STEP[name])
      .filter((index): index is number => index !== undefined);
    if (steps.length > 0) {
      setDirection('back');
      setStep(Math.min(...steps));
    }
  }

  // Moving between steps: bring the progress bar and the new step's heading to the top, and give the heading
  // the keyboard focus.
  useEffect(() => {
    if (shownStep.current === step) return;
    shownStep.current = step;
    (progressRef.current ?? headings.current[step])?.scrollIntoView({ block: 'start', behavior: 'smooth' });
    headings.current[step]?.focus({ preventScroll: true });
  }, [step]);

  if (form.state.ok && form.state.values?.reference) {
    return <Confirmation kind="planner" reference={form.state.values.reference} focus className="mx-auto max-w-3xl" />;
  }

  function go(to: number) {
    if (formRef.current) setSnap(readSnapshot(formRef.current));
    setDirection(to > step ? 'forward' : 'back');
    setStep(to);
    setReached((current) => Math.max(current, to));
  }

  /** The same checks the server makes, for the fields of one step, so a mistake is caught where it was made. */
  function check(index: number, now: Snapshot): Record<string, string> {
    const problems: Record<string, string> = {};
    if (index === 1) {
      if (now.travelStart && now.travelStart < minDate) problems.travelStart = f('errors.datePast');
      else if (now.travelStart > maxDate) problems.travelStart = f('errors.dateFar');
      else if (!now.travelStart && now.travelEnd) problems.travelStart = f('errors.required');
      else if (!now.travelStart && !now.flexible) problems.travelStart = f('errors.datesOrFlexible');
      if (now.travelEnd > maxDate) problems.travelEnd = f('errors.dateFar');
      else if (now.travelStart && now.travelEnd && now.travelEnd < now.travelStart) problems.travelEnd = f('errors.dateOrder');
      const adults = Number(now.adults);
      const children = Number(now.children || '0');
      if (!/^\d{1,3}$/.test(now.adults) || adults < 1 || adults > 50) problems.adults = f('errors.adults');
      if (!/^\d{0,3}$/.test(now.children) || children > 30) problems.children = f('errors.children');
    }
    if (index === 2) {
      if (now.budgetMin && !MONEY.test(now.budgetMin)) problems.budgetMin = f('errors.budget');
      if (now.budgetMax && !MONEY.test(now.budgetMax)) problems.budgetMax = f('errors.budget');
      if (!problems.budgetMin && !problems.budgetMax && now.budgetMin && now.budgetMax) {
        if (Number(now.budgetMin.replace(',', '.')) > Number(now.budgetMax.replace(',', '.'))) problems.budgetMax = f('errors.budgetOrder');
      }
    }
    if (index === 3) {
      if (!now.fullName) problems.fullName = f('errors.required');
      if (!now.email) problems.email = f('errors.required');
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(now.email)) problems.email = f('errors.email');
    }
    return problems;
  }

  function next() {
    const formElement = formRef.current;
    if (!formElement) return;
    const now = readSnapshot(formElement);
    const problems = check(step, now);
    const first = Object.keys(problems)[0];
    if (first) {
      setSnap(now);
      setErrors(problems);
      formElement.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    setErrors({});
    go(step + 1);
  }

  function onChange(event: ChangeEvent<HTMLFormElement>) {
    setSnap(readSnapshot(event.currentTarget));
    const name = (event.target as unknown as { name?: string }).name;
    if (name && errors[name]) {
      setErrors((current) => {
        const rest = { ...current };
        delete rest[name];
        return rest;
      });
    }
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    // Enter in a text field moves on a step; only the review step sends.
    if (step < LAST) {
      event.preventDefault();
      next();
      return;
    }
    form.onSubmit(event);
  }

  // ── What the summary and the review show ──
  const nameBySlug = new Map(destinations.map((place) => [place.slug, place]));
  const chosenPlaces = snap.destinations.map((slug) => nameBySlug.get(slug)).filter((place): place is PlannerDestination => Boolean(place));
  const whereText = [...chosenPlaces.map((place) => place.name), snap.otherPlaces].filter(Boolean).join(', ');
  const interestText = INTEREST_TILES.filter((tile) => snap.interests.includes(tile.key))
    .map((tile) => t(`interests.${tile.key}`))
    .join(', ');

  const dateText = snap.travelStart
    ? snap.travelEnd
      ? formatDateRange(snap.travelStart, snap.travelEnd, locale)
      : t('summary.from', { date: formatDate(snap.travelStart, locale) })
    : '';
  const whenText = [dateText || (snap.flexible ? t('summary.flexibleOnly') : ''), dateText && snap.flexible ? t('summary.flexible') : '', snap.travelWindow]
    .filter(Boolean)
    .join(' · ');

  const adults = Number.parseInt(snap.adults, 10);
  const children = Number.parseInt(snap.children, 10);
  const whoText = [
    Number.isFinite(adults) && adults > 0 ? t('summary.adults', { count: adults }) : '',
    Number.isFinite(children) && children > 0 ? t('summary.children', { count: children }) : '',
  ]
    .filter(Boolean)
    .join(', ');

  const tier = TIERS.find((value) => value === snap.tier);
  const stayText = tier ? m(`enums.accommodationTier.${tier}`) : '';
  const currency = snap.budgetCurrency || defaultCurrency;
  const budgetText =
    snap.budgetMin && snap.budgetMax
      ? t('summary.budgetRange', { min: snap.budgetMin, max: snap.budgetMax, currency })
      : snap.budgetMin
        ? t('summary.budgetMin', { min: snap.budgetMin, currency })
        : snap.budgetMax
          ? t('summary.budgetMax', { max: snap.budgetMax, currency })
          : '';

  const rows = [
    { key: 'where', step: 0, label: t('summary.where'), value: whereText },
    { key: 'interests', step: 0, label: t('summary.interests'), value: interestText },
    { key: 'when', step: 1, label: t('summary.when'), value: whenText },
    { key: 'who', step: 1, label: t('summary.who'), value: whoText },
    { key: 'stay', step: 2, label: t('summary.stay'), value: stayText },
    { key: 'budget', step: 2, label: t('summary.budget'), value: budgetText },
  ];
  const reviewRows = [
    ...rows,
    { key: 'needs', step: 2, label: t('review.needs'), value: snap.requirements },
    { key: 'contact', step: 3, label: t('review.contact'), value: [snap.fullName, snap.email].filter(Boolean).join(' · ') },
  ];
  const nothingChosen = !whereText && !interestText && !whenText;
  const headPlace = chosenPlaces.find((place) => place.imageUrl);

  const shownState: FormState = form.state.message ? form.state : failure ? { ok: false, message: failure } : {};

  function shell(index: number, children: ReactNode) {
    const key = STEPS[index];
    const active = step === index;
    return (
      <section
        key={key}
        hidden={enhanced && !active}
        data-dir={direction}
        aria-labelledby={`planner-step-${key}`}
        className={cn(enhanced ? styles.step : index > 0 && 'mt-10 border-t border-ink/12 pt-10')}
      >
        <h2
          id={`planner-step-${key}`}
          ref={(node) => {
            headings.current[index] = node;
          }}
          tabIndex={-1}
          className="scroll-mt-28 text-[clamp(1.625rem,3.4vw,2.4rem)] leading-[1.08] text-ink outline-none"
        >
          {t(`steps.${key}.title`)}
        </h2>
        <p className="mt-2 max-w-[54ch] text-base leading-relaxed text-ink/70 md:mt-3 md:text-[1.0625rem]">{t(`steps.${key}.intro`)}</p>
        <div className="mt-6 space-y-7 md:mt-8 md:space-y-9">{children}</div>
      </section>
    );
  }

  const optionCard = cn(styles.option, 'flex cursor-pointer items-start gap-3.5 rounded-[18px] border border-ink/12 bg-sand/35 p-4');

  return (
    <div className="grid gap-x-10 gap-y-10 md:grid-cols-12 xl:gap-x-14">
      <div className="@container min-w-0 md:col-span-7 lg:col-span-8">
        {/* Drawn in the first HTML as well, so nothing jumps when the page becomes interactive. */}
        <noscript>
          <style>{'[data-planner-progress]{display:none}'}</style>
        </noscript>
        <nav ref={progressRef} data-planner-progress aria-label={t('progress.label')} className="mb-6 scroll-mt-20 md:mb-9 md:scroll-mt-24">
          <p className="flex items-baseline justify-between gap-4 text-sm sm:hidden">
            <span className="font-semibold text-ink">{t('progress.stepOf', { current: step + 1, total: STEPS.length })}</span>
            <span className="text-ink/60">{t(`steps.${STEPS[step]}.name`)}</span>
          </p>
          <ol className="mt-1 grid grid-cols-5 gap-1.5 sm:mt-0 sm:gap-2">
            {STEPS.map((key, index) => {
              const done = index < step;
              const current = index === step;
              return (
                <li key={key}>
                  <button
                    type="button"
                    disabled={!enhanced || index > reached}
                    onClick={() => go(index)}
                    aria-current={current ? 'step' : undefined}
                    className="group/step flex min-h-9 w-full flex-col justify-center gap-2.5 text-left disabled:cursor-default sm:min-h-11 sm:justify-start"
                  >
                    <span className="relative block h-1.5 w-full overflow-hidden rounded-full bg-ink/10">
                      <span className={cn(styles.routeFill, 'absolute inset-0 rounded-full bg-teal')} style={{ transform: `scaleX(${done || current ? 1 : 0})` }} />
                    </span>
                    <span
                      className={cn(
                        'hidden text-[0.8125rem] leading-tight sm:block lg:text-sm',
                        current ? 'font-semibold text-ink' : done ? 'text-teal group-hover/step:text-forest' : 'text-ink/50',
                        !current && index <= reached && 'group-hover/step:text-ink',
                      )}
                    >
                      {t(`steps.${key}.name`)}
                    </span>
                    <span className="sr-only sm:hidden">{t(`steps.${key}.name`)}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>

        <form ref={formRef} action={sendPlain} onSubmit={onSubmit} onChange={onChange} noValidate className="relative">
          <GuardFields locale={locale} token={token} trapLabel={f('trap')} />

          {shell(
            0,
            <>
              <fieldset className="min-w-0">
                <legend className={legendClass}>{t('destinations.legend')}</legend>
                {destinations.length === 0 ? (
                  <p className="text-ink/70">{t('destinations.empty')}</p>
                ) : (
                  <ul className="grid grid-cols-2 gap-2.5 @lg:grid-cols-3 @lg:gap-3 @3xl:grid-cols-4">
                    {destinations.map((place) => (
                      <li key={place.slug}>
                        <label className={cn(styles.tile, 'relative block aspect-[5/4] cursor-pointer overflow-hidden rounded-[18px] bg-deep @lg:aspect-[4/5]')}>
                          <input type="checkbox" name="destinations" value={place.slug} defaultChecked={initialDestinations.includes(place.slug)} className="sr-only" />
                          {place.imageUrl ? (
                            <Photo
                              src={place.imageUrl}
                              alt=""
                              fill
                              quality={60}
                              sizes="(min-width: 1280px) 15vw, (min-width: 768px) 24vw, 46vw"
                              className={styles.tilePhoto}
                            />
                          ) : (
                            <span aria-hidden className="contour-lines-light absolute inset-0" />
                          )}
                          <Scrim kind="foot-soft" className="h-[70%]" />
                          <span aria-hidden className={cn(styles.tileRing, 'absolute inset-0 rounded-[18px]')} />
                          <span aria-hidden className={cn(styles.tick, 'absolute right-2 top-2 grid size-6 place-items-center rounded-full bg-sun text-night')}>
                            <Check className="size-3.5" strokeWidth={3} />
                          </span>
                          <span className="absolute inset-x-3 bottom-2.5 font-display text-[1.0625rem] leading-[1.12] text-paper @lg:bottom-3 @lg:text-[1.125rem]">{place.name}</span>
                        </label>
                      </li>
                    ))}
                  </ul>
                )}
              </fieldset>

              <Field
                label={t('destinations.otherLabel')}
                name="otherPlaces"
                maxLength={200}
                placeholder={t('destinations.otherPlaceholder')}
                optional={f('fields.optional')}
                error={errors.otherPlaces}
              />

              <fieldset>
                <legend className={legendClass}>{t('interests.legend')}</legend>
                <ul className="flex flex-wrap gap-2">
                  {INTEREST_TILES.map((tile) => (
                    <li key={tile.key}>
                      <label className={cn(styles.pick, 'relative flex min-h-10 cursor-pointer items-center gap-2 rounded-full border border-ink/13 bg-paper py-1 pl-1 pr-3.5 text-[0.9375rem] font-medium leading-none text-ink')}>
                        <input type="checkbox" name="interests" value={tile.key} className="sr-only" />
                        <span className="relative size-8 shrink-0 overflow-hidden rounded-full">
                          <Photo name={tile.photo} alt="" fill quality={45} sizes="32px" />
                          <span aria-hidden className={cn(styles.pickTick, 'absolute inset-0 grid place-items-center bg-paper text-teal')}>
                            <Check className="size-4" strokeWidth={3} />
                          </span>
                        </span>
                        {t(`interests.${tile.key}`)}
                      </label>
                    </li>
                  ))}
                </ul>
              </fieldset>
            </>,
          )}

          {shell(
            1,
            <>
              <fieldset>
                <legend className={legendClass}>{t('when.datesLegend')}</legend>
                <div className="grid grid-cols-2 gap-3 @lg:gap-5">
                  <Field label={f('fields.travelStart')} name="travelStart" type="date" min={minDate} max={maxDate} error={errors.travelStart} />
                  <Field label={f('fields.travelEnd')} name="travelEnd" type="date" min={minDate} max={maxDate} error={errors.travelEnd} />
                </div>
                <CheckField label={f('fields.datesFlexible')} name="datesFlexible" hint={f('fields.datesFlexibleHint')} className="mt-3" />
                <Field
                  label={t('when.windowLabel')}
                  name="travelWindow"
                  maxLength={120}
                  placeholder={t('when.windowPlaceholder')}
                  optional={f('fields.optional')}
                  error={errors.travelWindow}
                  className="mt-5"
                />
              </fieldset>

              <fieldset>
                <legend className={legendClass}>{t('when.partyLegend')}</legend>
                <div className={cn(groupClass, 'divide-y divide-ink/8 @lg:max-w-md')}>
                  <Counter label={f('fields.adults')} name="adults" min={1} max={50} defaultValue={2} fewerLabel={f('fields.fewer')} moreLabel={f('fields.more')} error={errors.adults} />
                  <Counter
                    label={f('fields.children')}
                    name="children"
                    min={0}
                    max={30}
                    defaultValue={0}
                    fewerLabel={f('fields.fewer')}
                    moreLabel={f('fields.more')}
                    hint={f('fields.childrenHint')}
                    error={errors.children}
                  />
                </div>
              </fieldset>
            </>,
          )}

          {shell(
            2,
            <>
              <fieldset>
                <legend className={legendClass}>{t('style.tierLegend')}</legend>
                <div className="grid gap-2.5 @xl:grid-cols-2 @xl:gap-3">
                  {TIERS.map((value) => (
                    <label key={value} className={optionCard}>
                      <input type="radio" name="accommodationTier" value={value} className="sr-only" />
                      <span aria-hidden className={cn(radioDot, 'mt-0.5')}>
                        <span className={cn(styles.dot, 'size-2.5 rounded-full bg-teal')} />
                      </span>
                      <span>
                        <span className="block font-semibold leading-snug text-ink">{m(`enums.accommodationTier.${value}`)}</span>
                        <span className="mt-1 block text-[0.9375rem] leading-snug text-ink/65">{t(`style.tiers.${value}`)}</span>
                      </span>
                    </label>
                  ))}
                  <label className={cn(optionCard, '@xl:col-span-2')}>
                    <input type="radio" name="accommodationTier" value="" defaultChecked className="sr-only" />
                    <span aria-hidden className={cn(radioDot, 'mt-0.5')}>
                      <span className={cn(styles.dot, 'size-2.5 rounded-full bg-teal')} />
                    </span>
                    <span>
                      <span className="block font-semibold leading-snug text-ink">{t('style.tierOpen')}</span>
                      <span className="mt-1 block text-[0.9375rem] leading-snug text-ink/65">{t('style.tierOpenHint')}</span>
                    </span>
                  </label>
                </div>
                <FieldNote id="f-accommodationTier" error={errors.accommodationTier} />
              </fieldset>

              <fieldset>
                <legend className={cn(legendClass, '!mb-1')}>{t('style.budgetLegend')}</legend>
                <p className="mb-4 text-sm leading-snug text-ink/60">{t('style.budgetHint')}</p>
                <div className="grid grid-cols-[1fr_1fr_6.5rem] gap-3 @lg:grid-cols-[1fr_1fr_9rem] @lg:gap-4">
                  <Field label={t('style.budgetMin')} name="budgetMin" inputMode="decimal" maxLength={12} autoComplete="off" error={errors.budgetMin} />
                  <Field label={t('style.budgetMax')} name="budgetMax" inputMode="decimal" maxLength={12} autoComplete="off" error={errors.budgetMax} />
                  <Select label={t('style.budgetCurrency')} name="budgetCurrency" defaultValue={defaultCurrency} error={errors.budgetCurrency}>
                    {currencies.map((code) => (
                      <option key={code} value={code}>
                        {code}
                      </option>
                    ))}
                  </Select>
                </div>
              </fieldset>

              <TextArea
                label={t('style.requirements')}
                name="specialRequirements"
                rows={3}
                maxLength={2000}
                hint={t('style.requirementsHint')}
                optional={f('fields.optional')}
                error={errors.specialRequirements}
              />
            </>,
          )}

          {shell(
            3,
            <>
              <div className="grid gap-5 @xl:grid-cols-2">
                <Field label={f('fields.fullName')} name="fullName" autoComplete="name" required maxLength={120} error={errors.fullName} />
                <Field label={f('fields.email')} name="email" type="email" inputMode="email" autoComplete="email" required maxLength={200} error={errors.email} />
                <Field
                  label={f('fields.phone')}
                  name="phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  maxLength={32}
                  optional={f('fields.optional')}
                  hint={f('fields.phoneHint')}
                  error={errors.phone}
                />
                <Field label={f('fields.country')} name="country" autoComplete="country-name" maxLength={80} optional={f('fields.optional')} error={errors.country} />
              </div>
              <TextArea
                label={t('you.comments')}
                name="comments"
                rows={3}
                maxLength={3000}
                hint={t('you.commentsHint')}
                optional={f('fields.optional')}
                error={errors.comments}
              />
            </>,
          )}

          {enhanced &&
            shell(
              4,
              <>
                <dl className={cn(groupClass, 'divide-y divide-ink/8')}>
                  {reviewRows.map((row) => (
                    <div key={row.key} className="flex items-start gap-3 py-2.5 pl-4 pr-2 @lg:py-3 @lg:pl-5">
                      <div className="min-w-0 flex-1 py-1 @lg:grid @lg:grid-cols-[8rem_1fr] @lg:items-baseline @lg:gap-x-4">
                        <dt className="text-[0.8125rem] leading-snug text-ink/60 @lg:text-sm">{row.label}</dt>
                        <dd className="mt-0.5 min-w-0 break-words font-medium leading-snug text-ink @lg:mt-0">
                          {row.value || <span className="font-normal text-ink/45">{t('review.empty')}</span>}
                        </dd>
                      </div>
                      <dd className="shrink-0">
                        <button
                          type="button"
                          onClick={() => go(row.step)}
                          className="inline-flex min-h-10 items-center rounded-full px-3 text-sm font-semibold text-teal transition-colors hover:bg-teal/10"
                        >
                          {t('review.edit')}
                          <span className="sr-only">: {row.label}</span>
                        </button>
                      </dd>
                    </div>
                  ))}
                </dl>
                <PlainNote>{t('review.note')}</PlainNote>
              </>,
            )}

          {enhanced ? (
            <div
              data-action-bar
              className="sticky bottom-0 z-20 -mx-4 mt-8 border-t border-ink/10 bg-paper/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-md md:static md:mx-0 md:mt-10 md:bg-transparent md:px-0 md:pb-0 md:pt-6 md:backdrop-blur-none"
            >
              <Notice state={shownState} className="mb-3" />
              <div className="flex items-center gap-2.5">
                {step > 0 && (
                  <button
                    type="button"
                    onClick={() => go(step - 1)}
                    className="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-full border border-ink/15 px-4 text-[0.95rem] font-semibold text-ink transition-colors hover:border-ink/40 hover:bg-ink/5 md:px-5"
                  >
                    <ArrowLeft aria-hidden className="size-4" />
                    {t('nav.back')}
                  </button>
                )}
                {step < LAST ? (
                  <button
                    type="button"
                    onClick={next}
                    className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full bg-teal px-7 text-[0.95rem] font-semibold text-paper transition-colors hover:bg-forest active:bg-deep md:ml-auto md:flex-none"
                  >
                    {t('nav.next')}
                    <ArrowRight aria-hidden className="size-4" />
                  </button>
                ) : (
                  <SubmitButton pending={form.pending} className={cn(paperSubmitClass, 'flex-1 md:ml-auto md:flex-none')}>
                    {form.pending ? f('sending') : t('nav.send')}
                    {!form.pending && <ArrowRight aria-hidden className="size-4" />}
                  </SubmitButton>
                )}
              </div>
            </div>
          ) : (
            <div className="mt-10 border-t border-ink/12 pt-8">
              <PlainNote className="mb-5">{t('review.note')}</PlainNote>
              <Notice state={shownState} className="mb-4" />
              <SubmitButton className={cn(paperSubmitClass, 'w-full md:w-auto')}>{t('nav.send')}</SubmitButton>
            </div>
          )}
        </form>
      </div>

      {/* The trip so far, kept like a ticket beside the form. Phones see the same lines on the review step. */}
      <aside aria-labelledby="planner-summary-heading" className="hidden md:col-span-5 md:block lg:col-span-4">
        <div className="sticky top-24 overflow-hidden rounded-card border border-ink/8 bg-paper shadow-card">
          <div className="relative aspect-[16/10] overflow-hidden bg-deep">
            {headPlace?.imageUrl ? (
              <Photo key={headPlace.slug} src={headPlace.imageUrl} alt="" fill quality={60} sizes="(min-width: 1024px) 30vw, 40vw" className={styles.summaryLine} />
            ) : (
              <Photo name="giraffes-balloon" alt="" fill quality={60} sizes="(min-width: 1024px) 30vw, 40vw" />
            )}
            <Scrim kind="foot" className="h-[72%]" />
            <div className="absolute inset-x-5 bottom-4">
              <p aria-hidden className="-rotate-2 font-script text-[1.5rem] leading-none text-sun">
                {t('summary.note')}
              </p>
              <h2 id="planner-summary-heading" className="mt-1 text-[1.5rem] leading-tight text-paper">
                {t('summary.title')}
              </h2>
            </div>
          </div>
          <div className="px-5 pb-5 pt-4">
            {nothingChosen && <p className="pb-1 text-[0.9375rem] leading-relaxed text-ink/65">{t('summary.empty')}</p>}
            <dl aria-live="polite">
              {rows
                .filter((row) => row.value)
                .map((row) => (
                  <div key={row.key} className={cn(styles.summaryLine, 'grid grid-cols-[4.75rem_1fr] gap-x-3 border-t border-ink/10 py-2.5 first:border-t-0')}>
                    <dt className="text-sm text-ink/55">{row.label}</dt>
                    <dd className="min-w-0 break-words text-[0.9375rem] font-medium leading-snug text-ink">{row.value}</dd>
                  </div>
                ))}
            </dl>
            <p className="mt-3 border-t border-dashed border-ink/20 pt-4 text-sm leading-relaxed text-ink/65">
              {t('help.title')}{' '}
              <Link href="/contact" className="font-semibold text-teal underline decoration-teal/35 underline-offset-4 hover:decoration-teal">
                {t('help.link')}
              </Link>
            </p>
          </div>
        </div>
      </aside>
    </div>
  );
}
