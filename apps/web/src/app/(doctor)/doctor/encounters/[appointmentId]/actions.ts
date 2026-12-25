"use server";

import {
  allergySchema,
  cancelLabOrder,
  checkPrescriptionSafety,
  deleteDoctorHealthEntry,
  diagnosisSchema,
  doctorConditionSchema,
  errorMessage,
  type HealthEntryKind,
  type Icd10Match,
  labFileError,
  labMetricSchema,
  orderLabTests,
  type PrescriptionItemInput,
  prescriptionItemSchema,
  type PrescriptionSafety,
  recordDoctorAllergy,
  recordDoctorCondition,
  recordLabResult,
  saveDiagnosis,
  savePrescriptionDraft,
  saveVitalSigns,
  type DrugMatch,
  searchDrugs,
  searchIcd10Codes,
  uploadLabFile,
  vitalSignsSchema,
} from "@smart-clinic/shared";
import { revalidatePath } from "next/cache";
import type { AllergyValues } from "@/components/allergy-inputs";
import { requireRole } from "@/lib/auth";
import { badInputErrors, fieldErrors, type FormState, INVALID } from "@/lib/form";
import { createClient } from "@/lib/supabase/server";
import { type LabValues, labValues } from "./lab-values";

export type SaveState<V> = FormState<V> & { saved: boolean };

export type VitalValues = {
  pulse: string;
  systolic: string;
  diastolic: string;
  temperature: string;
  respiratoryRate: string;
  spo2: string;
  weightKg: string;
  heightCm: string;
};
export type DiagnosisValues = {
  subjectiveSymptoms: string;
  objectiveFindings: string;
  icd10Code: string;
  secondaryIcd10Codes: string[];
  diagnosisText: string;
  doctorAdvice: string;
  reExamDate: string;
};
export type ConditionValues = { icd10Code: string; conditionText: string; onsetDate: string };

const text = (formData: FormData, name: string) => String(formData.get(name) ?? "");

async function context(formData: FormData) {
  await requireRole("doctor");
  return { supabase: await createClient(), appointmentId: text(formData, "appointmentId") };
}

export async function searchIcd10Action(query: string): Promise<Icd10Match[]> {
  await requireRole("doctor");
  return searchIcd10Codes(await createClient(), String(query).slice(0, 100));
}

export async function saveVitalSignsAction(
  _previous: SaveState<VitalValues>,
  formData: FormData,
): Promise<SaveState<VitalValues>> {
  const { supabase, appointmentId } = await context(formData);
  const values: VitalValues = {
    pulse: text(formData, "pulse"),
    systolic: text(formData, "systolic"),
    diastolic: text(formData, "diastolic"),
    temperature: text(formData, "temperature"),
    respiratoryRate: text(formData, "respiratoryRate"),
    spo2: text(formData, "spo2"),
    weightKg: text(formData, "weightKg"),
    heightCm: text(formData, "heightCm"),
  };

  const input = vitalSignsSchema.safeParse(values);
  if (!input.success) {
    return { message: INVALID, errors: fieldErrors<VitalValues>(input.error.issues), values, saved: false };
  }

  try {
    await saveVitalSigns(supabase, appointmentId, input.data);
  } catch (error) {
    return { message: errorMessage(error), errors: {}, values, saved: false };
  }
  return { message: "", errors: {}, values, saved: true };
}

export async function saveDiagnosisAction(
  _previous: SaveState<DiagnosisValues>,
  formData: FormData,
): Promise<SaveState<DiagnosisValues>> {
  const { supabase, appointmentId } = await context(formData);
  const values: DiagnosisValues = {
    subjectiveSymptoms: text(formData, "subjectiveSymptoms"),
    objectiveFindings: text(formData, "objectiveFindings"),
    icd10Code: text(formData, "icd10Code"),
    secondaryIcd10Codes: formData.getAll("secondaryIcd10Codes").map(String),
    diagnosisText: text(formData, "diagnosisText"),
    doctorAdvice: text(formData, "doctorAdvice"),
    reExamDate: text(formData, "reExamDate"),
  };

  const input = diagnosisSchema.safeParse(values);
  const errors = {
    ...(input.success ? {} : fieldErrors<DiagnosisValues>(input.error.issues)),
    ...badInputErrors<DiagnosisValues>(formData, { reExamDate: "Ngày tái khám không hợp lệ." }),
  };
  if (!input.success || Object.keys(errors).length > 0) {
    return { message: INVALID, errors, values, saved: false };
  }

  try {
    await saveDiagnosis(supabase, appointmentId, input.data);
  } catch (error) {
    return { message: errorMessage(error), errors: {}, values, saved: false };
  }
  return { message: "", errors: {}, values, saved: true };
}

export async function recordAllergyAction(
  _previous: SaveState<AllergyValues>,
  formData: FormData,
): Promise<SaveState<AllergyValues>> {
  const { supabase, appointmentId } = await context(formData);
  const values: AllergyValues = {
    ingredientId: text(formData, "ingredientId"),
    allergenText: text(formData, "allergenText"),
    reaction: text(formData, "reaction"),
    severity: text(formData, "severity"),
  };

  const input = allergySchema.safeParse(values);
  if (!input.success) {
    return { message: INVALID, errors: fieldErrors<AllergyValues>(input.error.issues), values, saved: false };
  }

  try {
    await recordDoctorAllergy(supabase, appointmentId, input.data);
  } catch (error) {
    return { message: errorMessage(error), errors: {}, values, saved: false };
  }
  revalidatePath(`/doctor/encounters/${appointmentId}`);
  return { message: "", errors: {}, values, saved: true };
}

export async function recordConditionAction(
  _previous: SaveState<ConditionValues>,
  formData: FormData,
): Promise<SaveState<ConditionValues>> {
  const { supabase, appointmentId } = await context(formData);
  const values: ConditionValues = {
    icd10Code: text(formData, "icd10Code"),
    conditionText: text(formData, "conditionText"),
    onsetDate: text(formData, "onsetDate"),
  };

  const input = doctorConditionSchema.safeParse(values);
  const errors = {
    ...(input.success ? {} : fieldErrors<ConditionValues>(input.error.issues)),
    ...badInputErrors<ConditionValues>(formData, { onsetDate: "Ngày khởi phát không hợp lệ." }),
  };
  if (!input.success || Object.keys(errors).length > 0) {
    return { message: INVALID, errors, values, saved: false };
  }

  try {
    await recordDoctorCondition(supabase, appointmentId, input.data);
  } catch (error) {
    return { message: errorMessage(error), errors: {}, values, saved: false };
  }
  revalidatePath(`/doctor/encounters/${appointmentId}`);
  return { message: "", errors: {}, values, saved: true };
}

export async function deleteHealthEntryAction(
  _previous: { message: string },
  formData: FormData,
): Promise<{ message: string }> {
  const { supabase, appointmentId } = await context(formData);

  try {
    await deleteDoctorHealthEntry(supabase, text(formData, "kind") as HealthEntryKind, text(formData, "entryId"));
  } catch (error) {
    return { message: errorMessage(error) };
  }
  revalidatePath(`/doctor/encounters/${appointmentId}`);
  return { message: "" };
}

export async function orderLabTestsAction(
  _previous: SaveState<{ labTestIds: string[] }>,
  formData: FormData,
): Promise<SaveState<{ labTestIds: string[] }>> {
  const { supabase, appointmentId } = await context(formData);
  const values = { labTestIds: formData.getAll("labTestIds").map(String) };

  try {
    await orderLabTests(supabase, appointmentId, values.labTestIds);
  } catch (error) {
    return { message: errorMessage(error), errors: {}, values, saved: false };
  }
  revalidatePath(`/doctor/encounters/${appointmentId}`);
  return { message: "", errors: {}, values, saved: true };
}

export async function recordLabResultAction(
  _previous: SaveState<LabValues>,
  formData: FormData,
): Promise<SaveState<LabValues>> {
  const { supabase, appointmentId } = await context(formData);
  const values = labValues(formData);
  const errors: LabValues = {};

  const metrics = formData
    .getAll("code")
    .map(String)
    .filter((code) => values[`value:${code}`].trim() !== "")
    .flatMap((code) => {
      const metric = labMetricSchema.safeParse({
        code,
        name: text(formData, `name:${code}`),
        unit: text(formData, `unit:${code}`) || null,
        value: values[`value:${code}`],
        refLow: values[`refLow:${code}`],
        refHigh: values[`refHigh:${code}`],
      });
      if (metric.success) return [metric.data];
      for (const { path, message } of metric.error.issues) errors[`${String(path[0])}:${code}`] ??= message;
      return [];
    });

  const upload = formData.get("file");
  const file = upload instanceof File ? upload : null;
  const fileError = file && labFileError(file);
  if (fileError) errors.file = fileError;
  if (Object.keys(errors).length > 0) return { message: INVALID, errors, values, saved: false };

  const orderId = text(formData, "orderId");
  try {
    const kept = values.removeFile === "on" ? null : text(formData, "attachmentPath") || null;
    await recordLabResult(supabase, orderId, {
      metrics,
      attachmentPath: file ? await uploadLabFile(supabase, text(formData, "profileId"), orderId, file) : kept,
      performedAt: text(formData, "performedAt") || null,
    });
  } catch (error) {
    return { message: errorMessage(error), errors: {}, values, saved: false };
  }
  revalidatePath(`/doctor/encounters/${appointmentId}`);
  return { message: "", errors: {}, values, saved: true };
}

export async function cancelLabOrderAction(
  _previous: { message: string },
  formData: FormData,
): Promise<{ message: string }> {
  const { supabase, appointmentId } = await context(formData);

  try {
    await cancelLabOrder(supabase, text(formData, "orderId"), text(formData, "reason"));
  } catch (error) {
    return { message: errorMessage(error) };
  }
  revalidatePath(`/doctor/encounters/${appointmentId}`);
  return { message: "" };
}

export async function searchDrugsAction(query: string): Promise<DrugMatch[]> {
  await requireRole("doctor");
  return searchDrugs(await createClient(), String(query).slice(0, 100));
}

export async function checkPrescriptionAction(appointmentId: string, drugIds: string[]): Promise<PrescriptionSafety> {
  await requireRole("doctor");
  return checkPrescriptionSafety(await createClient(), appointmentId, drugIds);
}

export async function savePrescriptionAction(
  _previous: SaveState<Record<string, string>>,
  appointmentId: string,
  items: PrescriptionItemInput[],
): Promise<SaveState<Record<string, string>>> {
  await requireRole("doctor");
  const errors: Record<string, string> = {};
  const valid = items.flatMap((item) => {
    const parsed = prescriptionItemSchema.safeParse(item);
    if (parsed.success) return [parsed.data];
    for (const { path, message } of parsed.error.issues) errors[`${String(path[0])}:${item.drugId}`] ??= message;
    return [];
  });
  if (valid.length < items.length) return { message: INVALID, errors, values: {}, saved: false };

  try {
    await savePrescriptionDraft(await createClient(), appointmentId, valid);
  } catch (error) {
    return { message: errorMessage(error), errors: {}, values: {}, saved: false };
  }
  return { message: "", errors: {}, values: {}, saved: true };
}
