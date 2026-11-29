// The shape of an editable record. Safe to import anywhere: the form is drawn from the fields, and the
// server reads and validates the same list.
import type { Permission } from '@/lib/permissions';

export type FieldKind = 'text' | 'long' | 'lines' | 'int' | 'money' | 'bool' | 'select' | 'multi' | 'date' | 'image' | 'decimal';
export type Option = { value: string; label: string };

export type Field = {
  name: string;
  label: string;
  kind: FieldKind;
  required?: boolean;
  /** Longest text, or biggest number. */
  max?: number;
  min?: number;
  hint?: string;
  options?: Option[];
  /** Options read from the database when the form is shown. */
  source?: 'categories' | 'trips' | 'destinations';
  /** Take the whole row of the form. */
  wide?: boolean;
  /** Starting value of a new record. */
  initial?: string | boolean | string[];
};

export type EntityKey =
  | 'trips'
  | 'itinerary'
  | 'prices'
  | 'departures'
  | 'extras'
  | 'trip-photos'
  | 'categories'
  | 'destinations'
  | 'destination-photos'
  | 'faqs'
  | 'guides'
  | 'reviews'
  | 'team';

export type Model =
  | 'tourPackage'
  | 'itineraryDay'
  | 'packagePricing'
  | 'packageAvailability'
  | 'packageOptionalActivity'
  | 'packageImage'
  | 'tourCategory'
  | 'destination'
  | 'destinationImage'
  | 'faq'
  | 'travelGuide'
  | 'testimonial'
  | 'teamMember';

export type Entity = {
  key: EntityKey;
  model: Model;
  title: string;
  singular: string;
  intro: string;
  permission: Permission;
  /** Set for lists that belong to another record, such as the days of a trip. */
  parent?: { key: EntityKey; field: string };
  children?: EntityKey[];
  fields: Field[];
  /** Deleting is only offered where nothing else depends on the record. Others are archived. */
  canDelete: boolean;
  /** Field the web address is made from when the record is created. The address never changes afterwards. */
  slugFrom?: string;
  orderBy: Array<Record<string, 'asc' | 'desc'>>;
  search?: string[];
};
