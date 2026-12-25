import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { Constants, type Database } from './database.types';

type Client = SupabaseClient<Database>;

const enums = Constants.public.Enums;
const text = z.string().nullable();

export const draftPrescriptionShape = z.object({
  items: z.array(
    z.object({
      drug_id: z.guid(),
      drug_name: z.string(),
      is_active: z.boolean(),
      dosage_form: text,
      route: text,
      ingredients: z.array(z.string()),
      dose_quantity: z.number(),
      dose_unit: z.string(),
      time_slots: z.array(z.string()),
      meal_relation: z.enum(enums.meal_relation),
      duration_days: z.number(),
      total_quantity: z.number(),
      notes: text,
    }),
  ),
});

const safetyShape = z.object({
  warnings: z.array(
    z.object({
      type: z.enum(['DUPLICATE_INGREDIENT', 'INTERACTION', 'ALLERGY', 'ALLERGY_CLASS', 'CONDITION']),
      severity: z.enum(enums.warning_severity),
      drug_names: z.array(z.string()).min(1),
      ingredients: z.array(z.string()),
      mechanism: text,
      management: text,
      source: text,
      existing: z.boolean(),
      subject: z.string().optional(),
    }),
  ),
  notices: z.array(
    z.discriminatedUnion('type', [
      z.object({ type: z.literal('ALLERGY_TEXT_ONLY'), subject: z.string() }),
      z.object({ type: z.literal('CONDITION_TEXT_ONLY'), subject: z.string() }),
      z.object({ type: z.literal('NO_INTERACTION_DATA'), ingredients: z.array(z.array(z.string())) }),
      z.object({ type: z.literal('EXTERNAL_DRUG_UNKNOWN'), drug_name_raw: z.string() }),
      z.object({ type: z.literal('DRUG_WITHOUT_INGREDIENTS'), drug_name: z.string() }),
    ]),
  ),
});

export type DraftItem = z.output<typeof draftPrescriptionShape>['items'][number];
export type PrescriptionSafety = z.output<typeof safetyShape>;
export type DrugMatch = Database['public']['Functions']['search_drugs']['Returns'][number];

function parseSafety(data: unknown): PrescriptionSafety {
  const parsed = safetyShape.safeParse(data);
  if (!parsed.success) throw new Error('PRESCRIPTION_SAFETY_SHAPE');
  return parsed.data;
}

export const SUGGESTED_TIME_SLOTS: Record<number, string[]> = {
  1: ['08:00'],
  2: ['08:00', '20:00'],
  3: ['08:00', '13:00', '20:00'],
  4: ['07:00', '11:00', '17:00', '21:00'],
  5: ['06:00', '10:00', '14:00', '18:00', '22:00'],
  6: ['02:00', '06:00', '10:00', '14:00', '18:00', '22:00'],
};

const decimal = (max: number, message: string) =>
  z
    .string()
    .trim()
    .transform((value, ctx) => {
      const number = /^\d{1,6}([.,]\d{1,3})?$/.test(value) ? Number(value.replace(',', '.')) : NaN;
      if (!(number > 0 && number <= max)) {
        ctx.addIssue({ code: 'custom', message });
        return z.NEVER;
      }
      return number;
    });

const doseSchema = decimal(1000, 'Liều là số lớn hơn 0, tối đa 1000 và ba chữ số thập phân.');
const daysSchema = z
  .string()
  .trim()
  .regex(/^0*([1-9]\d?|1[0-7]\d|180)$/, 'Số ngày từ 1 đến 180, số nguyên.')
  .transform(Number);

export const prescriptionItemSchema = z.object({
  drugId: z.guid(),
  dose: doseSchema,
  unit: z.string().trim().max(50, 'Đơn vị tối đa 50 ký tự.'),
  timeSlots: z
    .array(z.string())
    .min(1, 'Chọn số lần mỗi ngày.')
    .max(6, 'Tối đa 6 lần mỗi ngày.')
    .refine((slots) => slots.every((slot) => /^([01]\d|2[0-3]):[0-5]\d$/.test(slot)), 'Nhập đủ các giờ dùng.')
    .refine((slots) => new Set(slots).size === slots.length, 'Các giờ dùng phải khác nhau.'),
  mealRelation: z.enum(enums.meal_relation, 'Chọn liên quan bữa ăn.'),
  days: daysSchema,
  total: z.union([
    z.literal('').transform(() => null),
    decimal(100000, 'Tổng số lượng là số lớn hơn 0, tối đa 100000.'),
  ]),
  notes: z.string().trim().max(500, 'Ghi chú tối đa 500 ký tự.'),
});
export type PrescriptionItemInput = z.input<typeof prescriptionItemSchema>;

export function suggestedTotal({ dose, days, timeSlots }: Pick<PrescriptionItemInput, 'dose' | 'days' | 'timeSlots'>) {
  const [quantity, duration] = [doseSchema.safeParse(dose), daysSchema.safeParse(days)];
  if (!quantity.success || !duration.success || timeSlots.length === 0) return null;
  return Math.ceil((Math.round(quantity.data * 1000) * timeSlots.length * duration.data) / 1000);
}

export async function searchDrugs(client: Client, query: string): Promise<DrugMatch[]> {
  const { data, error } = await client.rpc('search_drugs', { p_query: query });
  if (error) throw error;
  return data;
}

export async function checkPrescriptionSafety(
  client: Client,
  appointmentId: string,
  drugIds: string[],
): Promise<PrescriptionSafety> {
  const { data, error } = await client.rpc('check_prescription_safety', {
    p_appointment_id: appointmentId,
    p_drug_ids: drugIds,
  });
  if (error) throw error;
  return parseSafety(data);
}

export async function savePrescriptionDraft(
  client: Client,
  appointmentId: string,
  items: z.output<typeof prescriptionItemSchema>[],
): Promise<void> {
  const { error } = await client.rpc('save_prescription_draft', {
    p_appointment_id: appointmentId,
    p_items: items.map((item) => ({
      drug_id: item.drugId,
      dose_quantity: item.dose,
      dose_unit: item.unit,
      time_slots: item.timeSlots,
      meal_relation: item.mealRelation,
      duration_days: item.days,
      total_quantity: item.total,
      notes: item.notes,
    })),
  });
  if (error) throw error;
}
