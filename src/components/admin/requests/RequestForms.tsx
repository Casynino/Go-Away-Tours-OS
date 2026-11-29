'use client';

import { useEffect, useRef, useState } from 'react';
import { saveRequestLog, updateAssignee, updateBookingStatus, updateInquiryStatus } from '@/app/admin/(panel)/request-actions';
import { FormMessage, SubmitButton, useFormAction } from '@/components/ui/form';
import { CHANNEL_LABELS, LOG_CHANNELS, type RequestKind } from '@/lib/request-status';

type Choice = { value: string; label: string };

const LABEL = 'mb-1.5 block text-sm font-medium text-sand';

function FieldError({ id, error }: { id: string; error?: string }) {
  return error ? <p id={`${id}-error`} className="mt-1.5 text-sm text-danger-soft">{error}</p> : null;
}

export function StatusForm({ kind, id, from, moves }: { kind: RequestKind; id: string; from: string; moves: Choice[] }) {
  const { state, onSubmit, pending } = useFormAction(kind === 'booking' ? updateBookingStatus : updateInquiryStatus);
  const [to, setTo] = useState('');
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);
  // After a saved change the old choice is no longer offered.
  const chosen = moves.some((move) => move.value === to) ? to : '';

  if (moves.length === 0) {
    return (
      <>
        <p className="text-sm text-mist">This request is finished. Its status cannot be changed.</p>
        <FormMessage state={state} className="mt-3" />
      </>
    );
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} className="grid gap-4" noValidate>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="from" value={from} />
      <div>
        <label htmlFor="to" className={LABEL}>Move to</label>
        <select id="to" name="to" className="field" value={chosen} onChange={(e) => setTo(e.target.value)} required>
          <option value="" disabled>Choose a status</option>
          {moves.map((move) => <option key={move.value} value={move.value}>{move.label}</option>)}
        </select>
        <FieldError id="to" error={state.errors?.to} />
      </div>
      {chosen === 'CONFIRMED' && (
        <label className="flex items-start gap-3 text-sm text-sand">
          <input type="checkbox" name="customerAgreed" className="mt-0.5 size-5 shrink-0 accent-sun" />
          The customer has agreed to the trip, dates and price.
        </label>
      )}
      <div>
        <label htmlFor="status-note" className={LABEL}>{chosen === 'CANCELLED' ? 'Why is it cancelled?' : 'Note (optional)'}</label>
        <textarea id="status-note" name="note" rows={2} maxLength={2000} className="field" />
        <FieldError id="status-note" error={state.errors?.note} />
      </div>
      <FormMessage state={state} />
      <SubmitButton pending={pending} className="justify-self-start">Save status</SubmitButton>
    </form>
  );
}

export function AssignForm({ kind, id, assigneeId, people }: { kind: RequestKind; id: string; assigneeId: string | null; people: Choice[] }) {
  const { state, onSubmit, pending } = useFormAction(updateAssignee);
  // The person now assigned may no longer be in the list (deactivated), so keep them visible.
  const known = !assigneeId || people.some((p) => p.value === assigneeId);
  return (
    <form onSubmit={onSubmit} className="grid gap-4">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="kind" value={kind} />
      <div>
        <label htmlFor="assigneeId" className={LABEL}>Assigned to</label>
        <select key={assigneeId ?? 'none'} id="assigneeId" name="assigneeId" className="field" defaultValue={known ? assigneeId ?? '' : ''}>
          <option value="">Nobody</option>
          {people.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
        </select>
        {!known && <p className="mt-1.5 text-sm text-danger-soft">The assigned account is no longer active. Choose someone else.</p>}
      </div>
      <FormMessage state={state} />
      <SubmitButton pending={pending} variant="secondary" className="justify-self-start">Save</SubmitButton>
    </form>
  );
}

export function LogForm({ kind, id }: { kind: RequestKind; id: string }) {
  const { state, onSubmit, pending } = useFormAction(saveRequestLog);
  const [channel, setChannel] = useState<string>('NOTE');
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    if (state.ok && bodyRef.current) bodyRef.current.value = '';
  }, [state]);

  return (
    <form onSubmit={onSubmit} className="mb-6 grid gap-4 border-b hairline pb-6" noValidate>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="kind" value={kind} />
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="channel" className={LABEL}>What was it?</label>
          <select id="channel" name="channel" className="field" value={channel} onChange={(e) => setChannel(e.target.value)}>
            {LOG_CHANNELS.map((c) => <option key={c} value={c}>{CHANNEL_LABELS[c]}</option>)}
          </select>
        </div>
        {channel !== 'NOTE' && (
          <div>
            <label htmlFor="direction" className={LABEL}>Who contacted whom?</label>
            <select id="direction" name="direction" className="field" defaultValue="OUTBOUND">
              <option value="OUTBOUND">We contacted the customer</option>
              <option value="INBOUND">The customer contacted us</option>
            </select>
          </div>
        )}
      </div>
      <div>
        <label htmlFor="body" className={LABEL}>Details</label>
        <textarea ref={bodyRef} id="body" name="body" rows={3} maxLength={4000} className="field" aria-invalid={state.errors?.body ? true : undefined} />
        <FieldError id="body" error={state.errors?.body} />
      </div>
      <FormMessage state={state} />
      <SubmitButton pending={pending} variant="secondary" className="justify-self-start">Add to history</SubmitButton>
    </form>
  );
}
