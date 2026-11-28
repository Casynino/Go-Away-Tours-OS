'use client';

// The custom trip planner: five steps (where, when and who, style, about you, review) with a progress line,
// photo tiles to choose from and a summary that fills in as you go. Every field stays in the page between
// steps, so nothing is lost going back. Before the page is interactive, or with JavaScript off, all the steps
// are shown as one long form that posts normally.

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { ArrowLeft, ArrowRight, Check, Pencil } from 'lucide-react';
import type { AccommodationTier, Currency } from '@prisma/client';
import { buttonClass } from '@/components/ui/Button';
import { SubmitButton, useFormAction, type FormState } from '@/components/ui/form';
import { Photo } from '@/components/media/Photo';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/cn';
import { formatDate, formatDateRange } from '@/lib/format';
import { Confirmation } from './Confirmation';
import { GuardFields } from './GuardFields';
import { CheckField, Counter, Field, Notice, Select, TextArea, paperSubmitClass } from './fields';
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

const legendClass = 'mb-3 block w-full text-[0.9375rem] font-semibold text-ink';
const MONEY = /^\d{1,9}([.,]\d{1,2})?$/;

export function TripPlanner({ locale, token, send, sendPlain, failure, destinations, initialDestinations = [], currencies, defaultCurrency, minDate, maxDate }: Props) {
  const t = useTranslations('planner');
  const f = useTranslations('forms');
  const m = useTranslations('meta');
  const enhanced = useEnhanced();
  const form = useFormAction(send);

  const formRef = useRef<HTMLFormElement>(null);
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

  // Moving between steps: bring the new step's heading into view and give it the keyboard focus.
  useEffect(() => {
    if (shownStep.current === step) return;
    shownStep.current = step;
    const heading = headings.current[step];
    if (!heading) return;
    heading.scrollIntoView({ block: 'start', behavior: 'smooth' });
    heading.focus({ preventScroll: true });
  }, [step]);

  if (form.state.ok && form.state.values?.reference) {
    return <Confirmation kind="planner" reference={form.state.values.reference} focus className="mx-auto max-w-4xl" />;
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
        className={cn(enhanced ? styles.step : index > 0 && 'mt-12 border-t border-ink/15 pt-12')}
      >
        <p aria-hidden className="font-script text-[1.75rem] leading-none text-teal">
          {String(index + 1).padStart(2, '0')}
        </p>
        <h2
          id={`planner-step-${key}`}
          ref={(node) => {
            headings.current[index] = node;
          }}
          tabIndex={-1}
          className="mt-2 scroll-mt-28 text-[clamp(1.75rem,3.6vw,2.6rem)] leading-[1.06] text-ink outline-none"
        >
          {t(`steps.${key}.title`)}
        </h2>
        <p className="mt-3 max-w-[56ch] text-[1.0625rem] leading-relaxed text-ink/70">{t(`steps.${key}.intro`)}</p>
        <div className="mt-8 space-y-9">{children}</div>
      </section>
    );
  }

  return (
    <div className="grid gap-x-12 gap-y-10 lg:grid-cols-12">
      <div className="min-w-0 lg:col-span-8">
        {enhanced && (
          <nav aria-label={t('progress.label')} className="mb-10">
            <p className="text-sm text-ink/65 sm:hidden">
              {t('progress.stepOf', { current: step + 1, total: STEPS.length })}
              <span className="font-semibold text-ink"> · {t(`steps.${STEPS[step]}.name`)}</span>
            </p>
            <ol className="relative mt-3 grid grid-cols-5 sm:mt-0">
              <li aria-hidden className="absolute left-[10%] right-[10%] top-[0.8125rem] h-px bg-ink/20" />
              <li
                aria-hidden
                className={cn(styles.routeFill, 'absolute left-[10%] right-[10%] top-[0.75rem] h-[3px] rounded-full bg-teal')}
                style={{ transform: `scaleX(${step / LAST})` }}
              />
              {STEPS.map((key, index) => {
                const done = index < step;
                const current = index === step;
                return (
                  <li key={key} className="relative flex justify-center">
                    <button
                      type="button"
                      disabled={index > reached}
                      onClick={() => go(index)}
                      aria-current={current ? 'step' : undefined}
                      className="group/step flex min-h-11 min-w-11 flex-col items-center gap-2 disabled:cursor-default"
                    >
                      <span
                        className={cn(
                          'grid size-[1.625rem] place-items-center rounded-full border-2 text-[0.75rem] font-semibold transition-colors duration-300',
                          done && 'border-teal bg-teal text-paper',
                          current && 'border-sun bg-sun text-night',
                          !done && !current && 'border-ink/25 bg-paper text-ink/55',
                        )}
                      >
                        {done ? <Check aria-hidden className="size-3.5" strokeWidth={3} /> : index + 1}
                      </span>
                      <span className={cn('hidden text-sm sm:block', current ? 'font-semibold text-ink' : 'text-ink/60 group-hover/step:text-ink')}>
                        {t(`steps.${key}.name`)}
                      </span>
                      <span className="sr-only sm:hidden">{t(`steps.${key}.name`)}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>
        )}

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
                  <ul className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:none] sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 sm:pb-0 xl:grid-cols-4 [&::-webkit-scrollbar]:hidden">
                    {destinations.map((place) => (
                      <li key={place.slug} className="w-[44%] shrink-0 snap-start sm:w-auto">
                        <label className={cn(styles.tile, 'relative block aspect-[4/5] cursor-pointer overflow-hidden rounded-[14px] bg-deep')}>
                          <input type="checkbox" name="destinations" value={place.slug} defaultChecked={initialDestinations.includes(place.slug)} className="sr-only" />
                          {place.imageUrl ? (
                            <Photo
                              src={place.imageUrl}
                              alt=""
                              fill
                              quality={60}
                              sizes="(min-width: 1280px) 14vw, (min-width: 640px) 22vw, 44vw"
                              className={styles.tilePhoto}
                            />
                          ) : (
                            <span aria-hidden className="contour-lines-light absolute inset-0" />
                          )}
                          <span aria-hidden className="card-scrim absolute inset-0" />
                          <span aria-hidden className={cn(styles.tileRing, 'absolute inset-0 rounded-[14px]')} />
                          <span aria-hidden className={cn(styles.tick, 'absolute right-2.5 top-2.5 grid size-7 place-items-center rounded-full bg-sun text-night')}>
                            <Check className="size-4" strokeWidth={3} />
                          </span>
                          <span className="absolute inset-x-3 bottom-3 font-display text-[1.125rem] leading-[1.12] text-paper">{place.name}</span>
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
                <ul className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap">
                  {INTEREST_TILES.map((tile) => (
                    <li key={tile.key}>
                      <label className={cn(styles.option, 'relative flex h-full min-h-12 cursor-pointer items-center gap-2.5 rounded-[10px] border border-ink/20 py-1 pl-1 pr-3 sm:gap-3 sm:pr-4')}>
                        <input type="checkbox" name="interests" value={tile.key} className="sr-only" />
                        <span className="relative size-10 shrink-0 overflow-hidden rounded-[7px]">
                          <Photo name={tile.photo} alt="" fill quality={45} sizes="40px" />
                          <span aria-hidden className={cn(styles.dot, 'absolute inset-0 grid place-items-center bg-teal/85 text-paper')}>
                            <Check className="size-4" strokeWidth={3} />
                          </span>
                        </span>
                        <span className="min-w-0 hyphens-auto break-words text-[0.9375rem] font-medium leading-tight text-ink">{t(`interests.${tile.key}`)}</span>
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
                <div className="grid gap-5 sm:grid-cols-2">
                  <Field label={f('fields.travelStart')} name="travelStart" type="date" min={minDate} max={maxDate} error={errors.travelStart} />
                  <Field label={f('fields.travelEnd')} name="travelEnd" type="date" min={minDate} max={maxDate} error={errors.travelEnd} />
                </div>
                <CheckField label={f('fields.datesFlexible')} name="datesFlexible" hint={f('fields.datesFlexibleHint')} className="mt-4" />
                <Field
                  label={t('when.windowLabel')}
                  name="travelWindow"
                  maxLength={120}
                  placeholder={t('when.windowPlaceholder')}
                  optional={f('fields.optional')}
                  error={errors.travelWindow}
                  className="mt-4"
                />
              </fieldset>

              <fieldset>
                <legend className={legendClass}>{t('when.partyLegend')}</legend>
                <div className="flex flex-wrap gap-x-10 gap-y-5">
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
                <div className="grid gap-3 sm:grid-cols-2">
                  {TIERS.map((value) => (
                    <label key={value} className={cn(styles.option, 'flex cursor-pointer gap-3.5 rounded-[14px] border border-ink/20 p-4')}>
                      <input type="radio" name="accommodationTier" value={value} className="sr-only" />
                      <span aria-hidden className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border-2 border-ink/35">
                        <span className={cn(styles.dot, 'size-2.5 rounded-full bg-teal')} />
                      </span>
                      <span>
                        <span className="block font-semibold text-ink">{m(`enums.accommodationTier.${value}`)}</span>
                        <span className="mt-1 block text-[0.9375rem] leading-relaxed text-ink/65">{t(`style.tiers.${value}`)}</span>
                      </span>
                    </label>
                  ))}
                  <label className={cn(styles.option, 'flex cursor-pointer gap-3.5 rounded-[14px] border border-dashed border-ink/25 p-4 sm:col-span-2')}>
                    <input type="radio" name="accommodationTier" value="" defaultChecked className="sr-only" />
                    <span aria-hidden className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border-2 border-ink/35">
                      <span className={cn(styles.dot, 'size-2.5 rounded-full bg-teal')} />
                    </span>
                    <span>
                      <span className="block font-semibold text-ink">{t('style.tierOpen')}</span>
                      <span className="mt-1 block text-[0.9375rem] leading-relaxed text-ink/65">{t('style.tierOpenHint')}</span>
                    </span>
                  </label>
                </div>
                {errors.accommodationTier && <p className={cn('mt-2 text-sm font-medium', styles.error)}>{errors.accommodationTier}</p>}
              </fieldset>

              <fieldset>
                <legend className={cn(legendClass, '!mb-1')}>{t('style.budgetLegend')}</legend>
                <p className="mb-4 text-sm text-ink/60">{t('style.budgetHint')}</p>
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-[1fr_1fr_9rem]">
                  <Field label={t('style.budgetMin')} name="budgetMin" inputMode="decimal" maxLength={12} autoComplete="off" error={errors.budgetMin} />
                  <Field label={t('style.budgetMax')} name="budgetMax" inputMode="decimal" maxLength={12} autoComplete="off" error={errors.budgetMax} />
                  <Select label={t('style.budgetCurrency')} name="budgetCurrency" defaultValue={defaultCurrency} error={errors.budgetCurrency} className="col-span-2 sm:col-span-1">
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
                rows={4}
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
              <div className="grid gap-5 sm:grid-cols-2">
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
                rows={4}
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
                <dl className="border-t border-ink/15">
                  {reviewRows.map((row) => (
                    <div key={row.key} className="grid grid-cols-[5.5rem_1fr_auto] items-baseline gap-x-3 border-b border-ink/15 py-3.5 sm:grid-cols-[8.5rem_1fr_auto]">
                      <dt className="text-sm text-ink/60">{row.label}</dt>
                      <dd className="min-w-0 break-words font-medium text-ink">{row.value || <span className="font-normal text-ink/45">{t('review.empty')}</span>}</dd>
                      <dd>
                        <button
                          type="button"
                          onClick={() => go(row.step)}
                          className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-teal underline decoration-teal/40 underline-offset-4 hover:decoration-teal"
                        >
                          <Pencil aria-hidden className="size-3.5" />
                          {t('review.edit')}
                          <span className="sr-only">: {row.label}</span>
                        </button>
                      </dd>
                    </div>
                  ))}
                </dl>
                <p className="rounded-[10px] border-l-4 border-sun bg-sand px-4 py-3 text-[0.9375rem] leading-relaxed text-ink/85">{t('review.note')}</p>
              </>,
            )}

          {enhanced ? (
            <div className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom,0px))] z-10 -mx-4 mt-10 border-t border-ink/15 bg-paper/95 px-4 py-3 backdrop-blur-sm md:static md:mx-0 md:bg-transparent md:px-0 md:pb-0 md:pt-6 md:backdrop-blur-none">
              <Notice state={shownState} className="mb-3" />
              <div className="flex items-center justify-between gap-3">
                {step > 0 ? (
                  <button type="button" onClick={() => go(step - 1)} className={buttonClass('ghost', 'md', '!text-ink hover:!bg-ink/5 !px-3')}>
                    <ArrowLeft aria-hidden className="size-4" />
                    {t('nav.back')}
                  </button>
                ) : (
                  <span />
                )}
                {step < LAST ? (
                  <button type="button" onClick={next} className={buttonClass('primary', 'md', paperSubmitClass)}>
                    {t('nav.next')}
                    <ArrowRight aria-hidden className="size-4" />
                  </button>
                ) : (
                  <SubmitButton pending={form.pending} className={paperSubmitClass}>
                    {form.pending ? f('sending') : t('nav.send')}
                  </SubmitButton>
                )}
              </div>
            </div>
          ) : (
            <div className="mt-12 border-t border-ink/15 pt-8">
              <p className="mb-5 rounded-[10px] border-l-4 border-sun bg-sand px-4 py-3 text-[0.9375rem] leading-relaxed text-ink/85">{t('review.note')}</p>
              <Notice state={shownState} className="mb-4" />
              <SubmitButton className={paperSubmitClass}>{t('nav.send')}</SubmitButton>
            </div>
          )}
        </form>
      </div>

      <aside aria-labelledby="planner-summary-heading" className="hidden lg:col-span-4 lg:block">
        <div className="sticky top-28 overflow-hidden rounded-[14px] bg-deep text-sand">
          <div className="relative aspect-[16/10] overflow-hidden">
            {headPlace?.imageUrl ? (
              <Photo key={headPlace.slug} src={headPlace.imageUrl} alt="" fill quality={60} sizes="30vw" className={styles.summaryLine} />
            ) : (
              <Photo name="giraffes-balloon" alt="" fill quality={60} sizes="30vw" />
            )}
            <span aria-hidden className="card-scrim absolute inset-0" />
            <div className="absolute inset-x-5 bottom-4">
              <p aria-hidden className="-rotate-2 font-script text-[1.5rem] leading-none text-sun">
                {t('summary.note')}
              </p>
              <h2 id="planner-summary-heading" className="mt-1 text-[1.6rem] leading-tight text-paper">
                {t('summary.title')}
              </h2>
            </div>
          </div>
          <div className="relative isolate p-5 xl:p-6">
            <div aria-hidden className="contour-lines-light pointer-events-none absolute inset-0 -z-10" />
            {nothingChosen && <p className="mb-4 text-[0.9375rem] leading-relaxed text-mist">{t('summary.empty')}</p>}
            <dl aria-live="polite">
              {rows
                .filter((row) => row.value)
                .map((row) => (
                  <div key={row.key} className={cn(styles.summaryLine, 'grid grid-cols-[5rem_1fr] gap-x-3 border-t py-2.5 hairline first:border-t-0')}>
                    <dt className="text-sm text-mist">{row.label}</dt>
                    <dd className="min-w-0 break-words text-[0.9375rem] leading-snug text-paper">{row.value}</dd>
                  </div>
                ))}
            </dl>
            <p className="mt-4 border-t pt-4 text-sm text-mist hairline">
              {t('help.title')}{' '}
              <Link href="/contact" className="font-semibold text-paper underline decoration-sun/60 underline-offset-4 hover:decoration-sun">
                {t('help.link')}
              </Link>
            </p>
          </div>
        </div>
      </aside>
    </div>
  );
}
