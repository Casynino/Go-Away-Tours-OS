'use client';

import { useState, type ReactNode, type SelectHTMLAttributes } from 'react';
import { addBooking } from '@/app/admin/(panel)/request-actions';
import { FormMessage, SubmitButton, TextField, useFormAction } from '@/components/ui/form';

type Choice = { value: string; label: string };
type Trip = Choice & { departures: Choice[] };

const LABEL = 'mb-1.5 block text-sm font-medium text-sand';

function SelectField({ label, name, error, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement> & { label: string; name: string; error?: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <label htmlFor={name} className={LABEL}>{label}</label>
      <select id={name} name={name} className="field" aria-invalid={error ? true : undefined} {...rest}>{children}</select>
      {error && <p className="mt-1.5 text-sm text-danger-soft">{error}</p>}
    </div>
  );
}

export function ManualBookingForm({ requestKey, today, locales, trips }: { requestKey: string; today: string; locales: Choice[]; trips: Trip[] }) {
  const { state, onSubmit, pending } = useFormAction(addBooking);
  const [tripId, setTripId] = useState('');
  const [departure, setDeparture] = useState('');
  const departures = trips.find((t) => t.value === tripId)?.departures ?? [];
  const errors = state.errors ?? {};

  return (
    <form onSubmit={onSubmit} className="panel grid gap-5 p-5 sm:grid-cols-2 sm:p-7" noValidate>
      <input type="hidden" name="requestKey" value={requestKey} />

      <SelectField label="How did they reach you?" name="channel" defaultValue="WHATSAPP">
        <option value="WHATSAPP">WhatsApp</option>
        <option value="PHONE">Phone call</option>
        <option value="IN_PERSON">In person</option>
        <option value="EMAIL">Email</option>
      </SelectField>
      <SelectField label="What do they want?" name="kind" defaultValue="QUOTATION_REQUEST">
        <option value="QUOTATION_REQUEST">A price</option>
        <option value="BOOKING_REQUEST">To book</option>
      </SelectField>

      <TextField label="Customer name" name="fullName" autoComplete="off" error={errors.fullName} />
      <TextField label="Phone / WhatsApp" name="phone" type="tel" autoComplete="off" placeholder="+255 …" hint="Start with + and the country code, so the WhatsApp button works." error={errors.phone} />
      <TextField label="Email (optional if there is a phone)" name="email" type="email" autoComplete="off" error={errors.email} />
      <TextField label="Country (optional)" name="country" autoComplete="off" error={errors.country} />

      <SelectField
        label="Trip"
        name="packageId"
        value={tripId}
        onChange={(e) => {
          setTripId(e.target.value);
          setDeparture('');
        }}
        error={errors.packageId}
      >
        <option value="" disabled>Choose a trip</option>
        {trips.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
      </SelectField>
      {departures.length > 0 ? (
        <SelectField label="Set departure (optional)" name="availabilityId" value={departure} onChange={(e) => setDeparture(e.target.value)} error={errors.availabilityId}>
          <option value="">Own dates</option>
          {departures.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
        </SelectField>
      ) : (
        <input type="hidden" name="availabilityId" value="" />
      )}

      {!departure && (
        <>
          <TextField label="Travel from (if known)" name="travelStart" type="date" min={today} error={errors.travelStart} />
          <TextField label="Travel to (if known)" name="travelEnd" type="date" min={today} error={errors.travelEnd} />
        </>
      )}
      <TextField label="Adults" name="adults" inputMode="numeric" defaultValue="2" error={errors.adults} />
      <TextField label="Children" name="children" inputMode="numeric" defaultValue="0" error={errors.children} />
      <SelectField label="Their language" name="locale" defaultValue="en">
        {locales.map((l) => <option key={l.value} value={l.value}>{l.label}</option>)}
      </SelectField>

      <div className="sm:col-span-2">
        <label htmlFor="requirements" className={LABEL}>What they asked for (optional)</label>
        <textarea id="requirements" name="requirements" rows={4} maxLength={3000} className="field" />
      </div>
      <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
        <SubmitButton pending={pending}>Add booking</SubmitButton>
        <FormMessage state={state} />
      </div>
    </form>
  );
}
