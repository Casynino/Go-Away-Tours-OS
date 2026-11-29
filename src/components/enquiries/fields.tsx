'use client';

// Form controls for the public enquiry forms. Everything sits on the dark world inside a small `glass` panel,
// so these are the shared `field` look (src/components/ui/form.tsx) with the pieces that file does not have:
// a textarea, a select, a tick row, a stepper, and the small notes under a form.
// Usage: <Field label="Full name" name="fullName" autoComplete="name" error={form.state.errors?.fullName} />

import { useRef, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { Check, ChevronDown, CircleAlert, CircleCheck, Info, Minus, Plus } from 'lucide-react';
import type { FormState } from '@/components/ui/form';
import { cn } from '@/lib/cn';

/** The shared dark control. */
export const controlClass = 'field';

/** The small label above a control, and above a group of choices. */
export const labelClass = 'mb-1.5 flex items-baseline justify-between gap-3 text-[0.8125rem] font-medium leading-snug text-sand';

/** A quiet box for rows that belong together (the two traveller counters, a list of departures). */
export const groupClass = 'rounded-[10px] border border-white/10 bg-night/35';

/** A slim choice chip; pair it with `styles.pick` so the ticked one turns sun. */
export const chipClass =
  'relative inline-flex h-8 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[8px] border border-white/15 px-3 text-[0.8125rem] font-medium leading-none text-sand after:absolute after:-inset-y-1.5 after:inset-x-0';

/** The primary button of a form: small and plain, the same as the buttons on the home page. */
export const submitClass = '';

/** A quiet text action (Change, See the itinerary). */
export const quietLinkClass =
  'inline-flex min-h-10 items-center gap-1.5 text-[0.8125rem] font-semibold text-paper underline decoration-paper/35 underline-offset-[5px] transition-colors hover:decoration-sun';

type Extras = { label: string; name: string; hint?: string; error?: string; optional?: string };

function Wrap({
  id,
  label,
  hint,
  error,
  optional,
  className,
  children,
}: Omit<Extras, 'name'> & { id: string; className?: string; children: ReactNode }) {
  return (
    <div className={className}>
      <label htmlFor={id} className={labelClass}>
        <span>{label}</span>
        {optional && <span className="shrink-0 text-xs font-normal text-mist/70">{optional}</span>}
      </label>
      {children}
      <FieldNote id={id} hint={hint} error={error} />
    </div>
  );
}

/** The hint under a control, replaced by the error when there is one. */
export function FieldNote({ id, hint, error }: { id: string; hint?: string; error?: string }) {
  if (error) {
    return (
      <p id={`${id}-error`} className="mt-1.5 flex items-start gap-1.5 text-[0.8125rem] font-medium leading-snug text-danger-soft">
        <CircleAlert aria-hidden className="mt-0.5 size-3.5 shrink-0" />
        {error}
      </p>
    );
  }
  if (hint) {
    return (
      <p id={`${id}-hint`} className="mt-1.5 text-[0.8125rem] leading-snug text-mist/80">
        {hint}
      </p>
    );
  }
  return null;
}

function describedBy(id: string, hint?: string, error?: string) {
  return error ? `${id}-error` : hint ? `${id}-hint` : undefined;
}

type FieldProps = InputHTMLAttributes<HTMLInputElement> & Extras;

export function Field({ label, name, hint, error, optional, className, id, ...rest }: FieldProps) {
  const fieldId = id ?? `f-${name}`;
  return (
    <Wrap id={fieldId} label={label} hint={hint} error={error} optional={optional} className={className}>
      <input
        id={fieldId}
        name={name}
        className={controlClass}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(fieldId, hint, error)}
        {...rest}
      />
    </Wrap>
  );
}

type TextAreaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & Extras;

export function TextArea({ label, name, hint, error, optional, className, id, rows = 4, ...rest }: TextAreaProps) {
  const fieldId = id ?? `f-${name}`;
  return (
    <Wrap id={fieldId} label={label} hint={hint} error={error} optional={optional} className={className}>
      <textarea
        id={fieldId}
        name={name}
        rows={rows}
        className={cn(controlClass, 'block resize-y leading-relaxed')}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(fieldId, hint, error)}
        {...rest}
      />
    </Wrap>
  );
}

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & Extras;

export function Select({ label, name, hint, error, optional, className, id, children, ...rest }: SelectProps) {
  const fieldId = id ?? `f-${name}`;
  return (
    <Wrap id={fieldId} label={label} hint={hint} error={error} optional={optional} className={className}>
      <div className="relative">
        <select
          id={fieldId}
          name={name}
          className={cn(controlClass, 'appearance-none pr-9')}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(fieldId, hint, error)}
          {...rest}
        >
          {children}
        </select>
        <ChevronDown aria-hidden className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-mist" />
      </div>
    </Wrap>
  );
}

type CheckProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & { label: string; name: string; hint?: string };

/** One tick row: a small square box, the label and a quiet hint. */
export function CheckField({ label, name, hint, className, id, ...rest }: CheckProps) {
  const fieldId = id ?? `f-${name}`;
  return (
    <label htmlFor={fieldId} className={cn('flex min-h-11 cursor-pointer items-center gap-3', className)}>
      <span className="relative grid size-5 shrink-0 place-items-center">
        <input
          id={fieldId}
          name={name}
          type="checkbox"
          className="peer absolute inset-0 size-full cursor-pointer appearance-none rounded-[5px] border border-white/30 bg-night/60 transition-colors checked:border-sun checked:bg-sun hover:border-white/50"
          {...rest}
        />
        <Check aria-hidden strokeWidth={3} className="pointer-events-none relative size-3.5 text-night opacity-0 transition-opacity duration-150 peer-checked:opacity-100" />
      </span>
      <span className="min-w-0">
        <span className="block text-[0.875rem] font-medium leading-snug text-paper">{label}</span>
        {hint && <span className="mt-0.5 block text-[0.8125rem] leading-snug text-mist/80">{hint}</span>}
      </span>
    </label>
  );
}

type CounterProps = Extras & { min: number; max: number; defaultValue: number; fewerLabel: string; moreLabel: string; className?: string };

/**
 * A number with minus and plus buttons, laid out as one row: the label on the left, the stepper on the right.
 * Put two of them in a `groupClass` box with a divider. Without JavaScript it is still a plain number field.
 */
export function Counter({ label, name, hint, error, min, max, defaultValue, fewerLabel, moreLabel, className }: CounterProps) {
  const ref = useRef<HTMLInputElement>(null);
  const fieldId = `f-${name}`;

  function nudge(by: number) {
    const input = ref.current;
    if (!input) return;
    const current = Number.parseInt(input.value, 10);
    const next = Math.min(max, Math.max(min, (Number.isNaN(current) ? defaultValue : current) + by));
    input.value = String(next);
    // Lets the form's change handler (the live summary) see the new number.
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }

  const button =
    'relative grid size-9 shrink-0 place-items-center rounded-[8px] border border-white/15 text-sand transition-colors after:absolute after:-inset-1 hover:border-sun hover:text-sun active:bg-sun/10';

  return (
    <div className={cn('px-3.5 py-2', className)}>
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <label htmlFor={fieldId} className="block text-[0.875rem] font-medium leading-snug text-paper">
            {label}
          </label>
          {hint && !error && (
            <p id={`${fieldId}-hint`} className="mt-0.5 text-xs leading-snug text-mist/80">
              {hint}
            </p>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <button type="button" className={button} onClick={() => nudge(-1)} aria-label={`${label}: ${fewerLabel}`}>
            <Minus aria-hidden className="size-4" />
          </button>
          <input
            ref={ref}
            id={fieldId}
            name={name}
            type="number"
            inputMode="numeric"
            min={min}
            max={max}
            step={1}
            defaultValue={defaultValue}
            className="h-9 w-11 rounded-[8px] bg-transparent text-center text-base font-semibold tabular-nums text-paper [appearance:textfield] focus:bg-night/60 focus:outline-none focus:ring-2 focus:ring-sun/40 aria-[invalid=true]:text-danger-soft [&::-webkit-inner-spin-button]:appearance-none"
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy(fieldId, hint, error)}
          />
          <button type="button" className={button} onClick={() => nudge(1)} aria-label={`${label}: ${moreLabel}`}>
            <Plus aria-hidden className="size-4" />
          </button>
        </div>
      </div>
      {error && <FieldNote id={fieldId} error={error} />}
    </div>
  );
}

/** The result line of a form. Shows nothing until there is a message. */
export function Notice({ state, className }: { state: FormState; className?: string }) {
  if (!state.message) return null;
  const Icon = state.ok ? CircleCheck : CircleAlert;
  return (
    <p
      role={state.ok ? 'status' : 'alert'}
      className={cn(
        'flex items-start gap-2 rounded-[10px] border px-3 py-2.5 text-[0.875rem] font-medium leading-snug',
        state.ok ? 'border-success/30 bg-success/10 text-success' : 'border-danger/35 bg-danger/10 text-danger-soft',
        className,
      )}
    >
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      {state.message}
    </p>
  );
}

/** The quiet "this is only a request" line that closes every form. */
export function PlainNote({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cn('flex gap-2 text-[0.8125rem] leading-relaxed text-mist', className)}>
      <Info aria-hidden className="mt-[0.2rem] size-3.5 shrink-0 text-sun" />
      <span>{children}</span>
    </p>
  );
}
