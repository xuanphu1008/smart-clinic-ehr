import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { todayInVietnam } from './auth';
import { Constants, type Database } from './database.types';

type BloodType = Database['public']['Enums']['blood_type'];
type Severity = Database['public']['Enums']['allergy_severity'];
type RecordSource = Database['public']['Enums']['record_source'];

export type Allergy = {
  id: string;
  allergenText: string;
  ingredientId: string | null;
  reaction: string | null;
  severity: Severity | null;
  source: RecordSource;
};

export type Condition = {
  id: string;
  conditionText: string;
  icd10Code: string | null;
  onsetDate: string | null;
  source: RecordSource;
};

export type ProfileHealth = {
  bloodType: BloodType;
  heightCm: number | null;
  weightKg: number | null;
  allergies: Allergy[];
  conditions: Condition[];
};

const healthShape = z.object({
  blood_type: z.enum(Constants.public.Enums.blood_type),
  height_cm: z.number().nullable(),
  weight_kg: z.number().nullable(),
  allergies: z.array(
    z.object({
      id: z.guid(),
      allergen_text: z.string(),
      ingredient_id: z.guid().nullable(),
      reaction: z.string().nullable(),
      severity: z.enum(Constants.public.Enums.allergy_severity).nullable(),
      source: z.enum(Constants.public.Enums.record_source),
    }),
  ),
  conditions: z.array(
    z.object({
      id: z.guid(),
      condition_text: z.string(),
      icd10_code: z.string().nullable(),
      onset_date: z.iso.date().nullable(),
      source: z.enum(Constants.public.Enums.record_source),
    }),
  ),
});

export async function fetchProfileHealth(client: SupabaseClient<Database>, profileId: string): Promise<ProfileHealth> {
  const { data, error } = await client.rpc('get_profile_health', { p_profile_id: profileId });
  if (error) throw error;

  const parsed = healthShape.safeParse(data);
  if (!parsed.success) throw new Error('PROFILE_HEALTH_SHAPE');
  const health = parsed.data;

  return {
    bloodType: health.blood_type,
    heightCm: health.height_cm,
    weightKg: health.weight_kg,
    allergies: health.allergies.map((a) => ({
      id: a.id,
      allergenText: a.allergen_text,
      ingredientId: a.ingredient_id,
      reaction: a.reaction,
      severity: a.severity,
      source: a.source,
    })),
    conditions: health.conditions.map((c) => ({
      id: c.id,
      conditionText: c.condition_text,
      icd10Code: c.icd10_code,
      onsetDate: c.onset_date,
      source: c.source,
    })),
  };
}

export async function fetchIngredients(client: SupabaseClient<Database>): Promise<{ id: string; name: string }[]> {
  const { data, error } = await client.from('active_ingredients').select('id, name').order('name');
  if (error) throw error;
  return data;
}

export function sameName(a: string, b: string) {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

export function formatDecimal(value: number) {
  return String(value).replace('.', ',');
}

export const HEIGHT_MESSAGE = 'Chiều cao từ 30 đến 250 cm, tối đa một chữ số thập phân.';
export const WEIGHT_MESSAGE = 'Cân nặng từ 0,5 đến 300 kg, tối đa một chữ số thập phân.';

export function measureSchema(min: number, max: number, message: string, pattern = /^\d{1,4}([.,]\d)?$/) {
  return z
    .string()
    .trim()
    .transform((value, ctx) => {
      if (value === '') return null;
      const number = pattern.test(value) ? Number(value.replace(',', '.')) : NaN;
      if (!(number >= min && number <= max)) {
        ctx.addIssue({ code: 'custom', message });
        return z.NEVER;
      }
      return number;
    });
}

export const healthInfoSchema = z.object({
  bloodType: z.enum(Constants.public.Enums.blood_type, 'Vui lòng chọn nhóm máu.'),
  heightCm: measureSchema(30, 250, HEIGHT_MESSAGE),
  weightKg: measureSchema(0.5, 300, WEIGHT_MESSAGE),
});

export const allergySchema = z
  .object({
    ingredientId: z.union([z.literal(''), z.guid('Hoạt chất không hợp lệ.')]).transform((value) => value || null),
    allergenText: z.string().trim().max(200, 'Mô tả tối đa 200 ký tự.'),
    reaction: z.string().trim().max(500, 'Phản ứng tối đa 500 ký tự.'),
    severity: z.union([z.literal(''), z.enum(Constants.public.Enums.allergy_severity, 'Mức độ không hợp lệ.')]),
  })
  .refine((value) => value.ingredientId !== null || value.allergenText !== '', {
    path: ['allergenText'],
    message: 'Chọn hoạt chất hoặc nhập mô tả.',
  })
  .transform((value) => ({
    ingredientId: value.ingredientId,
    allergenText: value.allergenText || null,
    reaction: value.reaction || null,
    severity: value.severity || null,
  }));

export const conditionSchema = z.object({
  conditionText: z.string().trim().min(1, 'Vui lòng nhập tên bệnh.').max(200, 'Tên bệnh tối đa 200 ký tự.'),
  onsetDate: z.union([
    z.literal('').transform(() => null),
    z.iso
      .date('Ngày khởi phát không hợp lệ.')
      .refine((value) => value >= '1900-01-01' && value <= todayInVietnam(), 'Ngày khởi phát phải từ 01/01/1900 đến hôm nay.'),
  ]),
});

export type HealthInfoInput = z.output<typeof healthInfoSchema>;
export type AllergyInput = z.output<typeof allergySchema>;
export type ConditionInput = z.output<typeof conditionSchema>;

export async function saveHealthInfo(client: SupabaseClient<Database>, profileId: string, input: HealthInfoInput): Promise<void> {
  const { error } = await client.rpc('save_profile_health_info', {
    p_profile_id: profileId,
    p_blood_type: input.bloodType,
    p_height_cm: input.heightCm ?? undefined,
    p_weight_kg: input.weightKg ?? undefined,
  });
  if (error) throw error;
}

export async function saveAllergy(
  client: SupabaseClient<Database>,
  profileId: string,
  input: AllergyInput,
  recordId?: string,
): Promise<void> {
  const { error } = await client.rpc('save_profile_allergy', {
    p_profile_id: profileId,
    p_allergen_text: input.allergenText ?? undefined,
    p_ingredient_id: input.ingredientId ?? undefined,
    p_reaction: input.reaction ?? undefined,
    p_severity: input.severity ?? undefined,
    p_id: recordId,
  });
  if (error) throw error;
}

export async function deleteAllergy(client: SupabaseClient<Database>, recordId: string): Promise<void> {
  const { error } = await client.rpc('delete_profile_allergy', { p_id: recordId });
  if (error) throw error;
}

export async function saveCondition(
  client: SupabaseClient<Database>,
  profileId: string,
  input: ConditionInput,
  recordId?: string,
  icd10Code?: string | null,
): Promise<void> {
  const { error } = await client.rpc('save_profile_condition', {
    p_profile_id: profileId,
    p_condition_text: input.conditionText,
    p_icd10_code: icd10Code ?? undefined,
    p_onset_date: input.onsetDate ?? undefined,
    p_id: recordId,
  });
  if (error) throw error;
}

export async function deleteCondition(client: SupabaseClient<Database>, recordId: string): Promise<void> {
  const { error } = await client.rpc('delete_profile_condition', { p_id: recordId });
  if (error) throw error;
}
