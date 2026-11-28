'use client';

import { useActionState, useEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { buttonClass } from '@/components/ui/Button';
import { FormMessage, SubmitButton, TextField, useFormAction, type FormState } from '@/components/ui/form';
import { staffLogin } from './actions';

const PANEL_ID = 'sign-in';

const noop = () => () => {};
function subscribeHash(onChange: () => void) {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
}
const hashIsPanel = () => window.location.hash === `#${PANEL_ID}`;

function hasFeedback(state: FormState) {
  return Boolean(state.message || (state.errors && Object.keys(state.errors).length > 0));
}

export function LoginForm() {
  const { state, onSubmit, pending } = useFormAction(staffLogin);
  // Second handle on the same action, used only when the page has no script: the browser posts the form itself.
  const [plainState, plainAction] = useActionState<FormState, FormData>(staffLogin, {});
  const shown = hasFeedback(state) ? state : plainState;

  return (
    <form action={plainAction} onSubmit={onSubmit} className="space-y-4" noValidate>
      <TextField
        label="Email"
        name="email"
        type="email"
        autoComplete="username"
        inputMode="email"
        required
        defaultValue={shown.values?.email}
        error={shown.errors?.email}
      />
      <TextField label="Password" name="password" type="password" autoComplete="current-password" required error={shown.errors?.password} />
      <FormMessage state={shown} />
      <SubmitButton className="w-full" pending={pending}>
        Sign in
      </SubmitButton>
    </form>
  );
}

/**
 * The office door. Closed, it is the logo, a welcome and one "Sign in" action over the scene.
 * Opened, the welcome gives way to the form in the same place (a bottom sheet on phones).
 * Focus moves into the form on opening and back to the action on closing; Escape or "Back" closes.
 * Without script the action is a plain link to #sign-in, which shows the form through :target.
 */
export function SignInDoor({ logo }: { logo: ReactNode }) {
  const hydrated = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
  const hashOpen = useSyncExternalStore(subscribeHash, hashIsPanel, () => false);
  const [wanted, setWanted] = useState(false);
  const open = wanted || hashOpen;

  const panelRef = useRef<HTMLElement>(null);
  const openerRef = useRef<HTMLAnchorElement>(null);
  const wasOpen = useRef(false);

  useEffect(() => {
    if (open === wasOpen.current) return;
    wasOpen.current = open;
    if (open) panelRef.current?.querySelector<HTMLInputElement>('input[name="email"]')?.focus();
    else openerRef.current?.focus();
  }, [open]);

  function show(event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    setWanted(true);
  }
  function close() {
    setWanted(false);
    if (hashIsPanel()) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    }
  }
  function back(event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    close();
  }
  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape' && open) {
      event.stopPropagation();
      close();
    }
  }

  return (
    <div
      className="door mx-auto flex w-full max-w-2xl flex-col items-center text-center"
      data-open={open}
      data-js={hydrated ? '' : undefined}
      onKeyDown={onKeyDown}
    >
      {logo}

      <div className="door-stack mt-4 w-full sm:mt-6">
        <div className="door-intro flex flex-col items-center" inert={hydrated && open}>
          <p className="font-script text-[1.9rem] leading-none text-sun sm:text-4xl">Karibu tena</p>
          <h1 className="mt-3 max-w-[19ch] text-[clamp(2.05rem,4.6vw,3.25rem)] leading-[1.04] text-paper [text-shadow:0_1px_24px_rgb(3_26_26/0.55)]">
            The office behind every journey.
          </h1>
          <a ref={openerRef} href={`#${PANEL_ID}`} onClick={show} className={buttonClass('primary', 'md', 'group mt-6 min-w-40')}>
            Sign in
            <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-0.5" aria-hidden />
          </a>
        </div>

        <section
          ref={panelRef}
          id={PANEL_ID}
          aria-labelledby="sign-in-title"
          className="door-panel panel w-full justify-self-center p-7 text-left sm:max-w-[26rem] sm:p-8"
          inert={hydrated && !open}
        >
          <span className="door-grip" aria-hidden />
          <a
            href="#top"
            onClick={back}
            className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-[10px] px-2 text-sm font-medium text-mist transition-colors hover:text-paper"
          >
            <ArrowLeft className="size-4" aria-hidden />
            Back
          </a>
          <h2 id="sign-in-title" className="mt-1 text-3xl text-paper">
            Sign in
          </h2>
          <p className="mb-6 mt-2 text-sm text-mist">Use the email and password given to you by your administrator.</p>
          <LoginForm />
        </section>
      </div>
    </div>
  );
}
