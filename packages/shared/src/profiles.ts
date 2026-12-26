import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { dateOfBirthSchema, genderSchema, phoneSchema } from './auth';
import type { Database } from './database.types';

type Gender = Database['public']['Enums']['gender'];
type Relationship = Database['public']['Enums']['relationship'];

export type ProfileSummary = {
  id: string;
  fullName: string;
  dateOfBirth: string;
  gender: Gender;
  relationship: Relationship;
  phone: string | null;
  insuranceNumber: string | null;
  isOwner: boolean;
};

const COLUMNS = 'id, full_name, date_of_birth, gender, relationship, phone, insurance_number, owner_user_id';

export const profileSchema = z.object({
  fullName: z.string().trim().min(1, 'Vui lòng nhập họ và tên.').max(200, 'Họ và tên quá dài.'),
  dateOfBirth: dateOfBirthSchema,
  gender: genderSchema,
  relationship: z.enum(['child', 'parent', 'spouse', 'other'], 'Vui lòng chọn quan hệ.'),
  phone: phoneSchema,
  insuranceNumber: z
    .string()
    .transform((value) => value.replace(/\s+/g, '').toUpperCase())
    .pipe(z.string().regex(/^$|^[A-Z0-9]{10,15}$/, 'Số thẻ BHYT gồm 10 đến 15 chữ và số.')),
});

export const selfProfileSchema = profileSchema.omit({ relationship: true });

export const walkInProfileSchema = profileSchema
  .omit({ relationship: true })
  .extend({ phone: phoneSchema.refine((value) => value.length > 0, 'Vui lòng nhập số điện thoại.') });

export type ProfileInput = z.infer<typeof profileSchema>;
export type SelfProfileInput = z.infer<typeof selfProfileSchema>;
export type WalkInProfileInput = z.infer<typeof walkInProfileSchema>;

export function isProfileId(value: unknown): value is string {
  return z.guid().safeParse(value).success;
}

function toSummary(
  row: Pick<
    Database['public']['Tables']['family_profiles']['Row'],
    'id' | 'full_name' | 'date_of_birth' | 'gender' | 'relationship' | 'phone' | 'insurance_number' | 'owner_user_id'
  >,
  userId: string,
): ProfileSummary {
  return {
    id: row.id,
    fullName: row.full_name,
    dateOfBirth: row.date_of_birth,
    gender: row.gender,
    relationship: row.relationship,
    phone: row.phone,
    insuranceNumber: row.insurance_number,
    isOwner: row.owner_user_id === userId,
  };
}

function rank(profile: ProfileSummary) {
  if (!profile.isOwner) return 2;
  return profile.relationship === 'self' ? 0 : 1;
}

export async function fetchProfiles(client: SupabaseClient<Database>, userId: string): Promise<ProfileSummary[]> {
  const { data, error } = await client.from('family_profiles').select(COLUMNS).is('deleted_at', null);
  if (error) throw error;

  return data
    .map((row) => toSummary(row, userId))
    .sort((a, b) => rank(a) - rank(b) || a.fullName.localeCompare(b.fullName, 'vi'));
}

export async function fetchProfile(
  client: SupabaseClient<Database>,
  userId: string,
  profileId: string,
): Promise<ProfileSummary | null> {
  if (!isProfileId(profileId)) return null;

  const { data, error } = await client
    .from('family_profiles')
    .select(COLUMNS)
    .eq('id', profileId)
    .is('deleted_at', null)
    .maybeSingle();
  if (error) throw error;

  return data && toSummary(data, userId);
}

export async function createProfile(
  client: SupabaseClient<Database>,
  userId: string,
  input: ProfileInput,
): Promise<string> {
  const { data, error } = await client
    .from('family_profiles')
    .insert({
      owner_user_id: userId,
      full_name: input.fullName,
      date_of_birth: input.dateOfBirth,
      gender: input.gender,
      relationship: input.relationship,
      phone: input.phone || null,
      insurance_number: input.insuranceNumber || null,
    })
    .select('id')
    .single();
  if (error) throw error;

  return data.id;
}

export async function createWalkInProfile(
  client: SupabaseClient<Database>,
  input: WalkInProfileInput,
): Promise<string> {
  const { data, error } = await client
    .from('family_profiles')
    .insert({
      owner_user_id: null,
      relationship: 'other',
      full_name: input.fullName,
      date_of_birth: input.dateOfBirth,
      gender: input.gender,
      phone: input.phone || null,
      insurance_number: input.insuranceNumber || null,
    })
    .select('id')
    .single();
  if (error) throw error;

  return data.id;
}

export async function searchProfilesForReception(
  client: SupabaseClient<Database>,
  query: string,
): Promise<ProfileSummary[]> {
  const term = query.replaceAll('*', '').trim();
  if (term.length === 0) return [];
  const pattern = JSON.stringify(`%${term.replace(/[\\%_]/g, '\\$&')}%`);

  const { data, error } = await client
    .from('family_profiles')
    .select(COLUMNS)
    .is('deleted_at', null)
    .or(`full_name.ilike.${pattern},phone.ilike.${pattern}`)
    .order('full_name')
    .limit(20);
  if (error) throw error;

  return data.map((row) => toSummary(row, ''));
}

export async function updateProfile(
  client: SupabaseClient<Database>,
  profileId: string,
  input: SelfProfileInput & { relationship?: ProfileInput['relationship'] },
): Promise<void> {
  const { data, error } = await client
    .from('family_profiles')
    .update({
      full_name: input.fullName,
      date_of_birth: input.dateOfBirth,
      gender: input.gender,
      relationship: input.relationship,
      phone: input.phone || null,
      insurance_number: input.insuranceNumber || null,
    })
    .eq('id', profileId)
    .select('id');
  if (error) throw error;
  if (data.length === 0) throw new Error('PROFILE_NOT_FOUND');
}

export async function deleteProfile(client: SupabaseClient<Database>, profileId: string): Promise<void> {
  const { error } = await client.rpc('soft_delete_profile', { p_profile_id: profileId });
  if (error) throw error;
}
