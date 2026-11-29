'use client';

// The custom trip planner: five steps (where, when and who, style, about you, review), one per screen, in one
// small glass panel: a slim progress bar, small photo tiles and chips to choose from, and a Back / Continue bar
// that stays at the foot of the screen on phones. On a laptop a second glass panel beside it shows the trip as
// it fills in. Every field stays in the page between steps, so nothing is lost going back. Before the page is
// interactive, or with JavaScript off, all the steps are shown as one long form that posts normally.

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { ArrowLeft, Check, ChevronsRight } from 'lucide-react';
import type { AccommodationTier, Currency } from '@prisma/client';
import { SubmitButton, useFormAction, type FormState } from '@/components/ui/form';
import { Photo } from '@/components/media/Photo';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/cn';
import { formatDate, formatDateRange } from '@/lib/format';
import { Confirmation } from './Confirmation';
import { GuardFields } from './GuardFields';
import { CheckField, Counter, Field, FieldNote, Notice, PlainNote, Select, TextArea, chipClass, groupClass, quietLinkClass, submitClass } from './fields';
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

const legendClass = 'mb-2 block w-full text-[0.8125rem] font-medium leading-snug text-sand';
const MONEY = /^\d{1,9}([.,]\d{1,2})?$/;
// The way forward: large gold lettering with the nudging double arrow, impossible to miss.
const NEXT = 'ml-auto inline-flex min-h-12 flex-1 items-center justify-center gap-2.5 font-display text-[1.5rem] leading-none text-sun md:flex-none md:text-[1.7rem]';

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
        className={cn(enhanced ? styles.step : index > 0 && 'mt-7 border-t border-white/10 pt-6')}
      >
        <h2
          id={`planner-step-${key}`}
          ref={(node) => {
            headings.current[index] = node;
          }}
          tabIndex={-1}
          className="scroll-mt-28 font-display text-[1.375rem] leading-[1.12] text-paper outline-none sm:text-[1.625rem]"
        >
          {t(`steps.${key}.title`)}
        </h2>
        <p className="mt-1 max-w-[62ch] text-[0.875rem] leading-relaxed text-mist">{t(`steps.${key}.intro`)}</p>
        <div className="mt-4 space-y-5">{children}</div>
      </section>
    );
  }

  const optionRow = cn(styles.option, 'flex cursor-pointer items-start gap-3 rounded-[10px] border border-white/12 px-3.5 py-2.5');
  const radioDot = (
    <span aria-hidden className={cn(styles.dotRing, 'mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border border-white/35')}>
      <span className={cn(styles.dot, 'size-2 rounded-full bg-sun')} />
    </span>
  );

  return (
    <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_19rem] lg:gap-4 xl:grid-cols-[minmax(0,1fr)_21rem]">
      <div className="glass @container min-w-0 p-4 sm:p-6">
        {/* Drawn in the first HTML as well, so nothing jumps when the page becomes interactive. */}
        <noscript>
          <style>{'[data-planner-progress]{display:none}'}</style>
        </noscript>
        <nav ref={progressRef} data-planner-progress aria-label={t('progress.label')} className="mb-4 scroll-mt-24 sm:mb-5 md:scroll-mt-28">
          <p className="mb-2 flex items-baseline justify-between gap-4 text-[0.8125rem] sm:hidden">
            <span className="font-semibold text-paper">{t('progress.stepOf', { current: step + 1, total: STEPS.length })}</span>
            <span className="text-mist">{t(`steps.${STEPS[step]}.name`)}</span>
          </p>
          <ol className="grid grid-cols-5 gap-1.5">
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
                    className="group/step relative flex w-full flex-col gap-1.5 text-left after:absolute after:-inset-y-2 after:inset-x-0 disabled:cursor-default"
                  >
                    <span className="relative block h-1 w-full overflow-hidden rounded-full bg-mist/20">
                      <span className={cn(styles.routeFill, 'absolute inset-0 rounded-full bg-sun')} style={{ transform: `scaleX(${done || current ? 1 : 0})` }} />
                    </span>
                    <span
                      className={cn(
                        'hidden truncate text-xs leading-tight sm:block',
                        current ? 'font-semibold text-paper' : done ? 'text-sand' : 'text-mist/60',
                        !current && index <= reached && 'group-hover/step:text-sun',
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
                  <p className="text-[0.875rem] text-sand/90">{t('destinations.empty')}</p>
                ) : (
                  <ul className="grid grid-cols-2 gap-2 @md:grid-cols-3 @2xl:grid-cols-4 @5xl:grid-cols-8">
                    {destinations.map((place) => (
                      <li key={place.slug}>
                        <label
                          className={cn(
                            styles.tile,
                            'relative isolate block aspect-[2.2/1] cursor-pointer overflow-hidden rounded-[12px] bg-deep ring-1 ring-white/10 @md:aspect-[16/10] @md:rounded-[14px] @5xl:aspect-[4/3]',
                          )}
                        >
                          <input type="checkbox" name="destinations" value={place.slug} defaultChecked={initialDestinations.includes(place.slug)} className="sr-only" />
                          {place.imageUrl && (
                            <Photo src={place.imageUrl} alt="" fill quality={60} sizes="(min-width: 1024px) 13rem, (min-width: 640px) 24vw, 46vw" className={styles.tilePhoto} />
                          )}
                          <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-night/90 via-night/25 to-transparent" />
                          <span aria-hidden className={cn(styles.tileRing, 'absolute inset-0 rounded-[14px]')} />
                          <span aria-hidden className={cn(styles.tick, 'absolute right-1.5 top-1.5 grid size-5 place-items-center rounded-full bg-sun text-night')}>
                            <Check className="size-3" strokeWidth={3.5} />
                          </span>
                          <span className="absolute inset-x-2.5 bottom-2 font-display text-[0.9375rem] leading-[1.12] text-paper">{place.name}</span>
                        </label>
                      </li>
                    ))}
                  </ul>
                )}
              </fieldset>

              <div className="grid gap-5 @3xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] @3xl:gap-6">
                <fieldset className="min-w-0">
                  <legend className={legendClass}>{t('interests.legend')}</legend>
                  <ul className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:gap-1.5">
                    {INTEREST_TILES.map((tile) => (
                      <li key={tile.key}>
                        <label className={cn(styles.pick, chipClass, 'max-sm:!h-11 max-sm:w-full max-sm:justify-center max-sm:!whitespace-normal max-sm:text-center max-sm:!leading-tight')}>
                          <input type="checkbox" name="interests" value={tile.key} className="sr-only" />
                          {t(`interests.${tile.key}`)}
                        </label>
                      </li>
                    ))}
                  </ul>
                </fieldset>
                <Field
                  label={t('destinations.otherLabel')}
                  name="otherPlaces"
                  maxLength={200}
                  placeholder={t('destinations.otherPlaceholder')}
                  optional={f('fields.optional')}
                  error={errors.otherPlaces}
                />
              </div>
            </>,
          )}

          {shell(
            1,
            <div className="grid gap-5 @3xl:grid-cols-2 @3xl:gap-6">
              <fieldset className="min-w-0">
                <legend className={legendClass}>{t('when.datesLegend')}</legend>
                <div className="grid grid-cols-2 gap-3 [&>*]:min-w-0">
                  <Field label={f('fields.travelStart')} name="travelStart" type="date" min={minDate} max={maxDate} error={errors.travelStart} />
                  <Field label={f('fields.travelEnd')} name="travelEnd" type="date" min={minDate} max={maxDate} error={errors.travelEnd} />
                </div>
                <CheckField label={f('fields.datesFlexible')} name="datesFlexible" hint={f('fields.datesFlexibleHint')} className="mt-2" />
                <Field
                  label={t('when.windowLabel')}
                  name="travelWindow"
                  maxLength={120}
                  placeholder={t('when.windowPlaceholder')}
                  optional={f('fields.optional')}
                  error={errors.travelWindow}
                  className="mt-3"
                />
              </fieldset>

              <fieldset className="min-w-0">
                <legend className={legendClass}>{t('when.partyLegend')}</legend>
                <div className={cn(groupClass, 'divide-y divide-white/10')}>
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
            </div>,
          )}

          {shell(
            2,
            <>
              <fieldset>
                <legend className={legendClass}>{t('style.tierLegend')}</legend>
                <div className="grid gap-2 @xl:grid-cols-2 @5xl:grid-cols-3">
                  {TIERS.map((value) => (
                    <label key={value} className={optionRow}>
                      <input type="radio" name="accommodationTier" value={value} className="sr-only" />
                      {radioDot}
                      <span className="min-w-0">
                        <span className="block text-[0.875rem] font-semibold leading-snug text-paper">{m(`enums.accommodationTier.${value}`)}</span>
                        <span className="mt-0.5 block text-[0.8125rem] leading-snug text-mist">{t(`style.tiers.${value}`)}</span>
                      </span>
                    </label>
                  ))}
                  <label className={optionRow}>
                    <input type="radio" name="accommodationTier" value="" defaultChecked className="sr-only" />
                    {radioDot}
                    <span className="min-w-0">
                      <span className="block text-[0.875rem] font-semibold leading-snug text-paper">{t('style.tierOpen')}</span>
                      <span className="mt-0.5 block text-[0.8125rem] leading-snug text-mist">{t('style.tierOpenHint')}</span>
                    </span>
                  </label>
                </div>
                <FieldNote id="f-accommodationTier" error={errors.accommodationTier} />
              </fieldset>

              <div className="grid gap-5 @3xl:grid-cols-2 @3xl:gap-6">
                <fieldset className="min-w-0">
                  <legend className={cn(legendClass, '!mb-0.5')}>{t('style.budgetLegend')}</legend>
                  <p className="mb-2.5 text-[0.8125rem] leading-snug text-mist/80">{t('style.budgetHint')}</p>
                  <div className="grid grid-cols-[1fr_1fr_5.75rem] gap-2.5 @lg:grid-cols-[1fr_1fr_7rem] @lg:gap-3">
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
              </div>
            </>,
          )}

          {shell(
            3,
            <div className="grid gap-4 @lg:grid-cols-2">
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
              <TextArea
                label={t('you.comments')}
                name="comments"
                rows={3}
                maxLength={3000}
                hint={t('you.commentsHint')}
                optional={f('fields.optional')}
                error={errors.comments}
                className="@lg:col-span-2"
              />
            </div>,
          )}

          {enhanced &&
            shell(
              4,
              <>
                <dl className={cn(groupClass, 'divide-y divide-white/10')}>
                  {reviewRows.map((row) => (
                    <div key={row.key} className="flex items-center gap-3 py-1 pl-3.5 pr-2">
                      <div className="min-w-0 flex-1 py-1.5 @lg:grid @lg:grid-cols-[7.5rem_1fr] @lg:items-baseline @lg:gap-x-4">
                        <dt className="text-xs leading-snug text-mist">{row.label}</dt>
                        <dd className="mt-0.5 min-w-0 break-words text-[0.875rem] font-medium leading-snug text-paper @lg:mt-0">
                          {row.value || <span className="font-normal text-mist/60">{t('review.empty')}</span>}
                        </dd>
                      </div>
                      <dd className="shrink-0">
                        <button type="button" onClick={() => go(row.step)} className={cn(quietLinkClass, 'px-1.5')}>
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
            /* Back and Continue: a small bar that stays at the foot of the screen on phones, a plain row above that. */
            <div
              data-action-bar
              data-form-bar
              className="sticky bottom-[max(0.5rem,env(safe-area-inset-bottom))] z-20 -mx-2 mt-5 rounded-[12px] border border-white/12 bg-night/95 p-2 shadow-[0_12px_28px_-14px_rgb(0_0_0/0.9)] md:static md:mx-0 md:mt-6 md:rounded-none md:border-x-0 md:border-b-0 md:border-white/10 md:bg-transparent md:p-0 md:pt-4 md:shadow-none"
            >
              <Notice state={shownState} className="mb-2 md:mb-3" />
              <div className="flex items-center gap-2">
                {step > 0 && (
                  <button type="button" onClick={() => go(step - 1)} className="inline-flex min-h-12 shrink-0 items-center gap-1.5 px-2 text-[0.9375rem] font-semibold text-paper transition-colors hover:text-sun">
                    <ArrowLeft aria-hidden className="size-4" />
                    {t('nav.back')}
                  </button>
                )}
                {step < LAST ? (
                  <button type="button" onClick={next} className={NEXT}>
                    {t('nav.next')}
                    <ChevronsRight aria-hidden className="nudge-go size-7 shrink-0" strokeWidth={2.2} />
                  </button>
                ) : (
                  <SubmitButton variant="link" pending={form.pending} className={cn(submitClass, NEXT, '!no-underline')}>
                    {form.pending ? f('sending') : t('nav.send')}
                    {!form.pending && <ChevronsRight aria-hidden className="nudge-go size-7 shrink-0" strokeWidth={2.2} />}
                  </SubmitButton>
                )}
              </div>
            </div>
          ) : (
            <div className="mt-7 border-t border-white/10 pt-5">
              <PlainNote className="mb-4">{t('review.note')}</PlainNote>
              <Notice state={shownState} className="mb-3" />
              <SubmitButton variant="link" className={cn(submitClass, 'w-full md:w-auto')}>{t('nav.send')}</SubmitButton>
            </div>
          )}
        </form>
      </div>

      {/* The trip so far, beside the form on a laptop. Smaller screens see the same lines on the review step. */}
      <aside aria-labelledby="planner-summary-heading" className="hidden lg:sticky lg:top-24 lg:block">
        <div className="glass overflow-hidden">
          <div className="relative h-28 overflow-hidden bg-deep">
            {headPlace?.imageUrl ? (
              <Photo key={headPlace.slug} src={headPlace.imageUrl} alt="" fill quality={60} sizes="21rem" className={styles.summaryLine} />
            ) : (
              <Photo name="giraffes-balloon" alt="" fill quality={60} sizes="21rem" />
            )}
            <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-night/90 via-night/25 to-transparent" />
            <h2 id="planner-summary-heading" className="absolute inset-x-4 bottom-3 font-display text-[1.25rem] leading-tight text-paper">
              {t('summary.title')}
            </h2>
          </div>
          <div className="px-4 pb-4 pt-3">
            {nothingChosen && <p className="pb-2 text-[0.8125rem] leading-relaxed text-mist">{t('summary.empty')}</p>}
            <dl aria-live="polite" className="divide-y divide-white/10">
              {rows
                .filter((row) => row.value)
                .map((row) => (
                  <div key={row.key} className={cn(styles.summaryLine, 'grid grid-cols-[4.5rem_1fr] gap-x-3 py-2')}>
                    <dt className="text-xs leading-[1.5] text-mist">{row.label}</dt>
                    <dd className="min-w-0 break-words text-[0.8125rem] font-medium leading-snug text-paper">{row.value}</dd>
                  </div>
                ))}
            </dl>
            <p className="mt-1 border-t border-white/10 pt-3 text-[0.8125rem] leading-relaxed text-mist">
              {t('help.title')}{' '}
              <Link href="/contact" className="font-semibold text-paper underline decoration-paper/35 underline-offset-4 hover:decoration-sun">
                {t('help.link')}
              </Link>
            </p>
          </div>
        </div>
      </aside>
    </div>
  );
}
