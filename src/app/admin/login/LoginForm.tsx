'use client';

import { FormMessage, SubmitButton, TextField, useFormAction } from '@/components/ui/form';
import { staffLogin } from './actions';

export function LoginForm() {
  const { state, onSubmit, pending } = useFormAction(staffLogin);
  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <TextField label="Email" name="email" type="email" autoComplete="username" inputMode="email" required error={state.errors?.email} />
      <TextField label="Password" name="password" type="password" autoComplete="current-password" required error={state.errors?.password} />
      <FormMessage state={state} />
      <SubmitButton className="w-full" pending={pending}>Sign in</SubmitButton>
    </form>
  );
}
