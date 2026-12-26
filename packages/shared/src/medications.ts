import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { Constants, type Database } from './database.types';
import { formatDecimal } from './health';
import { MEAL_RELATION_LABELS } from './labels';

type Client = SupabaseClient<Database>;

const medicationDayShape = z.object({
  has_member: z.boolean(),
  doses: z.array(
    z.object({
      id: z.guid(),
      time: z.string(),
      status: z.enum(Constants.public.Enums.medication_status),
      drug_name: z.string(),
      dose_quantity: z.number().nullable(),
      dose_unit: z.string().nullable(),
      dosage_per_time: z.string().nullable(),
      meal_relation: z.enum(Constants.public.Enums.meal_relation),
      notes: z.string().nullable(),
      can_take: z.boolean(),
      can_skip: z.boolean(),
    }),
  ),
});

export type MedicationDay = z.output<typeof medicationDayShape>;
export type Dose = MedicationDay['doses'][number];
export type DoseAnswer = 'TAKEN' | 'SKIPPED';
export type DoseSlot = { profileId: string; at: string; doseIds: string[] };
export type Adherence = { taken: number; skipped: number; missed: number };

export async function fetchReminderSchedule(client: Client, profileIds: string[]): Promise<DoseSlot[]> {
  if (!profileIds.length) return [];
  const { data, error } = await client.rpc('get_reminder_schedule', { p_profile_ids: profileIds });
  if (error) throw error;
  return data.map((row) => ({ profileId: row.profile_id, at: row.scheduled_at, doseIds: row.dose_ids }));
}

export async function fetchMedicationDay(client: Client, profileId: string, date: string): Promise<MedicationDay> {
  const { data, error } = await client.rpc('get_medication_day', { p_profile_id: profileId, p_date: date });
  if (error) throw error;

  const parsed = medicationDayShape.safeParse(data);
  if (!parsed.success) throw new Error('MEDICATION_DAY_SHAPE');
  return parsed.data;
}

export async function confirmDoses(client: Client, doseIds: string[], answer: DoseAnswer): Promise<{ id: string; status: Dose['status'] }[]> {
  const { data, error } = await client.rpc('confirm_medication', { p_dose_ids: doseIds, p_status: answer });
  if (error) throw error;
  return data;
}

export async function fetchAdherence(client: Client, profileId: string, from: string, to: string): Promise<Adherence> {
  const { data, error } = await client.rpc('get_adherence', { p_profile_id: profileId, p_from: from, p_to: to, p_bucket: 'month' });
  if (error) throw error;
  return data.reduce(
    (sum, row) => ({ taken: sum.taken + row.taken, skipped: sum.skipped + row.skipped, missed: sum.missed + row.missed }),
    { taken: 0, skipped: 0, missed: 0 },
  );
}

export function adherenceSummary({ taken, skipped, missed }: Adherence): string {
  const total = taken + skipped + missed;
  if (!total) return 'Chưa có liều nào được ghi nhận trong khoảng này.';
  if (!taken && !skipped) return `Chưa có liều nào trong ${total} liều được xác nhận.`;
  return `Đã uống ${taken}/${total} liều (${Math.round((taken / total) * 100)}%) · Bỏ qua ${skipped} · Không xác nhận ${missed}`;
}

export function doseSummary(dose: Pick<Dose, 'dose_quantity' | 'dose_unit' | 'dosage_per_time' | 'meal_relation'>): string {
  const amount =
    dose.dose_quantity === null ? dose.dosage_per_time : `${formatDecimal(dose.dose_quantity)} ${dose.dose_unit ?? ''}`.trim();
  return [amount, dose.meal_relation !== 'ANY' && MEAL_RELATION_LABELS[dose.meal_relation]].filter(Boolean).join(' · ');
}
