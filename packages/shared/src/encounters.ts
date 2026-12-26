import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { Constants, type Database } from './database.types';
import { type AllergyInput, conditionSchema, HEIGHT_MESSAGE, measureSchema, WEIGHT_MESSAGE } from './health';
import { prescriptionShape } from './prescriptions';

type Client = SupabaseClient<Database>;

const enums = Constants.public.Enums;
const text = z.string().nullable();
const number = z.number().nullable();
const date = z.iso.date();
const icd10 = z.object({ code: z.string(), name_vi: z.string() });

const metricTemplate = z.object({
  code: z.string(),
  name: z.string(),
  unit: text,
  ref_low: number,
  ref_high: number,
});

const labOrder = z.object({
  id: z.guid(),
  lab_test_id: z.guid(),
  test_name: z.string(),
  specimen: text,
  metrics_template: z.array(metricTemplate),
  status: z.enum(enums.lab_status),
  metrics: z.array(
    metricTemplate.extend({
      value: z.union([z.number(), z.string()]),
      flag: z.enum(['LOW', 'HIGH', 'NORMAL']).nullable(),
    }),
  ),
  attachment_path: text,
  performed_at: text,
  cancelled_reason: text,
});

export const encounterShape = z.object({
  appointment: z.object({
    id: z.guid(),
    booking_code: z.string(),
    status: z.enum(enums.appointment_status),
    appointment_date: date,
    slot_start_time: z.string(),
    queue_number: number,
    symptoms_note: text,
  }),
  profile: z.object({ id: z.guid(), full_name: z.string(), date_of_birth: date, gender: z.enum(enums.gender) }),
  record: z.object({
    vital_signs: z.object({
      pulse: z.number().optional(),
      systolic: z.number().optional(),
      diastolic: z.number().optional(),
      temperature: z.number().optional(),
      respiratory_rate: z.number().optional(),
      spo2: z.number().optional(),
      weight_kg: z.number().optional(),
      height_cm: z.number().optional(),
    }),
    subjective_symptoms: text,
    objective_findings: text,
    icd10_code: text,
    icd10_name: text,
    secondary_icd10: z.array(icd10),
    diagnosis_text: text,
    doctor_advice: text,
    re_exam_date: date.nullable(),
    signed_at: text,
  }),
  lab_orders: z.array(labOrder),
  prescription: prescriptionShape.nullable(),
  cancelled_prescriptions: z.array(
    z.object({
      id: z.guid(),
      prescription_code: z.string(),
      cancelled_reason: text,
      items: z.array(z.object({ drug_name: z.string(), dose_quantity: z.number(), dose_unit: z.string() })),
    }),
  ),
});

export const currentMedication = z.object({
  drug_name: z.string(),
  dose_quantity: number,
  dose_unit: text,
  dosage_per_time: text,
  time_slots: z.array(z.string()),
  end_date: date.nullable(),
  doctor_name: text,
});

const summaryShape = z.object({
  health: z.object({
    blood_type: z.enum(enums.blood_type),
    height_cm: number,
    weight_kg: number,
    bmi: number,
    allergies: z.array(
      z.object({
        id: z.guid(),
        allergen_text: z.string(),
        ingredient_id: z.guid().nullable(),
        ingredient_name: text,
        reaction: text,
        severity: z.enum(enums.allergy_severity).nullable(),
        source: z.enum(enums.record_source),
        can_delete: z.boolean(),
      }),
    ),
    conditions: z.array(
      z.object({
        id: z.guid(),
        condition_text: z.string(),
        icd10_code: text,
        onset_date: date.nullable(),
        source: z.enum(enums.record_source),
        can_delete: z.boolean(),
      }),
    ),
  }),
  current_medications: z.array(currentMedication),
  recent_encounters: z.array(
    z.object({
      appointment_id: z.guid(),
      appointment_date: date,
      specialty_name: z.string(),
      doctor_name: z.string(),
      icd10_code: text,
      icd10_name: text,
      diagnosis_text: text,
      doctor_advice: text,
    }),
  ),
  abnormal_metrics: z.array(
    z.object({
      lab_test_id: z.guid().nullable(),
      test_name: z.string(),
      code: z.string(),
      name: z.string(),
      value: z.union([z.number(), z.string()]),
      unit: text,
      ref_low: number,
      ref_high: number,
      flag: z.enum(['LOW', 'HIGH']),
      performed_at: z.string(),
    }),
  ),
});

export type Encounter = z.output<typeof encounterShape>;
export type PatientSummary = z.output<typeof summaryShape>;
export type Icd10Code = z.output<typeof icd10>;
export type Icd10Match = Icd10Code & { allow_primary_diagnosis: boolean };
export type LabOrder = z.output<typeof labOrder>;
export type LabTest = { id: string; name: string; specimen: string | null };
export type HealthEntryKind = 'ALLERGY' | 'CONDITION';

const NO_ACCESS = ['APPOINTMENT_NOT_FOUND', 'NOT_TREATING_DOCTOR', 'ENCOUNTER_NOT_FOUND'];

export async function fetchEncounter(client: Client, appointmentId: string): Promise<Encounter | null> {
  if (!z.guid().safeParse(appointmentId).success) return null;
  const { data, error } = await client.rpc('get_encounter', { p_appointment_id: appointmentId });
  if (error && NO_ACCESS.includes(error.message)) return null;
  if (error) throw error;

  const parsed = encounterShape.safeParse(data);
  if (!parsed.success) throw new Error('ENCOUNTER_SHAPE');
  return parsed.data;
}

export function isEncounterOpen({ appointment, record }: Encounter): boolean {
  return record.signed_at === null && ['IN_CONSULTATION', 'TESTING'].includes(appointment.status);
}

export function signingBlockers({ appointment, record, lab_orders, prescription }: Encounter): string[] {
  const names = (list: string[]) => list.join(', ');
  const waiting = lab_orders.filter(({ status }) => status === 'ORDERED').map(({ test_name }) => test_name);
  const retired = (prescription?.items ?? []).filter(({ is_active }) => !is_active).map(({ drug_name }) => drug_name);

  return [
    appointment.status !== 'IN_CONSULTATION' && 'Người bệnh không ở trong phòng khám. Tải lại trang để xem trạng thái mới.',
    record.icd10_code === null && 'Chưa có chẩn đoán chính.',
    waiting.length > 0 && `Chưa có kết quả: ${names(waiting)}. Nhập kết quả hoặc hủy chỉ định.`,
    retired.length > 0 && `Thuốc đã ngừng dùng: ${names(retired)}. Bỏ khỏi đơn rồi lưu lại.`,
  ].filter((blocker) => blocker !== false);
}

const CHANGE_WINDOW_MS = 24 * 60 * 60 * 1000;

export function prescriptionChangeDeadline({ record }: Encounter): string | null {
  if (record.signed_at === null) return null;
  const deadline = Date.parse(record.signed_at) + CHANGE_WINDOW_MS;
  return deadline > Date.now() ? new Date(deadline).toISOString() : null;
}

export async function fetchPatientSummary(client: Client, profileId: string): Promise<PatientSummary> {
  const { data, error } = await client.rpc('get_patient_ehr', { p_profile_id: profileId });
  if (error) throw error;

  const parsed = summaryShape.safeParse(data);
  if (!parsed.success) throw new Error('PATIENT_SUMMARY_SHAPE');
  return parsed.data;
}

export async function searchIcd10Codes(client: Client, query: string): Promise<Icd10Match[]> {
  const { data, error } = await client.rpc('search_icd10_codes', { p_query: query });
  if (error) throw error;
  return data;
}

export function bodyMassIndex(weightKg: number, heightCm: number): number {
  return Math.round((weightKg / (heightCm / 100) ** 2) * 10) / 10;
}

const whole = (min: number, max: number, message: string) => measureSchema(min, max, message, /^\d{1,3}$/);

export const vitalSignsSchema = z
  .object({
    pulse: whole(20, 250, 'Mạch từ 20 đến 250 lần/phút, số nguyên.'),
    systolic: whole(50, 300, 'Huyết áp tâm thu từ 50 đến 300 mmHg, số nguyên.'),
    diastolic: whole(20, 200, 'Huyết áp tâm trương từ 20 đến 200 mmHg, số nguyên.'),
    temperature: measureSchema(30, 45, 'Nhiệt độ từ 30 đến 45 °C, tối đa một chữ số thập phân.'),
    respiratoryRate: whole(5, 80, 'Nhịp thở từ 5 đến 80 lần/phút, số nguyên.'),
    spo2: whole(50, 100, 'SpO2 từ 50 đến 100 %, số nguyên.'),
    weightKg: measureSchema(0.5, 300, WEIGHT_MESSAGE),
    heightCm: measureSchema(30, 250, HEIGHT_MESSAGE),
  })
  .refine(({ systolic, diastolic }) => systolic === null || diastolic === null || systolic > diastolic, {
    path: ['systolic'],
    message: 'Huyết áp tâm thu phải lớn hơn tâm trương.',
  });

const note = z
  .string()
  .trim()
  .max(5000, 'Tối đa 5000 ký tự.')
  .transform((value) => value || undefined);

export const diagnosisSchema = z.object({
  subjectiveSymptoms: note,
  objectiveFindings: note,
  icd10Code: note,
  secondaryIcd10Codes: z.array(z.string()).max(20, 'Tối đa 20 bệnh kèm theo.'),
  diagnosisText: note,
  doctorAdvice: note,
  reExamDate: z.union([z.literal('').transform(() => undefined), z.iso.date('Ngày tái khám không hợp lệ.')]),
});

export const doctorConditionSchema = z
  .object({
    icd10Code: z.string().transform((value) => value || undefined),
    conditionText: z
      .string()
      .trim()
      .max(200, 'Tên bệnh tối đa 200 ký tự.')
      .transform((value) => value || undefined),
    onsetDate: conditionSchema.shape.onsetDate,
  })
  .refine((value) => value.icd10Code || value.conditionText, {
    path: ['conditionText'],
    message: 'Chọn mã bệnh hoặc nhập tên bệnh.',
  });

export async function saveVitalSigns(
  client: Client,
  appointmentId: string,
  input: z.output<typeof vitalSignsSchema>,
): Promise<void> {
  const { error } = await client.rpc('save_vital_signs', {
    p_appointment_id: appointmentId,
    p_pulse: input.pulse ?? undefined,
    p_systolic: input.systolic ?? undefined,
    p_diastolic: input.diastolic ?? undefined,
    p_temperature: input.temperature ?? undefined,
    p_respiratory_rate: input.respiratoryRate ?? undefined,
    p_spo2: input.spo2 ?? undefined,
    p_weight_kg: input.weightKg ?? undefined,
    p_height_cm: input.heightCm ?? undefined,
  });
  if (error) throw error;
}

export async function saveDiagnosis(
  client: Client,
  appointmentId: string,
  input: z.output<typeof diagnosisSchema>,
): Promise<void> {
  const { error } = await client.rpc('save_diagnosis', {
    p_appointment_id: appointmentId,
    p_subjective_symptoms: input.subjectiveSymptoms,
    p_objective_findings: input.objectiveFindings,
    p_icd10_code: input.icd10Code,
    p_secondary_icd10_codes: input.secondaryIcd10Codes,
    p_diagnosis_text: input.diagnosisText,
    p_doctor_advice: input.doctorAdvice,
    p_re_exam_date: input.reExamDate,
  });
  if (error) throw error;
}

export async function recordDoctorAllergy(client: Client, appointmentId: string, input: AllergyInput): Promise<void> {
  const { error } = await client.rpc('record_doctor_allergy', {
    p_appointment_id: appointmentId,
    p_allergen_text: input.allergenText ?? undefined,
    p_ingredient_id: input.ingredientId ?? undefined,
    p_reaction: input.reaction ?? undefined,
    p_severity: input.severity ?? undefined,
  });
  if (error) throw error;
}

export async function recordDoctorCondition(
  client: Client,
  appointmentId: string,
  input: z.output<typeof doctorConditionSchema>,
): Promise<void> {
  const { error } = await client.rpc('record_doctor_condition', {
    p_appointment_id: appointmentId,
    p_condition_text: input.conditionText,
    p_icd10_code: input.icd10Code,
    p_onset_date: input.onsetDate ?? undefined,
  });
  if (error) throw error;
}

export async function deleteDoctorHealthEntry(client: Client, kind: HealthEntryKind, entryId: string): Promise<void> {
  const { error } = await client.rpc('delete_doctor_health_entry', { p_kind: kind, p_id: entryId });
  if (error) throw error;
}

export async function fetchLabTests(client: Client): Promise<LabTest[]> {
  const { data, error } = await client
    .from('lab_test_catalog')
    .select('id, name, specimen')
    .eq('is_active', true)
    .order('name');
  if (error) throw error;
  return data;
}

const reference = z
  .string()
  .trim()
  .transform((value, ctx) => {
    if (value === '') return null;
    if (!/^-?\d{1,9}([.,]\d{1,6})?$/.test(value)) {
      ctx.addIssue({ code: 'custom', message: 'Phải là số.' });
      return z.NEVER;
    }
    return Number(value.replace(',', '.'));
  });

export const labMetricSchema = z
  .object({
    code: z.string(),
    name: z.string(),
    unit: text,
    value: z
      .string()
      .trim()
      .max(200, 'Tối đa 200 ký tự.')
      .transform((value) => (/^-?\d+,\d+$/.test(value) ? value.replace(',', '.') : value)),
    refLow: reference,
    refHigh: reference,
  })
  .refine(({ refLow, refHigh }) => refLow === null || refHigh === null || refLow <= refHigh, {
    path: ['refLow'],
    message: 'Cận dưới không được lớn hơn cận trên.',
  });

const LAB_FILE_EXTENSIONS: Record<string, string> = {
  'application/pdf': 'pdf',
  'image/jpeg': 'jpg',
  'image/png': 'png',
};
export const LAB_FILE_TYPES = Object.keys(LAB_FILE_EXTENSIONS);

export function labFileError({ size, type }: { size: number; type: string }): string | undefined {
  if (!LAB_FILE_TYPES.includes(type)) return 'Chỉ nhận tệp PDF, JPG hoặc PNG.';
  if (size === 0) return 'Tệp này rỗng.';
  if (size > 10 * 1024 * 1024) return 'Tệp tối đa 10 MB.';
}

export async function orderLabTests(client: Client, appointmentId: string, labTestIds: string[]): Promise<void> {
  const { error } = await client.rpc('order_lab_tests', { p_appointment_id: appointmentId, p_lab_test_ids: labTestIds });
  if (error) throw error;
}

export async function uploadLabFile(client: Client, profileId: string, orderId: string, file: Blob): Promise<string> {
  const path = `${profileId}/labs/${orderId}/${crypto.randomUUID()}.${LAB_FILE_EXTENSIONS[file.type]}`;
  const { error } = await client.storage.from('medical-files').upload(path, file, { contentType: file.type });
  if (error) throw error;
  return path;
}

export async function recordLabResult(
  client: Client,
  orderId: string,
  input: { metrics: z.output<typeof labMetricSchema>[]; attachmentPath: string | null; performedAt: string | null },
): Promise<void> {
  const { error } = await client.rpc('record_lab_result', {
    p_order_id: orderId,
    p_metrics: input.metrics.map(({ refLow, refHigh, ...metric }) => ({ ...metric, ref_low: refLow, ref_high: refHigh })),
    p_attachment_path: input.attachmentPath ?? undefined,
    p_performed_at: input.performedAt ?? undefined,
  });
  if (error) throw error;
}

export async function cancelLabOrder(client: Client, orderId: string, reason: string): Promise<void> {
  const { error } = await client.rpc('cancel_lab_order', { p_order_id: orderId, p_reason: reason });
  if (error) throw error;
}

export async function openLabFile(client: Client, orderId: string): Promise<string | null> {
  const { data: path } = await client.rpc('open_lab_file', { p_order_id: orderId });
  if (!path) return null;
  const { data } = await client.storage.from('medical-files').createSignedUrl(path, 15 * 60);
  return data?.signedUrl ?? null;
}
