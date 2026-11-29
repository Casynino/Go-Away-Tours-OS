'use client';

import { useState } from 'react';
import { removeContent, saveContent, saveTranslation } from '@/app/admin/(panel)/content/actions';
import { FormMessage, SubmitButton, useFormAction } from '@/components/ui/form';
import type { Field, Option } from '@/lib/content/types';
import { cn } from '@/lib/cn';

type Values = Record<string, string | boolean | string[]>;
export type Library = Array<{ src: string; alt: string }>;

type Props = {
  type: string;
  id: string | null;
  parentId: string | null;
  fields: Field[];
  values: Values;
  options: Record<string, Option[]>;
  library: Library;
  canUpload: boolean;
  submitLabel: string;
};

const LABEL = 'mb-1.5 block text-sm font-medium text-sand';
const CHIP = 'flex min-h-11 cursor-pointer items-center gap-2.5 rounded-[10px] border border-mist/20 px-3.5 text-sm text-sand has-[:checked]:border-sun/60 has-[:checked]:bg-sun/10';

function PhotoField({ field, initial, library, canUpload, error }: { field: Field; initial: string; library: Library; canUpload: boolean; error?: string }) {
  const [url, setUrl] = useState(initial);
  const inLibrary = library.some((p) => p.src === url);
  return (
    <div className="flex flex-wrap items-start gap-4">
      {url ? (
        // A small preview in the staff area; the website serves resized copies.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt="" className="h-24 w-36 rounded-[10px] border hairline object-cover" />
      ) : (
        <span className="grid h-24 w-36 place-items-center rounded-[10px] border border-dashed border-mist/30 text-xs text-mist">No photo</span>
      )}
      <div className="min-w-56 flex-1 space-y-2">
        <select id={field.name} name={field.name} className="field" value={url} onChange={(e) => setUrl(e.target.value)} aria-invalid={error ? true : undefined}>
          <option value="">No photo</option>
          {url && !inLibrary && <option value={url}>Uploaded photo</option>}
          {library.map((p) => <option key={p.src} value={p.src}>{p.alt}</option>)}
        </select>
        {canUpload ? (
          <input type="file" name={`${field.name}__file`} accept="image/jpeg,image/png,image/webp,image/avif" aria-label={`Upload: ${field.label}`} className="block w-full text-sm text-mist file:mr-3 file:min-h-10 file:rounded-[10px] file:border-0 file:bg-teal file:px-4 file:text-paper" />
        ) : (
          <p className="text-xs text-mist">Uploading your own photos starts when online photo storage is connected.</p>
        )}
      </div>
    </div>
  );
}

function Control({ field, value, options, library, canUpload, error }: { field: Field; value: Values[string]; options: Option[]; library: Library; canUpload: boolean; error?: string }) {
  const shared = { id: field.name, name: field.name, className: 'field', 'aria-invalid': error ? true : undefined } as const;
  switch (field.kind) {
    case 'long':
    case 'lines':
      return <textarea {...shared} rows={field.name === 'body' ? 16 : field.max && field.max < 600 ? 3 : 5} maxLength={field.max} defaultValue={value as string} />;
    case 'select':
      return (
        <select {...shared} defaultValue={value as string}>
          {!(field.required && value) && <option value="">{field.required ? 'Choose' : 'None'}</option>}
          {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      );
    case 'multi':
      return (
        <div className="flex flex-wrap gap-2">
          {options.map((o) => (
            <label key={o.value} className={CHIP}>
              <input type="checkbox" name={field.name} value={o.value} defaultChecked={(value as string[]).includes(o.value)} className="size-4 accent-sun" />
              {o.label}
            </label>
          ))}
          {options.length === 0 && <p className="text-sm text-mist">Nothing to choose yet.</p>}
        </div>
      );
    case 'image':
      // Redrawn when the stored photo changes, so an upload shows and is not undone by the next save.
      return <PhotoField key={value as string} field={field} initial={value as string} library={library} canUpload={canUpload} error={error} />;
    case 'date':
      return <input {...shared} type="date" defaultValue={value as string} />;
    default:
      return <input {...shared} type="text" inputMode={field.kind === 'int' ? 'numeric' : field.kind === 'money' || field.kind === 'decimal' ? 'decimal' : undefined} maxLength={field.kind === 'text' ? field.max : 20} defaultValue={value as string} />;
  }
}

export function ContentForm({ type, id, parentId, fields, values, options, library, canUpload, submitLabel }: Props) {
  const { state, onSubmit, pending } = useFormAction(saveContent);
  return (
    <form onSubmit={onSubmit} className="panel p-5 sm:p-7" noValidate>
      <input type="hidden" name="__type" value={type} />
      {id && <input type="hidden" name="__id" value={id} />}
      {parentId && <input type="hidden" name="__parent" value={parentId} />}
      <div className="grid gap-5 sm:grid-cols-2">
        {fields.map((field) => {
          const error = state.errors?.[field.name];
          if (field.kind === 'bool') {
            return (
              <label key={field.name} className={cn(CHIP, 'self-end')}>
                <input type="checkbox" name={field.name} defaultChecked={values[field.name] as boolean} className="size-4 accent-sun" />
                {field.label}
              </label>
            );
          }
          const Wrapper = field.kind === 'multi' ? 'fieldset' : 'div';
          return (
            <Wrapper key={field.name} className={cn('min-w-0', field.wide && 'sm:col-span-2')}>
              {field.kind === 'multi' ? <legend className={LABEL}>{field.label}</legend> : <label htmlFor={field.name} className={LABEL}>{field.label}{field.required ? ' *' : ''}</label>}
              <Control field={field} value={values[field.name]} options={options[field.name] ?? field.options ?? []} library={library} canUpload={canUpload} error={error} />
              {error ? <p className="mt-1.5 text-sm text-danger-soft">{error}</p> : field.hint ? <p className="mt-1.5 text-sm text-mist/80">{field.hint}</p> : null}
            </Wrapper>
          );
        })}
      </div>
      <div className="mt-6 flex flex-wrap items-center gap-4">
        <SubmitButton pending={pending}>{submitLabel}</SubmitButton>
        <FormMessage state={state} />
      </div>
    </form>
  );
}

export function DeleteContent({ type, id, parentId, singular }: { type: string; id: string; parentId: string | null; singular: string }) {
  const { state, onSubmit, pending } = useFormAction(removeContent);
  return (
    <details className="mt-6">
      <summary className="inline-flex min-h-11 cursor-pointer items-center text-sm text-danger-soft">Delete this {singular}</summary>
      <form onSubmit={onSubmit} className="mt-2 flex flex-wrap items-center gap-4">
        <input type="hidden" name="__type" value={type} />
        <input type="hidden" name="__id" value={id} />
        {parentId && <input type="hidden" name="__parent" value={parentId} />}
        <p className="text-sm text-mist">It cannot be brought back.</p>
        <SubmitButton pending={pending} variant="danger">Yes, delete</SubmitButton>
        <FormMessage state={state} />
      </form>
    </details>
  );
}

type TranslationRow = { name: string; label: string; english: string; value: string; long: boolean };

export function TranslationForm({ type, id, locale, language, rows, reviewed }: { type: string; id: string; locale: string; language: string; rows: TranslationRow[]; reviewed: boolean }) {
  const { state, onSubmit, pending } = useFormAction(saveTranslation);
  return (
    <form onSubmit={onSubmit} className="panel p-5 sm:p-7">
      <input type="hidden" name="__type" value={type} />
      <input type="hidden" name="__id" value={id} />
      <input type="hidden" name="__locale" value={locale} />
      <div className="grid gap-6">
        {rows.map((row) => (
          <div key={row.name} className="grid gap-3 lg:grid-cols-2">
            <div className="min-w-0">
              <p className={LABEL}>{row.label} in English</p>
              <p className="max-h-60 overflow-y-auto whitespace-pre-wrap break-words rounded-[10px] border hairline px-3.5 py-2.5 text-sm text-mist">{row.english}</p>
            </div>
            <div className="min-w-0">
              <label htmlFor={row.name} className={LABEL}>{row.label} in {language}</label>
              <textarea id={row.name} name={row.name} lang={locale} rows={row.long ? 8 : 2} defaultValue={row.value} className="field" />
            </div>
          </div>
        ))}
      </div>
      <label className={cn(CHIP, 'mt-6')}>
        <input type="checkbox" name="__reviewed" defaultChecked={reviewed} className="size-4 accent-sun" />
        Someone who reads {language} has checked this. Show it to visitors.
      </label>
      <div className="mt-5 flex flex-wrap items-center gap-4">
        <SubmitButton pending={pending}>Save translation</SubmitButton>
        <FormMessage state={state} />
      </div>
    </form>
  );
}
