'use client';

import { startTransition, useActionState, type FormEvent, type InputHTMLAttributes, type ReactNode } from 'react';
import { useFormStatus } from 'react-dom';
import { CircleAlert, CircleCheck, LoaderCircle } from 'lucide-react';
import { Button } from './Button';
import { cn } from '@/lib/cn';

/** What every form action returns. */
export type FormState = { ok?: boolean; message?: string; errors?: Record<string, string>; values?: Record<string, string> };

type Action = (prev: FormState, formData: FormData) => Promise<FormState>;

/**
 * Runs a server action from a form without React clearing the fields afterwards,
 * so a person who made one mistake does not have to type everything again.
 * Use: <form onSubmit={form.onSubmit}> … <SubmitButton pending={form.pending}>
 */
export function useFormAction(action: Action) {
  const [state, dispatch, pending] = useActionState<FormState, FormData>(action, {});
  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => dispatch(formData));
  }
  return { state, onSubmit, pending };
}

type FieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  name: string;
  hint?: string;
  error?: string;
};

export function TextField({ label, name, hint, error, className, id, ...rest }: FieldProps) {
  const fieldId = id ?? name;
  const describedBy = error ? `${fieldId}-error` : hint ? `${fieldId}-hint` : undefined;
  return (
    <div className={className}>
      <label htmlFor={fieldId} className="mb-1.5 block text-sm font-medium text-sand">
        {label}
      </label>
      <input id={fieldId} name={name} className="field" aria-invalid={error ? true : undefined} aria-describedby={describedBy} {...rest} />
      {error ? (
        <p id={`${fieldId}-error`} className="mt-1.5 text-sm text-danger-soft">
          {error}
        </p>
      ) : hint ? (
        <p id={`${fieldId}-hint`} className="mt-1.5 text-sm text-mist/80">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function SubmitButton({ children, className, variant, size, pending: pendingProp }: { children: ReactNode; pending?: boolean; className?: string; variant?: 'primary' | 'secondary' | 'danger' | 'ghost' | 'link'; size?: 'md' | 'sm' }) {
  const status = useFormStatus();
  const pending = pendingProp ?? status.pending;
  return (
    <Button type="submit" disabled={pending} aria-busy={pending} className={className} variant={variant} size={size}>
      {pending && <LoaderCircle className="size-4 animate-spin" aria-hidden />}
      {children}
    </Button>
  );
}

export function FormMessage({ state, className }: { state: FormState; className?: string }) {
  if (!state.message) return null;
  const Icon = state.ok ? CircleCheck : CircleAlert;
  return (
    <p
      role={state.ok ? 'status' : 'alert'}
      className={cn('flex items-start gap-2 text-sm', state.ok ? 'text-success' : 'text-danger-soft', className)}
    >
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      {state.message}
    </p>
  );
}
