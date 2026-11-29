import 'server-only';
import { Prisma } from '@prisma/client';
import { db } from '@/lib/db';
import { can } from '@/lib/permissions';
import type { Actor } from '@/lib/requests';
import { ENTITIES } from './entities';
import type { Entity, Field, Option } from './types';

// Reads a submitted form against the entity's field list, applies the business rules and saves. Only the
// listed fields are ever written, so a crafted form cannot set anything else.

type Row = Record<string, unknown> & { id: string };
type Delegate = {
  findUnique(args: object): Promise<Row | null>;
  findMany(args: object): Promise<Row[]>;
  count(args: object): Promise<number>;
  create(args: object): Promise<Row>;
  update(args: object): Promise<Row>;
  delete(args: object): Promise<Row>;
};
type Client = Prisma.TransactionClient | typeof db;

export const delegate = (entity: Entity, client: Client = db) => (client as unknown as Record<string, Delegate>)[entity.model];

export type SaveResult = { ok: boolean; message: string; errors?: Record<string, string>; id?: string };

class Refused extends Error {
  constructor(message: string, readonly field?: string) {
    super(message);
  }
}

export function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

/** The choices of every select that is filled from the database. */
export async function loadOptions(entity: Entity): Promise<Record<string, Option[]>> {
  const result: Record<string, Option[]> = {};
  for (const field of entity.fields) {
    if (!field.source) continue;
    if (field.source === 'categories') {
      const rows = await db.tourCategory.findMany({ orderBy: { name: 'asc' }, select: { id: true, name: true } });
      result[field.name] = rows.map((r) => ({ value: r.id, label: r.name }));
    } else if (field.source === 'trips') {
      const rows = await db.tourPackage.findMany({ orderBy: { title: 'asc' }, select: { id: true, title: true } });
      result[field.name] = rows.map((r) => ({ value: r.id, label: r.title }));
    } else {
      const rows = await db.destination.findMany({ orderBy: { name: 'asc' }, select: { id: true, name: true } });
      result[field.name] = rows.map((r) => ({ value: r.id, label: r.name }));
    }
  }
  return result;
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;
/** A picture already on this site, or one in our online storage. Nothing from other websites. */
export function isAllowedImage(url: string) {
  if (/^\/media\/[\w./-]+$/.test(url) && !url.includes('..')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' && parsed.hostname.endsWith('.public.blob.vercel-storage.com');
  } catch {
    return false;
  }
}

function readField(field: Field, formData: FormData, allowed: Option[] | undefined): { value?: unknown; error?: string } {
  if (field.kind === 'bool') return { value: formData.get(field.name) === 'on' };
  if (field.kind === 'multi') {
    const values = [...new Set(formData.getAll(field.name).map(String))];
    const known = new Set((allowed ?? []).map((o) => o.value));
    return values.every((v) => known.has(v)) ? { value: values } : { error: 'Choose from the list' };
  }
  const raw = formData.get(field.name);
  const text = typeof raw === 'string' ? raw.replace(/\r\n/g, '\n').trim() : '';
  if (!text) {
    if (field.required) return { error: 'This is needed' };
    return { value: field.kind === 'lines' ? [] : field.name === 'sortOrder' ? 0 : null };
  }
  switch (field.kind) {
    case 'lines': {
      const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
      return lines.length <= 60 && lines.every((l) => l.length <= 300) ? { value: lines } : { error: 'Up to 60 lines of 300 characters' };
    }
    case 'int': {
      const value = /^\d{1,6}$/.test(text) ? Number(text) : NaN;
      return value >= (field.min ?? 0) && value <= (field.max ?? 999999) ? { value } : { error: `A whole number from ${field.min ?? 0} to ${field.max ?? 999999}` };
    }
    case 'decimal': {
      const value = /^-?\d{1,3}(\.\d{1,8})?$/.test(text) ? Number(text) : NaN;
      return value >= (field.min ?? -180) && value <= (field.max ?? 180) ? { value } : { error: `A number from ${field.min} to ${field.max}` };
    }
    case 'money': {
      const plain = text.replace(/[,\s](?=\d{3}\b)/g, '');
      return /^\d{1,10}(\.\d{1,2})?$/.test(plain) && Number(plain) > 0 ? { value: plain } : { error: 'A price above zero, with a dot for decimals' };
    }
    case 'date': {
      const date = new Date(`${text}T00:00:00Z`);
      return DAY.test(text) && !Number.isNaN(date.getTime()) && date.toISOString().startsWith(text) ? { value: date } : { error: 'Enter a valid date' };
    }
    case 'select':
      return (allowed ?? []).some((o) => o.value === text) ? { value: text } : { error: 'Choose from the list' };
    case 'image':
      return isAllowedImage(text) ? { value: text } : { error: 'Choose a photo from the list or upload one' };
    default:
      return text.length <= (field.max ?? 200) ? { value: text } : { error: `Keep it under ${field.max ?? 200} characters` };
  }
}

type Data = Record<string, unknown>;

/** Rules that need more than one field, or other records. Throws Refused with what to tell the person. */
async function applyRules(tx: Prisma.TransactionClient, entity: Entity, data: Data, existing: Row | null, parentId: string | null) {
  const num = (name: string) => (data[name] === null || data[name] === undefined ? null : Number(data[name]));
  const date = (name: string) => data[name] as Date | null;

  if (entity.key === 'trips') {
    const days = num('durationDays')!;
    if (num('durationNights') !== null && num('durationNights')! > days) throw new Refused('There cannot be more nights than days.', 'durationNights');
    if (num('maxTravelers') !== null && num('maxTravelers')! < num('minTravelers')!) throw new Refused('This is smaller than the fewest travellers.', 'maxTravelers');
    if (data.status === 'PUBLISHED') {
      const plan = existing ? await tx.itineraryDay.findMany({ where: { packageId: existing.id }, orderBy: { dayNumber: 'asc' }, select: { dayNumber: true } }) : [];
      if (plan.length !== days || plan.some((d, i) => d.dayNumber !== i + 1)) {
        throw new Refused(`To publish, the day-by-day plan needs days 1 to ${days}. It has ${plan.length}. Save as a draft, finish the plan, then publish.`, 'status');
      }
      if (!data.summary) throw new Refused('Write a short summary before publishing.', 'summary');
      if (!data.heroImageUrl) throw new Refused('Choose a main photo before publishing.', 'heroImageUrl');
    }
  }

  if (entity.parent?.key === 'trips') {
    const trip = await tx.tourPackage.findUnique({ where: { id: parentId! }, select: { durationDays: true, status: true } });
    if (!trip) throw new Refused('That trip no longer exists.');

    if (entity.key === 'itinerary') {
      if (num('dayNumber')! > trip.durationDays) throw new Refused(`This trip has ${trip.durationDays} days. Change the number of days on the trip first.`, 'dayNumber');
      if (existing && trip.status === 'PUBLISHED' && existing.dayNumber !== data.dayNumber) {
        throw new Refused('Set the trip to draft before moving days around.', 'dayNumber');
      }
    }
    if (entity.key === 'prices') {
      if (num('maxPax') !== null && num('minPax') !== null && num('maxPax')! < num('minPax')!) throw new Refused('This is smaller than "From travellers".', 'maxPax');
      const [start, end] = [date('seasonStart'), date('seasonEnd')];
      if (Boolean(start) !== Boolean(end)) throw new Refused('Give both season dates, or neither.', start ? 'seasonEnd' : 'seasonStart');
      if (start && end && end < start) throw new Refused('The season ends before it starts.', 'seasonEnd');
    }
    if (entity.key === 'extras' && data.price !== null && !data.currency) throw new Refused('Choose the currency of the price.', 'currency');
    if (entity.key === 'departures') {
      const start = date('startDate')!;
      if (existing) {
        const slot = await tx.packageAvailability.findUniqueOrThrow({ where: { id: existing.id }, include: { _count: { select: { bookings: true } } } });
        if (slot._count.bookings > 0 && slot.startDate.getTime() !== start.getTime()) throw new Refused('Bookings are already on this date. Close it and add a new departure.', 'startDate');
        if (num('spotsTotal') !== null && num('spotsTotal')! < slot.spotsBooked) throw new Refused(`${slot.spotsBooked} seats are already booked.`, 'spotsTotal');
      }
      data.endDate = new Date(start.getTime() + (trip.durationDays - 1) * 86_400_000);
    }
  }
}

export async function saveRecord(actor: Actor, entity: Entity, formData: FormData, target: { id: string | null; parentId: string | null }): Promise<SaveResult> {
  if (!can(actor.role, entity.permission)) return { ok: false, message: 'Your role cannot change this.' };
  const choices = await loadOptions(entity);
  const data: Data = {};
  const errors: Record<string, string> = {};
  for (const field of entity.fields) {
    const result = readField(field, formData, choices[field.name] ?? field.options);
    if (result.error) errors[field.name] = result.error;
    else data[field.name] = result.value;
  }
  if (Object.keys(errors).length) return { ok: false, message: 'Please check the highlighted fields.', errors };
  // These columns cannot be empty in the database.
  if (data.sortOrder === null) data.sortOrder = 0;

  // The places a trip visits are links to other records, not a column.
  const places = entity.key === 'trips' ? (data.destinations as string[]) : null;
  delete data.destinations;

  try {
    const id = await db.$transaction(async (tx) => {
      const table = delegate(entity, tx);
      const existing = target.id ? await table.findUnique({ where: { id: target.id } }) : null;
      if (target.id && !existing) throw new Refused('This record no longer exists.');
      const parentId = entity.parent ? ((existing?.[entity.parent.field] as string | undefined) ?? target.parentId) : null;
      if (entity.parent) {
        const parent = parentId ? await delegate(ENTITIES[entity.parent.key], tx).findUnique({ where: { id: parentId } }) : null;
        if (!parent) throw new Refused('The record this belongs to no longer exists.');
      }
      await applyRules(tx, entity, data, existing, parentId);

      if ((entity.key === 'trips' || entity.key === 'guides') && data.status === 'PUBLISHED' && !existing?.publishedAt) data.publishedAt = new Date();

      let saved: Row;
      if (existing) {
        saved = await table.update({ where: { id: existing.id }, data });
      } else {
        if (entity.slugFrom) {
          const base = slugify(String(data[entity.slugFrom]));
          if (!base) throw new Refused('Use some letters or numbers.', entity.slugFrom);
          let slug = base;
          for (let n = 2; await table.findUnique({ where: { slug } }); n += 1) slug = `${base}-${n}`;
          data.slug = slug;
        }
        saved = await table.create({ data: entity.parent ? { ...data, [entity.parent.field]: parentId } : data });
      }

      if (places) {
        // Places already on the trip keep their visiting order; newly ticked ones go to the end.
        const before = await tx.packageDestination.findMany({ where: { packageId: saved.id }, orderBy: { sortOrder: 'asc' }, select: { destinationId: true } });
        const kept = before.map((link) => link.destinationId).filter((id) => places.includes(id));
        const ordered = [...kept, ...places.filter((id) => !kept.includes(id))];
        await tx.packageDestination.deleteMany({ where: { packageId: saved.id } });
        await tx.packageDestination.createMany({ data: ordered.map((destinationId, sortOrder) => ({ packageId: saved.id, destinationId, sortOrder })) });
      }
      await tx.auditLog.create({ data: { userId: actor.id, action: existing ? 'content.update' : 'content.create', entity: entity.model, entityId: saved.id } });
      return saved.id;
    });
    return { ok: true, message: 'Saved.', id };
  } catch (error) {
    if (error instanceof Refused) return { ok: false, message: error.message, errors: error.field ? { [error.field]: error.message } : undefined };
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return { ok: false, message: entity.key === 'itinerary' ? 'That day number already exists.' : 'A record like this already exists.' };
    }
    throw error;
  }
}

export async function deleteRecord(actor: Actor, entity: Entity, id: string): Promise<SaveResult> {
  if (!can(actor.role, entity.permission) || !entity.canDelete) return { ok: false, message: 'This cannot be deleted.' };
  try {
    await db.$transaction(async (tx) => {
      const existing = await delegate(entity, tx).findUnique({ where: { id } });
      if (!existing) throw new Refused('This record no longer exists.');
      if (entity.key === 'itinerary') {
        const trip = await tx.tourPackage.findUnique({ where: { id: existing.packageId as string }, select: { status: true } });
        if (trip?.status === 'PUBLISHED') throw new Refused('Set the trip to draft before removing a day.');
      }
      if (entity.key === 'departures') {
        const bookings = await tx.booking.count({ where: { availabilityId: id } });
        if (bookings > 0 || Number(existing.spotsBooked) > 0) throw new Refused('Bookings are on this departure. Close it instead.');
      }
      await delegate(entity, tx).delete({ where: { id } });
      await tx.auditLog.create({ data: { userId: actor.id, action: 'content.delete', entity: entity.model, entityId: id } });
    });
    return { ok: true, message: 'Deleted.' };
  } catch (error) {
    if (error instanceof Refused) return { ok: false, message: error.message };
    throw error;
  }
}

/** A stored record as the strings its form starts with. */
export function formValues(entity: Entity, row: Row | null): Record<string, string | boolean | string[]> {
  const values: Record<string, string | boolean | string[]> = {};
  for (const field of entity.fields) {
    const raw = row ? row[field.name] : field.initial;
    if (field.kind === 'bool') values[field.name] = Boolean(raw);
    else if (field.kind === 'multi') values[field.name] = (raw as string[] | undefined) ?? [];
    else if (raw === null || raw === undefined) values[field.name] = '';
    else if (raw instanceof Date) values[field.name] = raw.toISOString().slice(0, 10);
    else if (Array.isArray(raw)) values[field.name] = raw.join('\n');
    else values[field.name] = String(raw);
  }
  return values;
}
