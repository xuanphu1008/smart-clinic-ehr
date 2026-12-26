import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { Constants, type Database } from './database.types';
import { currentMedication } from './encounters';

export type ShareLink = {
  id: string;
  expiresAt: string;
  createdAt: string;
  viewCount: number;
  lastViewedAt: string | null;
};

export type SharedProfile = {
  fullName: string;
  birthYear: number;
  bloodType: Database['public']['Enums']['blood_type'];
  allergies: {
    allergenText: string;
    reaction: string | null;
    severity: Database['public']['Enums']['allergy_severity'] | null;
    source: Database['public']['Enums']['record_source'];
    ingredientName: string | null;
  }[];
  conditions: {
    conditionText: string;
    icd10Code: string | null;
    source: Database['public']['Enums']['record_source'];
  }[];
  medications: z.output<typeof sharedMedication>[];
};

export type SharedProfileResult =
  | { status: 'OK'; expiresAt: string; expiresInSeconds: number; profile: SharedProfile }
  | { status: 'INVALID' | 'RATE_LIMITED' | 'UNAVAILABLE' };

export type PrescriptionLookup = z.output<typeof prescriptionLookupShape>;
export type PrescriptionLookupResult =
  | { status: 'OK'; prescription: PrescriptionLookup }
  | { status: 'INVALID' | 'RATE_LIMITED' | 'UNAVAILABLE' };

const TOKEN_FORMAT = /^[A-Za-z0-9_-]{43}$/;
const PRESCRIPTION_LOOKUP_FORMAT = /^RX[0-9A-F]{10}\.[A-Za-z0-9_-]{43}$/;
const REQUEST_TIMEOUT_MS = 15_000;

export const isShareToken = (value: unknown): value is string => typeof value === 'string' && TOKEN_FORMAT.test(value);

const isoTime = z.iso.datetime({ offset: true });

const linkRows = z.array(
  z.object({
    id: z.guid(),
    expires_at: isoTime,
    created_at: isoTime,
    view_count: z.number().int(),
    last_viewed_at: z.string().nullable(),
  }),
);

const createdRows = z.tuple([z.object({ id: z.guid(), token: z.string().regex(TOKEN_FORMAT), expires_at: isoTime })]);

const sharedMedication = currentMedication.omit({ doctor_name: true });

const sharedShape = z.object({
  expires_at: isoTime,
  expires_in_seconds: z.number().int().nonnegative(),
  profile: z.object({
    full_name: z.string(),
    birth_year: z.number().int(),
    blood_type: z.enum(Constants.public.Enums.blood_type),
    allergies: z.array(
      z.object({
        allergen_text: z.string(),
        reaction: z.string().nullable(),
        severity: z.enum(Constants.public.Enums.allergy_severity).nullable(),
        source: z.enum(Constants.public.Enums.record_source),
        ingredient_name: z.string().nullable(),
      }),
    ),
    conditions: z.array(
      z.object({
        condition_text: z.string(),
        icd10_code: z.string().nullable(),
        source: z.enum(Constants.public.Enums.record_source),
      }),
    ),
    medications: z.array(sharedMedication),
  }),
});

const prescriptionLookupShape = z.object({
  status: z.enum(['VALID', 'CANCELLED', 'EXPIRED']),
  issued_on: z.iso.date(),
  doctor_name: z.string(),
  patient_initials: z.string(),
  birth_year: z.number().int(),
  items: z.array(z.object({ drug_name: z.string(), total_quantity: z.number(), unit: z.string() })),
});

const vietnamTime = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh',
  hour: '2-digit',
  minute: '2-digit',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hourCycle: 'h23',
});

export const formatVietnamTime = (iso: string) => vietnamTime.format(new Date(iso));

export async function fetchShareLinks(client: SupabaseClient<Database>, profileId: string): Promise<ShareLink[]> {
  const { data, error } = await client
    .from('profile_share_links')
    .select('id, expires_at, created_at, view_count, last_viewed_at')
    .eq('profile_id', profileId)
    .is('revoked_at', null)
    .gt('expires_at', new Date().toISOString())
    .order('created_at', { ascending: false });
  if (error) throw error;

  const parsed = linkRows.safeParse(data);
  if (!parsed.success) throw new Error('SHARE_LINKS_SHAPE');
  return parsed.data.map((row) => ({
    id: row.id,
    expiresAt: row.expires_at,
    createdAt: row.created_at,
    viewCount: row.view_count,
    lastViewedAt: row.last_viewed_at,
  }));
}

export async function createShareLink(
  client: SupabaseClient<Database>,
  profileId: string,
  minutes: 30 | 1440,
): Promise<{ id: string; token: string; expiresAt: string }> {
  const { data, error } = await client.rpc('create_share_link', {
    p_profile_id: profileId,
    p_duration_minutes: minutes,
  });
  if (error) throw error;

  const parsed = createdRows.safeParse(data);
  if (!parsed.success) throw new Error('SHARE_LINK_SHAPE');
  return { id: parsed.data[0].id, token: parsed.data[0].token, expiresAt: parsed.data[0].expires_at };
}

export async function revokeShareLink(client: SupabaseClient<Database>, linkId: string): Promise<void> {
  const { error } = await client.rpc('revoke_share_link', { p_link_id: linkId });
  if (error) throw error;
}

async function errorCode(response: Response) {
  try {
    return (await response.json())?.error;
  } catch {
    return null;
  }
}

async function callPublicLookup<Shape extends z.ZodType>({
  url,
  publishableKey,
  body,
  shape,
  invalidError,
  rateLimitedError,
}: {
  url: string;
  publishableKey: string;
  body: object;
  shape: Shape;
  invalidError: string;
  rateLimitedError: string;
}): Promise<{ status: 'OK'; data: z.output<Shape> } | { status: 'INVALID' | 'RATE_LIMITED' | 'UNAVAILABLE' }> {
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { apikey: publishableKey, 'content-type': 'application/json' },
      body: JSON.stringify(body),
      cache: 'no-store',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (response.status === 404 && (await errorCode(response)) === invalidError) return { status: 'INVALID' };
    if (response.status === 429 && (await errorCode(response)) === rateLimitedError) return { status: 'RATE_LIMITED' };
    if (response.status !== 200) return { status: 'UNAVAILABLE' };

    const parsed = shape.safeParse(await response.json());
    return parsed.success ? { status: 'OK', data: parsed.data } : { status: 'UNAVAILABLE' };
  } catch {
    return { status: 'UNAVAILABLE' };
  }
}

export async function viewSharedProfile({
  supabaseUrl,
  publishableKey,
  token,
}: {
  supabaseUrl: string;
  publishableKey: string;
  token: string;
}): Promise<SharedProfileResult> {
  if (!isShareToken(token)) return { status: 'INVALID' };

  const result = await callPublicLookup({
    url: `${supabaseUrl}/functions/v1/view-shared-profile`,
    publishableKey,
    body: { token },
    shape: sharedShape,
    invalidError: 'SHARE_LINK_INVALID',
    rateLimitedError: 'SHARE_RATE_LIMITED',
  });
  if (result.status !== 'OK') return result;

  const { profile } = result.data;
  return {
    status: 'OK',
    expiresAt: result.data.expires_at,
    expiresInSeconds: result.data.expires_in_seconds,
    profile: {
      fullName: profile.full_name,
      birthYear: profile.birth_year,
      bloodType: profile.blood_type,
      allergies: profile.allergies.map((a) => ({
        allergenText: a.allergen_text,
        reaction: a.reaction,
        severity: a.severity,
        source: a.source,
        ingredientName: a.ingredient_name,
      })),
      conditions: profile.conditions.map((c) => ({
        conditionText: c.condition_text,
        icd10Code: c.icd10_code,
        source: c.source,
      })),
      medications: profile.medications,
    },
  };
}

export function isPrescriptionLookup(value: string): boolean {
  return PRESCRIPTION_LOOKUP_FORMAT.test(value);
}

export async function lookupPrescription({
  supabaseUrl,
  publishableKey,
  code,
  token,
}: {
  supabaseUrl: string;
  publishableKey: string;
  code: string;
  token: string;
}): Promise<PrescriptionLookupResult> {
  if (!isPrescriptionLookup(`${code}.${token}`)) return { status: 'INVALID' };

  const result = await callPublicLookup({
    url: `${supabaseUrl}/functions/v1/verify-prescription`,
    publishableKey,
    body: { code, token },
    shape: prescriptionLookupShape,
    invalidError: 'PRESCRIPTION_LOOKUP_INVALID',
    rateLimitedError: 'PRESCRIPTION_LOOKUP_RATE_LIMITED',
  });
  return result.status === 'OK' ? { status: 'OK', prescription: result.data } : result;
}
