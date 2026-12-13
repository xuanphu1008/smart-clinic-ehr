"use server";

import {
  allergySchema,
  conditionSchema,
  deleteAllergy,
  deleteCondition,
  errorMessage,
  healthInfoSchema,
  isProfileId,
  saveAllergy,
  saveCondition,
  saveHealthInfo,
} from "@smart-clinic/shared";
import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { badInputErrors, fieldErrors, type FormState } from "@/lib/form";
import { createClient } from "@/lib/supabase/server";
import type { DeleteState } from "./actions";
import { ownedProfile } from "./owned-profile";

export type HealthValues = {
  bloodType: string;
  heightCm: string;
  weightKg: string;
};
export type AllergyValues = {
  ingredientId: string;
  allergenText: string;
  reaction: string;
  severity: string;
};
export type ConditionValues = {
  conditionText: string;
  onsetDate: string;
};

export type HealthFormState = FormState<HealthValues>;
export type AllergyFormState = FormState<AllergyValues>;
export type ConditionFormState = FormState<ConditionValues>;

const INVALID = "Vui lòng kiểm tra lại các ô được báo lỗi.";

function text(formData: FormData, name: string) {
  return String(formData.get(name) ?? "");
}

function recordIdOf(formData: FormData) {
  const recordId = formData.get("recordId");
  if (recordId === null) return undefined;
  if (!isProfileId(recordId)) notFound();
  return recordId;
}

async function context(formData: FormData) {
  const user = await requireRole("patient");
  const supabase = await createClient();
  const profile = await ownedProfile(supabase, user.id, formData);
  return { supabase, profileId: profile.id, recordId: recordIdOf(formData) };
}

function finish(profileId: string): never {
  revalidatePath("/patient", "layout");
  redirect(`/patient/profiles/${profileId}`);
}

export async function saveHealthInfoAction(
  _previous: HealthFormState,
  formData: FormData,
): Promise<HealthFormState> {
  const { supabase, profileId } = await context(formData);
  const values = {
    bloodType: text(formData, "bloodType"),
    heightCm: text(formData, "heightCm"),
    weightKg: text(formData, "weightKg"),
  };

  const input = healthInfoSchema.safeParse(values);
  if (!input.success) {
    return {
      message: INVALID,
      errors: fieldErrors<HealthValues>(input.error.issues),
      values,
    };
  }

  try {
    await saveHealthInfo(supabase, profileId, input.data);
  } catch (error) {
    return { message: errorMessage(error), errors: {}, values };
  }
  return finish(profileId);
}

export async function saveAllergyAction(
  _previous: AllergyFormState,
  formData: FormData,
): Promise<AllergyFormState> {
  const { supabase, profileId, recordId } = await context(formData);
  const values = {
    ingredientId: text(formData, "ingredientId"),
    allergenText: text(formData, "allergenText"),
    reaction: text(formData, "reaction"),
    severity: text(formData, "severity"),
  };

  const input = allergySchema.safeParse(values);
  if (!input.success) {
    return {
      message: INVALID,
      errors: fieldErrors<AllergyValues>(input.error.issues),
      values,
    };
  }

  try {
    await saveAllergy(supabase, profileId, input.data, recordId);
  } catch (error) {
    return { message: errorMessage(error), errors: {}, values };
  }
  return finish(profileId);
}

export async function saveConditionAction(
  _previous: ConditionFormState,
  formData: FormData,
): Promise<ConditionFormState> {
  const { supabase, profileId, recordId } = await context(formData);
  const values = {
    conditionText: text(formData, "conditionText"),
    onsetDate: text(formData, "onsetDate"),
  };

  const input = conditionSchema.safeParse(values);
  const errors = {
    ...(input.success ? {} : fieldErrors<ConditionValues>(input.error.issues)),
    ...badInputErrors<ConditionValues>(formData, {
      onsetDate: "Ngày khởi phát không hợp lệ.",
    }),
  };
  if (!input.success || Object.keys(errors).length > 0) {
    return { message: INVALID, errors, values };
  }

  const icd10Code =
    text(formData, "originalText") === input.data.conditionText
      ? text(formData, "icd10Code") || null
      : null;

  try {
    await saveCondition(supabase, profileId, input.data, recordId, recordId ? icd10Code : null);
  } catch (error) {
    return { message: errorMessage(error), errors: {}, values };
  }
  return finish(profileId);
}

async function deleteRecord(
  remove: typeof deleteAllergy,
  formData: FormData,
): Promise<DeleteState> {
  const { supabase, profileId, recordId } = await context(formData);
  if (!recordId) notFound();

  try {
    await remove(supabase, recordId);
  } catch (error) {
    return { message: errorMessage(error) };
  }
  return finish(profileId);
}

export async function deleteAllergyAction(
  _previous: DeleteState,
  formData: FormData,
): Promise<DeleteState> {
  return deleteRecord(deleteAllergy, formData);
}

export async function deleteConditionAction(
  _previous: DeleteState,
  formData: FormData,
): Promise<DeleteState> {
  return deleteRecord(deleteCondition, formData);
}
