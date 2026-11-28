'use client';

// Booking and quotation request. The visitor picks a trip from a searchable list (or "not sure yet"), says
// whether they want to book or only want a price, and gives dates, travellers and contact details.
// It always creates a request for staff to answer: nothing here reserves a place.

import { useEffect, useRef, useState, type FocusEvent, type KeyboardEvent, type MouseEvent } from 'react';
import { useTranslations } from 'next-intl';
import { ArrowUpRight, Check, Search } from 'lucide-react';
import type { AccommodationTier, TravelStyle } from '@prisma/client';
import { SubmitButton, useFormAction, type FormState } from '@/components/ui/form';
import { Photo } from '@/components/media/Photo';
import { Link } from '@/i18n/navigation';
import { cn } from '@/lib/cn';
import { Confirmation } from './Confirmation';
import { GuardFields } from './GuardFields';
import { CheckField, Counter, Field, FieldNote, Notice, Select, TextArea, controlClass, paperSubmitClass } from './fields';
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
};

const ALL_STYLES = ['PRIVATE', 'GROUP'] as const satisfies readonly TravelStyle[];
const ALL_TIERS = ['BUDGET', 'STANDARD', 'MID_RANGE', 'LUXURY'] as const satisfies readonly AccommodationTier[];
const INTENTS = ['book', 'price'] as const;
type Intent = (typeof INTENTS)[number];

const legendClass = 'mb-4 flex w-full items-baseline gap-3 font-display text-[1.5rem] leading-tight text-ink';

function Marker({ index }: { index: number }) {
  return (
    <span aria-hidden className="font-script text-[1.5rem] leading-none text-teal">
      {String(index).padStart(2, '0')}
    </span>
  );
}

function plain(text: string) {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
}

export function QuoteForm({ locale, token, send, sendPlain, failure, options, initialSlug, minDate, maxDate }: Props) {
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
  const [intent, setIntent] = useState<Intent>('price');
  const [departure, setDeparture] = useState('');

  // After the server refuses something, put the keyboard on the first field it marked.
  useEffect(() => {
    const first = Object.keys(state.errors ?? {})[0];
    if (!first) return;
    const field = formRef.current?.querySelector<HTMLElement>(`[name="${first}"]:not([type="hidden"])`);
    field?.focus();
  }, [state]);

  if (state.ok && state.values?.reference) {
    return <Confirmation kind="quote" reference={state.values.reference} focus className="mx-auto max-w-4xl" />;
  }

  const selected = options.find((option) => option.slug === slug) ?? null;
  const needle = plain(query.trim());
  const matches = (option: QuoteOption) => needle === '' || plain(`${option.title} ${option.places} ${option.line}`).includes(needle);
  const matchCount = options.filter(matches).length;
  const styleChoices = selected && selected.styles.length > 0 ? ALL_STYLES.filter((value) => selected.styles.includes(value)) : ALL_STYLES;
  const tierChoices = selected && selected.tiers.length > 0 ? ALL_TIERS.filter((value) => selected.tiers.includes(value)) : ALL_TIERS;
  const departures = selected?.departures ?? [];
  const fixedDeparture = departures.some((option) => option.id === departure);
  // With JavaScript the list folds away once a trip is chosen; without it the list simply stays open.
  const listOpen = !enhanced || picking;
  const shown: FormState = state.message ? state : failure ? { ok: false, message: failure } : {};

  function pick(value: string) {
    setSlug(value);
    setDeparture('');
  }

  function fold() {
    setPicking(false);
    setQuery('');
  }

  /** A pointer click on a row chooses and folds the list. Arrow keys only move the choice; Enter folds. */
  function onRowClick(event: MouseEvent<HTMLLabelElement>) {
    if (!(event.target instanceof HTMLInputElement)) fold();
  }

  /** Arrowing through the trips keeps the focused row inside the scrolling list, not clipped below it. */
  function onRowFocus(event: FocusEvent<HTMLInputElement>) {
    event.currentTarget.closest('label')?.scrollIntoView({ block: 'nearest' });
  }

  function onRowKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    fold();
  }

  function reopen() {
    setPicking(true);
    requestAnimationFrame(() => searchRef.current?.focus());
  }

  function onSearchKey(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== 'Enter' && event.key !== 'ArrowDown') return;
    // Enter must not send the whole form from the search box: move into the list instead.
    event.preventDefault();
    formRef.current?.querySelector<HTMLElement>('[data-trip-row]:not([hidden]) input')?.focus();
  }

  const rowClass = cn(styles.option, 'relative flex min-h-14 cursor-pointer items-center gap-3.5 border-b border-ink/10 px-3.5 py-2.5 last:border-b-0');
  const radioDot = (
    <span aria-hidden className="grid size-5 shrink-0 place-items-center rounded-full border-2 border-ink/35">
      <span className={cn(styles.dot, 'size-2.5 rounded-full bg-teal')} />
    </span>
  );

  return (
    <form ref={formRef} action={sendPlain} onSubmit={form.onSubmit} noValidate className="relative space-y-11">
      <GuardFields locale={locale} token={token} trapLabel={f('trap')} />

      {/* 1. The trip */}
      <fieldset className="min-w-0">
        <legend className={legendClass}>
          <Marker index={1} />
          {t('trip.legend')}
        </legend>

        {selected && !listOpen && (
          <div className={cn(styles.summaryLine, 'flex gap-4 rounded-[14px] border border-ink/12 bg-sand/60 p-3')}>
            <div className="relative aspect-square w-24 shrink-0 overflow-hidden rounded-[10px] bg-deep sm:w-32">
              {selected.imageUrl ? (
                <Photo src={selected.imageUrl} alt={selected.imageAlt ?? ''} fill quality={60} sizes="128px" />
              ) : (
                <span aria-hidden className="contour-lines-light absolute inset-0" />
              )}
            </div>
            <div className="min-w-0 py-1">
              <p className="sr-only">{t('trip.selected')}</p>
              <p className="text-sm text-ink/60">
                {selected.line} · {selected.duration}
              </p>
              <p className="mt-1 font-display text-[1.3rem] leading-tight text-ink">{selected.title}</p>
              {selected.places && <p className="mt-1 truncate text-[0.9375rem] text-ink/65">{selected.places}</p>}
              <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
                <button
                  type="button"
                  onClick={reopen}
                  className="inline-flex min-h-11 items-center text-sm font-semibold text-teal underline decoration-teal/40 underline-offset-4 hover:decoration-teal"
                >
                  {t('trip.change')}
                </button>
                <Link
                  href={`/tours/${selected.slug}`}
                  target="_blank"
                  className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-ink/70 underline decoration-ink/25 underline-offset-4 hover:text-ink hover:decoration-ink/60"
                >
                  {t('trip.view')}
                  <ArrowUpRight aria-hidden className="size-3.5" />
                </Link>
              </div>
            </div>
          </div>
        )}

        {!selected && !listOpen && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-dashed border-ink/25 px-4 py-3">
            <div>
              <p className="font-semibold text-ink">{t('trip.undecided')}</p>
              <p className="mt-0.5 text-[0.9375rem] text-ink/65">{t('trip.undecidedHint')}</p>
            </div>
            <button
              type="button"
              onClick={reopen}
              className="inline-flex min-h-11 items-center text-sm font-semibold text-teal underline decoration-teal/40 underline-offset-4 hover:decoration-teal"
            >
              {t('trip.label')}
            </button>
          </div>
        )}

        {/* The list stays in the page when folded, so the chosen trip is still sent with the form. */}
        <div hidden={!listOpen}>
          {enhanced && options.length > 5 && (
            <div className="relative mb-3">
              <Search aria-hidden className="pointer-events-none absolute left-3.5 top-1/2 size-[1.125rem] -translate-y-1/2 text-ink/45" />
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
                className={cn(controlClass, 'pl-11')}
              />
              <p className="sr-only" role="status">
                {needle ? t('trip.results', { count: matchCount }) : ''}
              </p>
            </div>
          )}
          {options.length === 0 && <p className="mb-3 text-ink/70">{t('trip.empty')}</p>}
          <div
            id="trip-list"
            role="radiogroup"
            aria-label={t('trip.label')}
            className="max-h-[23rem] overflow-y-auto overscroll-contain rounded-[14px] border border-ink/15 bg-paper"
          >
            <label data-trip-row hidden={needle !== ''} onClick={onRowClick} className={rowClass}>
              <input type="radio" name="tour" value="" checked={slug === ''} onChange={() => pick('')} onKeyDown={onRowKey} onFocus={onRowFocus} className="sr-only" />
              {radioDot}
              <span>
                <span className="block font-semibold text-ink">{t('trip.undecided')}</span>
                <span className="block text-sm text-ink/60">{t('trip.undecidedHint')}</span>
              </span>
            </label>
            {options.map((option) => (
              <label key={option.slug} data-trip-row hidden={!matches(option)} onClick={onRowClick} className={rowClass}>
                <input
                  type="radio"
                  name="tour"
                  value={option.slug}
                  checked={slug === option.slug}
                  onChange={() => pick(option.slug)}
                  onKeyDown={onRowKey}
                  onFocus={onRowFocus}
                  className="sr-only"
                />
                {radioDot}
                <span className="min-w-0">
                  <span className="block font-semibold leading-snug text-ink">{option.title}</span>
                  <span className="block truncate text-sm text-ink/60">
                    {option.line} · {option.duration}
                    {option.places && ` · ${option.places}`}
                  </span>
                </span>
              </label>
            ))}
            {needle !== '' && matchCount === 0 && <p className="px-4 py-5 text-[0.9375rem] text-ink/70">{t('trip.noMatch')}</p>}
          </div>
        </div>
        <FieldNote id="f-tour" error={errors.tour} />
      </fieldset>

      {/* 2. Book or price */}
      <fieldset>
        <legend className={legendClass}>
          <Marker index={2} />
          {t('intent.legend')}
        </legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {INTENTS.map((value) => (
            <label key={value} className={cn(styles.option, 'flex cursor-pointer gap-3.5 rounded-[14px] border border-ink/20 p-4')}>
              <input type="radio" name="intent" value={value} checked={intent === value} onChange={() => setIntent(value)} className="sr-only" />
              <span className="mt-0.5">{radioDot}</span>
              <span>
                <span className="block font-semibold text-ink">{t(`intent.${value}.title`)}</span>
                <span className="mt-1 block text-[0.9375rem] leading-relaxed text-ink/65">{t(`intent.${value}.body`)}</span>
              </span>
            </label>
          ))}
        </div>
        <FieldNote id="f-intent" error={errors.intent} />
      </fieldset>

      {/* 3. When and who */}
      <fieldset>
        <legend className={legendClass}>
          <Marker index={3} />
          {t('dates.legend')}
        </legend>

        {departures.length > 0 && (
          <div key={slug} className="mb-6" role="radiogroup" aria-label={t('departure.legend')}>
            <p className="mb-2 text-[0.9375rem] font-semibold text-ink">{t('departure.legend')}</p>
            <div className="overflow-hidden rounded-[14px] border border-ink/15 bg-paper">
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
                    <span className="block font-semibold text-ink">{option.label}</span>
                    {option.note && <span className="block text-sm text-ink/60">{option.note}</span>}
                  </span>
                  {option.spotsLeft !== null && <span className="shrink-0 text-sm text-ink/60">{t('departure.spots', { count: option.spotsLeft })}</span>}
                </label>
              ))}
              <label className={rowClass}>
                <input type="radio" name="availabilityId" value="" checked={!fixedDeparture} onChange={() => setDeparture('')} className="sr-only" />
                {radioDot}
                <span className="font-semibold text-ink">{t('departure.own')}</span>
              </label>
            </div>
            <FieldNote id="f-availabilityId" error={errors.availabilityId} />
          </div>
        )}

        <div hidden={fixedDeparture}>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label={f('fields.travelStart')} name="travelStart" type="date" min={minDate} max={maxDate} error={errors.travelStart} />
            <Field label={f('fields.travelEnd')} name="travelEnd" type="date" min={minDate} max={maxDate} optional={f('fields.optional')} error={errors.travelEnd} />
          </div>
          <CheckField label={f('fields.datesFlexible')} name="datesFlexible" hint={f('fields.datesFlexibleHint')} className="mt-4" />
        </div>

        <p className="mb-3 mt-7 text-[0.9375rem] font-semibold text-ink">{t('party.legend')}</p>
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

      {/* 4. Style */}
      <fieldset>
        <legend className={legendClass}>
          <Marker index={4} />
          {t('style.legend')}
        </legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <Select label={t('style.travelStyle')} name="travelStyle" defaultValue="" error={errors.travelStyle}>
            <option value="">{t('style.any')}</option>
            {styleChoices.map((value) => (
              <option key={value} value={value}>
                {m(`enums.travelStyle.${value}`)}
              </option>
            ))}
          </Select>
          <Select label={t('style.accommodation')} name="accommodationTier" defaultValue="" error={errors.accommodationTier}>
            <option value="">{t('style.any')}</option>
            {tierChoices.map((value) => (
              <option key={value} value={value}>
                {m(`enums.accommodationTier.${value}`)}
              </option>
            ))}
          </Select>
        </div>
        <TextArea
          label={t('requirements.label')}
          name="requirements"
          rows={4}
          maxLength={3000}
          hint={t('requirements.hint')}
          optional={f('fields.optional')}
          error={errors.requirements}
          className="mt-5"
        />
      </fieldset>

      {/* 5. Contact details */}
      <fieldset>
        <legend className={legendClass}>
          <Marker index={5} />
          {t('person.legend')}
        </legend>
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
      </fieldset>

      <div>
        <p className="flex gap-3 rounded-[10px] border-l-4 border-sun bg-sand px-4 py-3 text-[0.9375rem] leading-relaxed text-ink/85">
          <Check aria-hidden className="mt-0.5 size-[1.125rem] shrink-0 text-teal" />
          {t('note')}
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
          <SubmitButton pending={form.pending} className={paperSubmitClass}>
            {form.pending ? f('sending') : t(`send.${intent}`)}
          </SubmitButton>
          <p className="max-w-[36ch] text-sm leading-relaxed text-ink/60">{f('privacy')}</p>
        </div>
        <Notice state={shown} className="mt-4" />
      </div>
    </form>
  );
}
