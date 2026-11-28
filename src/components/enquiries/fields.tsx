'use client';

// Paper-toned form controls for the public enquiry forms. The shared TextField is styled for night panels;
// these are the same idea for forms that sit on a paper or sand section.
// Usage: <Field label="Full name" name="fullName" autoComplete="name" error={form.state.errors?.fullName} />

import { useRef, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { CircleAlert, CircleCheck, Minus, Plus } from 'lucide-react';
import type { FormState } from '@/components/ui/form';
import { cn } from '@/lib/cn';
import styles from './enquiries.module.css';

export const controlClass = cn(
  'block w-full min-h-12 rounded-[10px] border border-ink/20 bg-sand/45 px-3.5 py-2.5 text-[1rem] text-ink',
  'placeholder:text-ink/40 transition-[border-color,box-shadow,background-color] duration-150',
  'hover:border-ink/40 focus:border-teal focus:bg-paper focus:outline-none focus:ring-[3px] focus:ring-teal/20',
  'aria-[invalid=true]:border-ember',
);

const labelClass = 'mb-1.5 flex items-baseline justify-between gap-3 text-[0.9375rem] font-semibold text-ink';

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
        {optional && <span className="text-[0.8125rem] font-normal text-ink/55">{optional}</span>}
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
      <p id={`${id}-error`} className={cn('mt-1.5 text-sm font-medium', styles.error)}>
        {error}
      </p>
    );
  }
  if (hint) {
    return (
      <p id={`${id}-hint`} className="mt-1.5 text-sm text-ink/60">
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
      <select
        id={fieldId}
        name={name}
        className={cn(controlClass, 'appearance-auto pr-2')}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(fieldId, hint, error)}
        {...rest}
      >
        {children}
      </select>
    </Wrap>
  );
}

type CheckProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & { label: string; name: string; hint?: string };

export function CheckField({ label, name, hint, className, id, ...rest }: CheckProps) {
  const fieldId = id ?? `f-${name}`;
  return (
    <label htmlFor={fieldId} className={cn('flex min-h-11 cursor-pointer items-start gap-3 py-1.5', className)}>
      <input id={fieldId} name={name} type="checkbox" className="mt-0.5 size-5 shrink-0 accent-teal" {...rest} />
      <span>
        <span className="block font-semibold text-ink">{label}</span>
        {hint && <span className="mt-0.5 block text-sm text-ink/60">{hint}</span>}
      </span>
    </label>
  );
}

type CounterProps = Extras & { min: number; max: number; defaultValue: number; fewerLabel: string; moreLabel: string; className?: string };

/** A number with minus and plus buttons. Without JavaScript it is still a plain number field. */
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
    'grid size-12 shrink-0 place-items-center rounded-[10px] border border-ink/20 text-ink transition-colors hover:border-teal hover:bg-teal/10 active:bg-teal/15';

  return (
    <div className={className}>
      <label htmlFor={fieldId} className={labelClass}>
        {label}
      </label>
      <div className="flex items-center gap-2">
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
          className={cn(controlClass, 'w-20 px-2 text-center font-semibold tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none')}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(fieldId, hint, error)}
        />
        <button type="button" className={button} onClick={() => nudge(1)} aria-label={`${label}: ${moreLabel}`}>
          <Plus aria-hidden className="size-4" />
        </button>
      </div>
      <FieldNote id={fieldId} hint={hint} error={error} />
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
      className={cn('flex items-start gap-2 text-[0.9375rem] font-medium', state.ok ? styles.success : styles.error, className)}
    >
      <Icon className="mt-0.5 size-[1.125rem] shrink-0" aria-hidden />
      {state.message}
    </p>
  );
}

/** Submit button colours for a paper surface (the shared button is tuned for night). */
export const paperSubmitClass = '!bg-teal !text-paper hover:!bg-forest active:!bg-deep !min-h-12 !px-6';
