'use client';

// Booking and quotation request, in one small glass panel. The visitor picks a trip from small photo tiles (a
// swipe row on phones, a grid above that) or "not sure yet", says whether they want to book or only want a
// price, and gives dates, travellers and contact details. On a laptop a second glass panel beside the form
// fills in as they go; on phones a small send bar stays at the foot of the screen.
// It always creates a request for staff to answer: nothing here reserves a place.

import { useEffect, useRef, useState, type ChangeEvent, type FocusEvent, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';
import { useTranslations } from 'next-intl';
import { ArrowRight, ArrowUpRight, Check, Search } from 'lucide-react';
import type { AccommodationTier, TravelStyle } from '@prisma/client';
import { SubmitButton, useFormAction, type FormState } from '@/components/ui/form';
import { Photo } from '@/components/media/Photo';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/cn';
import { formatDate, formatDateRange } from '@/lib/format';
import { Confirmation } from './Confirmation';
import { GuardFields } from './GuardFields';
import { CheckField, Counter, Field, FieldNote, Notice, PlainNote, TextArea, chipClass, controlClass, groupClass, quietLinkClass, submitClass } from './fields';
import { useEnhanced } from './useEnhanced';
import styles from './enquiries.module.css';

export type QuoteDepartureOption = { id: string; label: string; spotsLeft: number | null; note: string | null };
export type QuoteOption = {
  slug: string;
  title: string;
  /** Translated service line, e.g. "Safari". */
  line: string;
  duration: string;
  places: string;
  imageUrl: string | null;
  imageAlt: string | null;
  styles: TravelStyle[];
  tiers: AccommodationTier[];
  departures: QuoteDepartureOption[];
};

type Props = {
  locale: string;
  token: string;
  send: (prev: FormState, formData: FormData) => Promise<FormState>;
  sendPlain: (formData: FormData) => Promise<void>;
  failure?: string;
  options: QuoteOption[];
  /** Trip chosen in the link that brought the visitor here, already checked by the page. */
  initialSlug: string | null;
  minDate: string;
  maxDate: string;
  /** A small panel shown under the request summary on a laptop (how a request works). */
  aside?: ReactNode;
};

const ALL_STYLES = ['PRIVATE', 'GROUP'] as const satisfies readonly TravelStyle[];
const ALL_TIERS = ['BUDGET', 'STANDARD', 'MID_RANGE', 'LUXURY'] as const satisfies readonly AccommodationTier[];
const INTENTS = ['price', 'book'] as const;
type Intent = (typeof INTENTS)[number];

/**
 * Trips shown in the grid before "Show all": two full rows with the "not sure yet" tile, whatever the number
 * of columns (4, 5 or 6 across). Phones swipe through all of them.
 */
const FIRST_TRIPS = 7;
function foldClass(index: number) {
  if (index < FIRST_TRIPS) return '';
  if (index < 9) return '@xl:@max-3xl:hidden';
  if (index < 11) return '@xl:@max-5xl:hidden';
  return '@xl:hidden';
}

type Snapshot = { travelStart: string; travelEnd: string; flexible: boolean; adults: string; children: string };
const EMPTY: Snapshot = { travelStart: '', travelEnd: '', flexible: false, adults: '2', children: '0' };

function readSnapshot(form: HTMLFormElement): Snapshot {
  const data = new FormData(form);
  const one = (name: string) => {
    const value = data.get(name);
    return typeof value === 'string' ? value.trim() : '';
  };
  return { travelStart: one('travelStart'), travelEnd: one('travelEnd'), flexible: data.has('datesFlexible'), adults: one('adults'), children: one('children') };
}

const legendClass = 'mb-3 block w-full font-display text-[1.1875rem] leading-[1.15] text-paper';
const subLabelClass = 'mb-2 block text-[0.8125rem] font-medium leading-snug text-sand';
// A legend sits on its fieldset's top border, so the dividing line is drawn by the legend itself.
const ruledLegendClass = cn(legendClass, 'border-t border-white/10 pt-4');
const pillClass = cn(styles.pick, chipClass);

function plain(text: string) {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
}

export function QuoteForm({ locale, token, send, sendPlain, failure, options, initialSlug, minDate, maxDate, aside }: Props) {
  const t = useTranslations('booking');
  const f = useTranslations('forms');
  const m = useTranslations('meta');
  const enhanced = useEnhanced();
  const form = useFormAction(send);
  const { state } = form;
  const errors = state.errors ?? {};

  const formRef = useRef<HTMLFormElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const [slug, setSlug] = useState(initialSlug ?? '');
  const [picking, setPicking] = useState(initialSlug === null);
  const [query, setQuery] = useState('');
  const [line, setLine] = useState('');
  const [showAll, setShowAll] = useState(false);
  const [intent, setIntent] = useState<Intent>('price');
  const [departure, setDeparture] = useState('');
  const [travelStyle, setTravelStyle] = useState('');
  const [tier, setTier] = useState('');
  const [snap, setSnap] = useState<Snapshot>(EMPTY);
  const [handled, setHandled] = useState<FormState>(state);

  // A new answer from the server that refuses the trip: open the cards again so it can be changed.
  if (state !== handled) {
    setHandled(state);
    if (state.errors?.tour) setPicking(true);
  }

  // After the server refuses something, put the keyboard on the first field it marked.
  useEffect(() => {
    const first = Object.keys(state.errors ?? {})[0];
    if (!first) return;
    const field = formRef.current?.querySelector<HTMLElement>(`[name="${first}"]:not([type="hidden"])`);
    field?.focus();
  }, [state]);

  if (state.ok && state.values?.reference) {
    return <Confirmation kind="quote" reference={state.values.reference} focus className="mx-auto max-w-3xl" />;
  }

  const selected = options.find((option) => option.slug === slug) ?? null;
  const lines = [...new Set(options.map((option) => option.line))];
  const needle = plain(query.trim());
  const matches = (option: QuoteOption) =>
    (line === '' || option.line === line) && (needle === '' || plain(`${option.title} ${option.places} ${option.line}`).includes(needle));
  const matchCount = options.filter(matches).length;
  const filtering = needle !== '' || line !== '';
  const canFold = options.length > FIRST_TRIPS + 1;
  // From tablets up the grid starts with a first handful; phones swipe through the whole row.
  const folded = enhanced && canFold && !showAll && !filtering;

  const styleChoices = selected && selected.styles.length > 0 ? ALL_STYLES.filter((value) => selected.styles.includes(value)) : ALL_STYLES;
  const tierChoices = selected && selected.tiers.length > 0 ? ALL_TIERS.filter((value) => selected.tiers.includes(value)) : ALL_TIERS;
  const departures = selected?.departures ?? [];
  const fixed = departures.find((option) => option.id === departure) ?? null;
  // With JavaScript the cards fold away once a trip is chosen; without it they simply stay open.
  const listOpen = !enhanced || picking;
  const shown: FormState = state.message ? state : failure ? { ok: false, message: failure } : {};

  function pick(value: string) {
    setSlug(value);
    setDeparture('');
    // A style or a level the new trip does not offer goes back to "no preference".
    const next = options.find((option) => option.slug === value);
    if (next && next.styles.length > 0 && !next.styles.some((item) => item === travelStyle)) setTravelStyle('');
    if (next && next.tiers.length > 0 && !next.tiers.some((item) => item === tier)) setTier('');
  }

  function fold() {
    setPicking(false);
    setQuery('');
    setLine('');
  }

  /** A pointer click on a card chooses and folds the cards. Arrow keys only move the choice; Enter folds. */
  function onCardClick(event: MouseEvent<HTMLLabelElement>) {
    if (!(event.target instanceof HTMLInputElement)) fold();
  }

  /** Arrowing through the trips keeps the focused card in view, in the swipe row as well. */
  function onCardFocus(event: FocusEvent<HTMLInputElement>) {
    event.currentTarget.closest('label')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  function onCardKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    fold();
  }

  function reopen() {
    setPicking(true);
    requestAnimationFrame(() => (searchRef.current ?? formRef.current?.querySelector<HTMLElement>('[data-trip-card] input:checked'))?.focus());
  }

  function onSearchKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== 'Enter' && event.key !== 'ArrowDown') return;
    // Enter must not send the whole form from the search box: move into the cards instead.
    event.preventDefault();
    formRef.current?.querySelector<HTMLElement>('[data-trip-card]:not([hidden]) input')?.focus();
  }

  function onChange(event: ChangeEvent<HTMLFormElement>) {
    setSnap(readSnapshot(event.currentTarget));
  }

  // ── What the request card and the phone bar show ──
  const adults = Number.parseInt(snap.adults, 10);
  const children = Number.parseInt(snap.children, 10);
  const whoText = [
    Number.isFinite(adults) && adults > 0 ? t('summary.adults', { count: adults }) : '',
    Number.isFinite(children) && children > 0 ? t('summary.children', { count: children }) : '',
  ]
    .filter(Boolean)
    .join(', ');
  const dateText = fixed
    ? fixed.label
    : snap.travelStart
      ? snap.travelEnd
        ? formatDateRange(snap.travelStart, snap.travelEnd, locale)
        : t('summary.from', { date: formatDate(snap.travelStart, locale) })
      : '';
  const whenText = [dateText || (snap.flexible ? t('summary.flexibleOnly') : ''), dateText && !fixed && snap.flexible ? t('summary.flexible') : '']
    .filter(Boolean)
    .join(' · ');
  const styleValue = ALL_STYLES.find((value) => value === travelStyle);
  const tierValue = ALL_TIERS.find((value) => value === tier);
  const styleText = [styleValue ? m(`enums.travelStyle.${styleValue}`) : '', tierValue ? m(`enums.accommodationTier.${tierValue}`) : '']
    .filter(Boolean)
    .join(' · ');
  const tripText = selected?.title ?? t('trip.undecided');

  const rows = [
    { key: 'trip', label: t('summary.trip'), value: tripText },
    { key: 'request', label: t('summary.request'), value: t(`summary.intent.${intent}`) },
    { key: 'when', label: t('summary.when'), value: whenText },
    { key: 'who', label: t('summary.who'), value: whoText },
    { key: 'style', label: t('summary.style'), value: styleText },
  ];

  const tick = (
    <span aria-hidden className={cn(styles.tick, 'absolute right-1.5 top-1.5 grid size-5 place-items-center rounded-full bg-sun text-night')}>
      <Check className="size-3" strokeWidth={3.5} />
    </span>
  );
  const radioDot = (
    <span aria-hidden className={cn(styles.dotRing, 'mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border border-white/35')}>
      <span className={cn(styles.dot, 'size-2 rounded-full bg-sun')} />
    </span>
  );
  const cardClass = cn(
    styles.tile,
    'relative isolate flex aspect-[5/4] w-[9.5rem] shrink-0 snap-start cursor-pointer flex-col justify-end overflow-hidden rounded-[14px] p-2.5 ring-1 ring-white/10 @xl:w-auto',
  );
  const optionRow = cn(styles.option, 'flex cursor-pointer items-start gap-3 rounded-[10px] border border-white/12 px-3.5 py-2.5');
  const rowClass = cn(styles.option, 'flex min-h-11 cursor-pointer items-center gap-3 border-b border-white/10 px-3.5 py-2 last:border-b-0');

  return (
    <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_19rem] lg:gap-4 xl:grid-cols-[minmax(0,1fr)_21rem]">
      <div className="glass @container min-w-0 p-4 sm:p-6">
        <form ref={formRef} action={sendPlain} onSubmit={form.onSubmit} onChange={onChange} noValidate className="relative space-y-5">
          <GuardFields locale={locale} token={token} trapLabel={f('trap')} />

          {/* 1. The trip */}
          <fieldset className="min-w-0">
            <legend className={legendClass}>{t('trip.legend')}</legend>

            {selected && !listOpen && (
              <div className={cn(styles.summaryLine, groupClass, 'flex items-center gap-3 p-2')}>
                <div className="relative h-[4.5rem] w-24 shrink-0 overflow-hidden rounded-[8px] bg-deep @md:w-28">
                  {selected.imageUrl && <Photo src={selected.imageUrl} alt={selected.imageAlt ?? ''} fill quality={60} sizes="7rem" />}
                </div>
                <div className="min-w-0 flex-1 @xl:flex @xl:items-center @xl:gap-4">
                  <div className="min-w-0 flex-1">
                    <p className="sr-only">{t('trip.selected')}</p>
                    <p className="truncate text-xs leading-snug text-sun">
                      {selected.line} · {selected.duration}
                    </p>
                    <p className="mt-0.5 font-display text-[1.0625rem] leading-[1.15] text-paper">{selected.title}</p>
                    {selected.places && <p className="mt-0.5 truncate text-xs text-mist">{selected.places}</p>}
                  </div>
                  <div className="flex shrink-0 flex-wrap items-center gap-x-4 @xl:pr-2">
                    <button type="button" onClick={reopen} className={quietLinkClass}>
                      {t('trip.change')}
                    </button>
                    <Link href={`/tours/${selected.slug}`} target="_blank" className={cn(quietLinkClass, '@max-md:hidden')}>
                      {t('trip.view')}
                      <ArrowUpRight aria-hidden className="size-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            )}

            {!selected && !listOpen && (
              <div className="flex flex-wrap items-center justify-between gap-x-4 rounded-[10px] border border-dashed border-white/25 px-3.5 py-2">
                <div className="min-w-0 flex-1 basis-56 py-1">
                  <p className="text-[0.875rem] font-semibold leading-snug text-paper">{t('trip.undecided')}</p>
                  <p className="mt-0.5 text-[0.8125rem] leading-snug text-mist">{t('trip.undecidedHint')}</p>
                </div>
                <button type="button" onClick={reopen} className={quietLinkClass}>
                  {t('trip.label')}
                </button>
              </div>
            )}

            {/* The cards stay in the page when folded, so the chosen trip is still sent with the form. */}
            <div hidden={!listOpen}>
              {enhanced && (options.length > 8 || lines.length > 1) && (
                <div className="mb-3 flex flex-col gap-2.5 @2xl:flex-row @2xl:items-center @2xl:gap-4">
                  {options.length > 8 && (
                    <div className="relative @2xl:w-52 @2xl:shrink-0">
                      <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-mist" />
                      <input
                        ref={searchRef}
                        type="search"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        onKeyDown={onSearchKey}
                        aria-label={t('trip.placeholder')}
                        aria-controls="trip-list"
                        placeholder={t('trip.placeholder')}
                        autoComplete="off"
                        className={cn(controlClass, '!pl-9')}
                      />
                      <p className="sr-only" role="status">
                        {filtering ? t('trip.results', { count: matchCount }) : ''}
                      </p>
                    </div>
                  )}
                  {lines.length > 1 && (
                    <div
                      role="group"
                      aria-label={t('trip.filter')}
                      className="-mx-4 flex gap-1.5 overflow-x-auto px-4 py-1.5 [scrollbar-width:none] @xl:mx-0 @xl:flex-wrap @xl:px-0 [&::-webkit-scrollbar]:hidden"
                    >
                      <button type="button" aria-pressed={line === ''} onClick={() => setLine('')} className={cn(pillClass, 'shrink-0')}>
                        {t('trip.all')}
                      </button>
                      {lines.map((name) => (
                        <button key={name} type="button" aria-pressed={line === name} onClick={() => setLine(name)} className={cn(pillClass, 'shrink-0')}>
                          {name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
              {options.length === 0 && <p className="mb-3 text-[0.875rem] text-sand/90">{t('trip.empty')}</p>}

              <div
                id="trip-list"
                role="radiogroup"
                aria-label={t('trip.label')}
                className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-2 overflow-x-auto px-4 pb-1 pt-0.5 [scrollbar-width:none] @xl:mx-0 @xl:grid @xl:snap-none @xl:grid-cols-3 @xl:overflow-visible @xl:p-0 @2xl:grid-cols-4 @3xl:grid-cols-5 @5xl:grid-cols-6 [&::-webkit-scrollbar]:hidden"
              >
                <label data-trip-card hidden={filtering} onClick={onCardClick} className={cn(cardClass, 'border border-dashed border-white/25 bg-night/35 ring-0')}>
                  <input type="radio" name="tour" value="" checked={slug === ''} onChange={() => pick('')} onKeyDown={onCardKey} onFocus={onCardFocus} className="sr-only" />
                  <span aria-hidden className={cn(styles.tileRing, 'absolute inset-0 rounded-[13px]')} />
                  {tick}
                  <span className="block font-display text-[0.9375rem] leading-[1.12] text-paper">{t('trip.undecided')}</span>
                  <span className="mt-1 line-clamp-3 block text-[0.6875rem] leading-snug text-mist">{t('trip.undecidedHint')}</span>
                </label>
                {options.map((option, index) => (
                  <label
                    key={option.slug}
                    data-trip-card
                    hidden={!matches(option)}
                    onClick={onCardClick}
                    className={cn(cardClass, 'bg-deep', folded && option.slug !== slug && foldClass(index))}
                  >
                    <input
                      type="radio"
                      name="tour"
                      value={option.slug}
                      checked={slug === option.slug}
                      onChange={() => pick(option.slug)}
                      onKeyDown={onCardKey}
                      onFocus={onCardFocus}
                      className="sr-only"
                    />
                    {option.imageUrl && (
                      <Photo src={option.imageUrl} alt="" fill quality={60} sizes="(min-width: 768px) 13rem, 9.5rem" className={cn(styles.tilePhoto, '-z-20')} />
                    )}
                    <span aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-night from-5% via-night/70 via-50% to-transparent" />
                    <span aria-hidden className={cn(styles.tileRing, 'absolute inset-0 rounded-[14px]')} />
                    {tick}
                    <span className="block text-[0.6875rem] font-medium leading-snug text-sun">{option.line}</span>
                    <span className="mt-0.5 line-clamp-3 block font-display text-[0.9375rem] leading-[1.12] text-paper">{option.title}</span>
                  </label>
                ))}
              </div>
              {filtering && matchCount === 0 && <p className="text-[0.875rem] leading-relaxed text-sand/90">{t('trip.noMatch')}</p>}
              {enhanced && canFold && !filtering && (
                <button
                  type="button"
                  onClick={() => setShowAll((open) => !open)}
                  aria-expanded={showAll}
                  aria-controls="trip-list"
                  className={cn(quietLinkClass, 'mt-1.5 @max-xl:hidden')}
                >
                  {showAll ? t('trip.showFewer') : t('trip.showAll', { count: options.length })}
                </button>
              )}
            </div>
            <FieldNote id="f-tour" error={errors.tour} />
          </fieldset>

          {/* 2. Book or price */}
          <fieldset className="min-w-0">
            <legend className={ruledLegendClass}>{t('intent.legend')}</legend>
            <div className="grid gap-2 @md:grid-cols-2">
              {INTENTS.map((value) => (
                <label key={value} className={optionRow}>
                  <input type="radio" name="intent" value={value} checked={intent === value} onChange={() => setIntent(value)} className="sr-only" />
                  {radioDot}
                  <span className="min-w-0">
                    <span className="block text-[0.875rem] font-semibold leading-snug text-paper">{t(`intent.${value}.title`)}</span>
                    <span className="mt-0.5 block text-[0.8125rem] leading-snug text-mist">{t(`intent.${value}.body`)}</span>
                  </span>
                </label>
              ))}
            </div>
            <FieldNote id="f-intent" error={errors.intent} />
          </fieldset>

          {/* 3. When and who */}
          <fieldset className="min-w-0">
            <legend className={ruledLegendClass}>{t('dates.legend')}</legend>
            <div className="grid gap-5 @3xl:grid-cols-2 @3xl:gap-6">
              <div className="min-w-0">
                {departures.length > 0 && (
                  <div key={slug} className="mb-4" role="radiogroup" aria-labelledby="quote-departure-label">
                    <p id="quote-departure-label" className={subLabelClass}>
                      {t('departure.legend')}
                    </p>
                    <div className={cn(groupClass, 'overflow-hidden')}>
                      {departures.map((option) => (
                        <label key={option.id} className={rowClass}>
                          <input
                            type="radio"
                            name="availabilityId"
                            value={option.id}
                            checked={departure === option.id}
                            onChange={() => setDeparture(option.id)}
                            className="sr-only"
                          />
                          {radioDot}
                          <span className="min-w-0 flex-1">
                            <span className="block text-[0.875rem] font-medium leading-snug text-paper">{option.label}</span>
                            {option.note && <span className="mt-0.5 block text-xs leading-snug text-mist">{option.note}</span>}
                          </span>
                          {option.spotsLeft !== null && <span className="shrink-0 text-xs text-mist">{t('departure.spots', { count: option.spotsLeft })}</span>}
                        </label>
                      ))}
                      <label className={rowClass}>
                        <input type="radio" name="availabilityId" value="" checked={!fixed} onChange={() => setDeparture('')} className="sr-only" />
                        {radioDot}
                        <span className="text-[0.875rem] font-medium leading-snug text-paper">{t('departure.own')}</span>
                      </label>
                    </div>
                    <FieldNote id="f-availabilityId" error={errors.availabilityId} />
                  </div>
                )}

                <div hidden={Boolean(fixed)}>
                  <div className="grid grid-cols-2 gap-3 [&>*]:min-w-0">
                    <Field label={f('fields.travelStart')} name="travelStart" type="date" min={minDate} max={maxDate} error={errors.travelStart} />
                    <Field label={f('fields.travelEnd')} name="travelEnd" type="date" min={minDate} max={maxDate} error={errors.travelEnd} />
                  </div>
                  <CheckField label={f('fields.datesFlexible')} name="datesFlexible" hint={f('fields.datesFlexibleHint')} className="mt-2" />
                </div>
              </div>

              <div className="min-w-0">
                <p className={subLabelClass}>{t('party.legend')}</p>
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
              </div>
            </div>
          </fieldset>

          {/* 4. Style */}
          <fieldset className="min-w-0">
            <legend className={ruledLegendClass}>{t('style.legend')}</legend>
            <div className="grid gap-4 @3xl:grid-cols-2 @3xl:gap-6">
              <div className="min-w-0 space-y-4">
                <div role="radiogroup" aria-labelledby="quote-style-label">
                  <p id="quote-style-label" className={subLabelClass}>
                    {t('style.travelStyle')}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    <label className={pillClass}>
                      <input type="radio" name="travelStyle" value="" checked={travelStyle === ''} onChange={() => setTravelStyle('')} className="sr-only" />
                      {t('style.any')}
                    </label>
                    {styleChoices.map((value) => (
                      <label key={value} className={pillClass}>
                        <input type="radio" name="travelStyle" value={value} checked={travelStyle === value} onChange={() => setTravelStyle(value)} className="sr-only" />
                        {m(`enums.travelStyle.${value}`)}
                      </label>
                    ))}
                  </div>
                  <FieldNote id="f-travelStyle" error={errors.travelStyle} />
                </div>

                <div role="radiogroup" aria-labelledby="quote-tier-label">
                  <p id="quote-tier-label" className={subLabelClass}>
                    {t('style.accommodation')}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    <label className={pillClass}>
                      <input type="radio" name="accommodationTier" value="" checked={tier === ''} onChange={() => setTier('')} className="sr-only" />
                      {t('style.any')}
                    </label>
                    {tierChoices.map((value) => (
                      <label key={value} className={pillClass}>
                        <input type="radio" name="accommodationTier" value={value} checked={tier === value} onChange={() => setTier(value)} className="sr-only" />
                        {m(`enums.accommodationTier.${value}`)}
                      </label>
                    ))}
                  </div>
                  <FieldNote id="f-accommodationTier" error={errors.accommodationTier} />
                </div>
              </div>

              <TextArea
                label={t('requirements.label')}
                name="requirements"
                rows={4}
                maxLength={3000}
                hint={t('requirements.hint')}
                optional={f('fields.optional')}
                error={errors.requirements}
              />
            </div>
          </fieldset>

          {/* 5. Contact details */}
          <fieldset className="min-w-0">
            <legend className={ruledLegendClass}>{t('person.legend')}</legend>
            <div className="grid gap-4 @md:grid-cols-2 @5xl:grid-cols-4">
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
          </fieldset>

          <PlainNote className="border-t border-white/10 pt-4">{t('note')}</PlainNote>

          {/* The send bar: a small bar at the foot of the screen on phones, a plain row from tablets up. */}
          <div
            data-action-bar
            data-form-bar
            className="sticky bottom-[max(0.5rem,env(safe-area-inset-bottom))] z-20 -mx-2 rounded-[12px] border border-white/12 bg-night/95 p-2 shadow-[0_12px_28px_-14px_rgb(0_0_0/0.9)] md:static md:mx-0 md:rounded-none md:border-0 md:bg-transparent md:p-0 md:shadow-none"
          >
            <Notice state={shown} className="mb-2 md:mb-3" />
            <div className="flex items-center gap-3 md:gap-5">
              <div className="min-w-0 flex-1 pl-1.5 md:hidden">
                <p className="truncate text-xs leading-snug text-mist">{[t(`summary.intent.${intent}`), whoText].filter(Boolean).join(' · ')}</p>
                <p className="truncate text-[0.875rem] font-semibold leading-snug text-paper">{tripText}</p>
              </div>
              <SubmitButton variant="link" pending={form.pending} className={cn(submitClass, 'shrink-0')}>
                {form.pending ? f('sending') : t(`send.${intent}`)}
                {!form.pending && <ArrowRight aria-hidden className="size-4" />}
              </SubmitButton>
              <p className="text-[0.8125rem] leading-relaxed text-mist/80 max-md:hidden">{f('privacy')}</p>
            </div>
          </div>
        </form>

        <p className="mt-4 text-[0.8125rem] leading-relaxed text-mist lg:hidden">
          {t('help.title')}{' '}
          <Link href="/plan-your-trip" className="font-semibold text-paper underline decoration-paper/35 underline-offset-4">
            {t('help.link')}
          </Link>
        </p>
      </div>

      {/* The request so far, beside the form on a laptop. Phones see the gist in the send bar. */}
      <aside aria-labelledby="quote-summary-heading" className="hidden space-y-3 lg:sticky lg:top-24 lg:block">
        <div className="glass overflow-hidden">
          <div className="relative h-28 overflow-hidden bg-deep">
            {selected?.imageUrl ? (
              <Photo key={selected.slug} src={selected.imageUrl} alt="" fill quality={60} sizes="21rem" className={styles.summaryLine} />
            ) : (
              <Photo name="safari-vehicle-road" alt="" fill quality={60} sizes="21rem" />
            )}
            <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-night/90 via-night/25 to-transparent" />
            <h2 id="quote-summary-heading" className="absolute inset-x-4 bottom-3 font-display text-[1.25rem] leading-tight text-paper">
              {t('summary.title')}
            </h2>
          </div>
          <div className="px-4 pb-4 pt-2">
            <dl aria-live="polite" className="divide-y divide-white/10">
              {rows
                .filter((row) => row.value)
                .map((row) => (
                  <div key={row.key} className={cn(styles.summaryLine, 'grid grid-cols-[5.25rem_1fr] gap-x-3 py-2')}>
                    <dt className="text-xs leading-[1.5] text-mist">{row.label}</dt>
                    <dd className="min-w-0 break-words text-[0.8125rem] font-medium leading-snug text-paper">{row.value}</dd>
                  </div>
                ))}
            </dl>
            <p className="border-t border-white/10 pt-3 text-[0.8125rem] leading-relaxed text-mist">
              {t('help.title')}{' '}
              <Link href="/plan-your-trip" className="font-semibold text-paper underline decoration-paper/35 underline-offset-4 hover:decoration-sun">
                {t('help.link')}
              </Link>
            </p>
          </div>
        </div>
        {aside}
      </aside>
    </div>
  );
}
