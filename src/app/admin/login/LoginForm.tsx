'use client';

import { useActionState, useEffect, useRef, useState, useSyncExternalStore, type FormEvent, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';
import { Eye, EyeOff, X } from 'lucide-react';
import { NudgeArrow } from '@/components/site/NudgeArrow';
import { FormMessage, SubmitButton, TextField, useFormAction, type FormState } from '@/components/ui/form';
import { cn } from '@/lib/cn';
import { staffLogin } from './actions';
import styles from './login.module.css';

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

type Login = {
  /** What to show: the answer to the last attempt, whichever way it was sent. */
  shown: FormState;
  /** True when the page came back from a sign-in posted by the browser itself (no script). */
  postedBack: boolean;
  pending: boolean;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  plainAction: (formData: FormData) => void;
};

function useStaffLogin(): Login {
  const { state, onSubmit, pending } = useFormAction(staffLogin);
  // Second handle on the same action, used only when the page has no script: the browser posts the form itself.
  const [plainState, plainAction] = useActionState<FormState, FormData>(staffLogin, {});
  return { shown: hasFeedback(state) ? state : plainState, postedBack: hasFeedback(plainState), pending, onSubmit, plainAction };
}

function PasswordField({ error, canReveal }: { error?: string; canReveal: boolean }) {
  const [visible, setVisible] = useState(false);
  return (
    <div>
      <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-sand">
        Password
      </label>
      <div className={styles.secret}>
        <input
          id="password"
          name="password"
          type={visible ? 'text' : 'password'}
          autoComplete="current-password"
          required
          className="field"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? 'password-error' : undefined}
        />
        {canReveal && (
          <button type="button" className={styles.reveal} onClick={() => setVisible((v) => !v)} aria-label={visible ? 'Hide password' : 'Show password'} aria-pressed={visible}>
            {visible ? <EyeOff className="size-[1.1rem]" aria-hidden /> : <Eye className="size-[1.1rem]" aria-hidden />}
          </button>
        )}
      </div>
      {error && (
        <p id="password-error" className="mt-1.5 text-sm text-danger-soft">
          {error}
        </p>
      )}
    </div>
  );
}

export function LoginForm({ login, canReveal }: { login: Login; canReveal: boolean }) {
  const { shown, pending, onSubmit, plainAction } = login;
  return (
    <form action={plainAction} onSubmit={onSubmit} className={styles.form} noValidate>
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
      <PasswordField error={shown.errors?.password} canReveal={canReveal} />
      <FormMessage state={shown} />
      <SubmitButton variant="link" className={styles.submit} pending={pending}>
        Log in
      </SubmitButton>
    </form>
  );
}

/**
 * The page over the film: the logo and the way back at the top, and the words "Log in" with the nudging
 * double arrow at the foot, over the small line saying who built it. Pressing it opens the form at the foot too (a sheet on a phone, a small card on wider screens),
 * with the film still showing.
 * Focus moves into the form on opening and back to the action on closing; Escape, the cross or a
 * press outside closes it. Without script the action is a plain link to #sign-in, which shows the
 * form through :target, and a failed attempt comes back with the form already open.
 */
export function SignInGate({ logo, exit, help, credit }: { logo: ReactNode; exit: ReactNode; help: ReactNode; credit: ReactNode }) {
  const hydrated = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
  const hashOpen = useSyncExternalStore(subscribeHash, hashIsPanel, () => false);
  const login = useStaffLogin();
  const [wanted, setWanted] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const open = wanted || hashOpen || (login.postedBack && !dismissed);

  const panelRef = useRef<HTMLElement>(null);
  const openerRef = useRef<HTMLAnchorElement>(null);
  const wasOpen = useRef(false);

  useEffect(() => {
    if (open === wasOpen.current) return;
    wasOpen.current = open;
    if (open) panelRef.current?.querySelector<HTMLInputElement>('input[name="email"]')?.focus({ preventScroll: true });
    else openerRef.current?.focus({ preventScroll: true });
  }, [open]);

  function show(event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    setWanted(true);
  }
  function close() {
    setWanted(false);
    setDismissed(true);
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
    <div className={cn(styles.gate, styles.frame)} data-open={open} data-js={hydrated ? '' : undefined} onKeyDown={onKeyDown}>
      <header className={styles.top}>
        {logo}
        {exit}
      </header>

      <div className={styles.foot}>
        <h1 className="sr-only">Staff log in</h1>
        <a ref={openerRef} href={`#${PANEL_ID}`} onClick={show} className={styles.open}>
          Log in
          <NudgeArrow />
        </a>
        {help}
        {credit}
      </div>

      {/* A press anywhere outside the form closes it. Not in the tab order: the cross does the same job. */}
      <a href="#top" onClick={back} className={styles.scrim} tabIndex={-1} aria-hidden />

      <section ref={panelRef} id={PANEL_ID} aria-labelledby="sign-in-title" className={styles.panel} inert={hydrated && !open}>
        <span className={styles.grip} aria-hidden />
        <div className={styles.panelHead}>
          <h2 id="sign-in-title" className={styles.title}>
            Log in
          </h2>
          <a href="#top" onClick={back} className={styles.close} aria-label="Close log in">
            <X className="size-5" aria-hidden />
          </a>
        </div>
        <p className={styles.note}>Use the email and password given to you by your administrator.</p>
        <LoginForm login={login} canReveal={hydrated} />
      </section>
    </div>
  );
}
