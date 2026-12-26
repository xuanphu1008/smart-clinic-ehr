import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { Constants, type Database } from './database.types';
import { currentMedication, encounterShape } from './encounters';
import { prescriptionShape } from './prescriptions';
import { isProfileId } from './profiles';

type Client = SupabaseClient<Database>;

const text = z.string().nullable();
const doctor = z.object({ full_name: z.string(), degree: text, specialty_name: z.string() });
const issuedPrescription = prescriptionShape
  .omit({ override_warning_reason: true })
  .extend({ signed_at: z.string(), verify_token: z.string() });

const visitResultShape = encounterShape.extend({ doctor, prescription: issuedPrescription.nullable() });

const timelineShape = z.object({
  current_medications: z.array(currentMedication),
  visits: z.array(
    z.object({
      kind: z.literal('VISIT'),
      appointment_id: z.guid(),
      appointment_date: z.iso.date(),
      doctor_name: z.string(),
      specialty_name: z.string(),
      icd10_code: text,
      icd10_name: text,
      diagnosis_text: text,
      lab_tests: z.array(z.string()),
      prescription_code: text,
    }),
  ),
});

const prescriptionDocumentShape = z.object({
  profile: z.object({
    full_name: z.string(),
    birth_year: z.number().int(),
    gender: z.enum(Constants.public.Enums.gender),
  }),
  doctor,
  record: encounterShape.shape.record.pick({
    icd10_code: true,
    icd10_name: true,
    secondary_icd10: true,
    diagnosis_text: true,
    doctor_advice: true,
    re_exam_date: true,
  }),
  prescription: issuedPrescription,
});

export type VisitResult = z.output<typeof visitResultShape>;
export type MedicalTimeline = z.output<typeof timelineShape>;
export type PrescriptionDocument = z.output<typeof prescriptionDocumentShape>;

export async function fetchVisitResult(client: Client, appointmentId: string): Promise<VisitResult | null> {
  if (!z.guid().safeParse(appointmentId).success) return null;
  const { data, error } = await client.rpc('get_visit_result', { p_appointment_id: appointmentId });
  if (error?.message === 'ENCOUNTER_NOT_FOUND') return null;
  if (error) throw error;

  const parsed = visitResultShape.safeParse(data);
  if (!parsed.success) throw new Error('VISIT_RESULT_SHAPE');
  return parsed.data;
}

export async function fetchMedicalTimeline(client: Client, profileId: string): Promise<MedicalTimeline | null> {
  if (!isProfileId(profileId)) return null;
  const { data, error } = await client.rpc('get_medical_timeline', { p_profile_id: profileId });
  if (error?.message === 'PROFILE_NOT_FOUND') return null;
  if (error) throw error;

  const parsed = timelineShape.safeParse(data);
  if (!parsed.success) throw new Error('MEDICAL_TIMELINE_SHAPE');
  return parsed.data;
}

export async function exportPrescription(client: Client, prescriptionId: string): Promise<PrescriptionDocument> {
  const { data, error } = await client.rpc('export_prescription', { p_prescription_id: prescriptionId });
  if (error) throw error;

  const parsed = prescriptionDocumentShape.safeParse(data);
  if (!parsed.success) throw new Error('PRESCRIPTION_DOCUMENT_SHAPE');
  return parsed.data;
}
