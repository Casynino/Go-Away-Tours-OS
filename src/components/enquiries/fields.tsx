'use client';

// Form controls for the public enquiry forms, made for the ivory sheets: tall, soft-cornered fields that are
// comfortable under a thumb. The shared TextField is styled for night panels; these are the same idea on paper.
// Usage: <Field label="Full name" name="fullName" autoComplete="name" error={form.state.errors?.fullName} />

import { useRef, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { Check, ChevronDown, CircleAlert, CircleCheck, Info, Minus, Plus } from 'lucide-react';
import type { FormState } from '@/components/ui/form';
import { cn } from '@/lib/cn';
import styles from './enquiries.module.css';

export const controlClass = cn(
  // The site is declared dark to the browser; native date pickers and menus on these ivory fields must be light.
  'block w-full min-h-[3.25rem] rounded-[14px] border border-ink/14 bg-sand/40 px-4 py-3 text-[1rem] leading-snug text-ink [color-scheme:light]',
  'placeholder:text-ink/40 transition-[border-color,box-shadow,background-color] duration-150',
  'hover:border-ink/30 focus:border-teal focus:bg-paper focus:outline-none focus:ring-[3px] focus:ring-teal/15',
  'aria-[invalid=true]:border-ember aria-[invalid=true]:bg-ember/5',
);

const labelClass = 'mb-2 flex items-baseline justify-between gap-3 text-[0.9375rem] font-semibold leading-snug text-ink';

/** A soft grouped panel for rows that belong together (the two traveller counters, a tick row). */
export const groupClass = 'rounded-[18px] border border-ink/10 bg-sand/45';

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
        {optional && <span className="shrink-0 text-[0.8125rem] font-normal text-ink/50">{optional}</span>}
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
      <p id={`${id}-error`} className={cn('mt-2 flex items-start gap-1.5 text-sm font-medium leading-snug', styles.error)}>
        <CircleAlert aria-hidden className="mt-px size-4 shrink-0" />
        {error}
      </p>
    );
  }
  if (hint) {
    return (
      <p id={`${id}-hint`} className="mt-2 text-sm leading-snug text-ink/60">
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

export function TextArea({ label, name, hint, error, optional, className, id, rows = 5, ...rest }: TextAreaProps) {
  const fieldId = id ?? `f-${name}`;
  return (
    <Wrap id={fieldId} label={label} hint={hint} error={error} optional={optional} className={className}>
      <textarea
        id={fieldId}
        name={name}
        rows={rows}
        className={cn(controlClass, 'resize-y leading-relaxed')}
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
          className={cn(controlClass, 'appearance-none pr-11')}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(fieldId, hint, error)}
          {...rest}
        >
          {children}
        </select>
        <ChevronDown aria-hidden className="pointer-events-none absolute right-4 top-1/2 size-4 -translate-y-1/2 text-ink/55" />
      </div>
    </Wrap>
  );
}

type CheckProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & { label: string; name: string; hint?: string };

export function CheckField({ label, name, hint, className, id, ...rest }: CheckProps) {
  const fieldId = id ?? `f-${name}`;
  return (
    <label
      htmlFor={fieldId}
      className={cn(
        groupClass,
        'flex min-h-[3.25rem] cursor-pointer items-center gap-3.5 px-4 py-3 transition-colors has-[:checked]:border-teal/60 has-[:checked]:bg-teal/[0.07]',
        className,
      )}
    >
      <span className="relative grid size-[1.375rem] shrink-0 place-items-center">
        <input
          id={fieldId}
          name={name}
          type="checkbox"
          className="peer absolute inset-0 size-full cursor-pointer appearance-none rounded-[7px] border-[1.5px] border-ink/30 bg-paper transition-colors checked:border-teal checked:bg-teal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal"
          {...rest}
        />
        <Check aria-hidden strokeWidth={3} className="pointer-events-none relative size-3.5 scale-50 text-paper opacity-0 transition-[opacity,transform] duration-200 peer-checked:scale-100 peer-checked:opacity-100" />
      </span>
      <span className="min-w-0">
        <span className="block font-semibold leading-snug text-ink">{label}</span>
        {hint && <span className="mt-0.5 block text-sm leading-snug text-ink/60">{hint}</span>}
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
    'relative grid size-10 shrink-0 place-items-center rounded-full border border-ink/15 bg-paper text-ink transition-colors after:absolute after:-inset-0.5 hover:border-teal hover:text-teal active:bg-teal/10';

  return (
    <div className={cn('px-4 py-3', className)}>
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <label htmlFor={fieldId} className="block font-semibold leading-snug text-ink">
            {label}
          </label>
          {hint && !error && (
            <p id={`${fieldId}-hint`} className="mt-0.5 text-[0.8125rem] leading-snug text-ink/60">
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
            className="h-11 w-12 rounded-[10px] bg-transparent text-center text-[1.125rem] font-semibold tabular-nums text-ink [appearance:textfield] [color-scheme:light] focus:bg-paper focus:outline-none focus:ring-[3px] focus:ring-teal/20 aria-[invalid=true]:text-ember [&::-webkit-inner-spin-button]:appearance-none"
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

/** The result line of a form, readable on paper. Shows nothing until there is a message. */
export function Notice({ state, className }: { state: FormState; className?: string }) {
  if (!state.message) return null;
  const Icon = state.ok ? CircleCheck : CircleAlert;
  return (
    <p
      role={state.ok ? 'status' : 'alert'}
      className={cn(
        'flex items-start gap-2.5 rounded-[14px] px-4 py-3 text-[0.9375rem] font-medium leading-snug',
        state.ok ? cn(styles.success, 'bg-teal/[0.08]') : cn(styles.error, 'bg-ember/[0.08]'),
        className,
      )}
    >
      <Icon className="mt-px size-[1.125rem] shrink-0" aria-hidden />
      {state.message}
    </p>
  );
}

/** Submit button for a paper surface (the shared button is tuned for night): a teal pill, one height everywhere. */
export const paperSubmitClass = '!rounded-full !bg-teal !text-paper hover:!bg-forest active:!bg-deep !min-h-12 !px-7';

/** The quiet "this is only a request" line that closes every form. */
export function PlainNote({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cn('flex gap-2.5 rounded-[14px] bg-sand/70 px-4 py-3 text-[0.9375rem] leading-relaxed text-ink/80', className)}>
      <Info aria-hidden className="mt-[0.2rem] size-4 shrink-0 text-teal" />
      <span>{children}</span>
    </p>
  );
}
