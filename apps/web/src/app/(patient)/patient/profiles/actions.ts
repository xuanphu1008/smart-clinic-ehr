"use server";

import {
  createProfile,
  deleteProfile,
  errorMessage,
  fetchProfile,
  isProfileId,
  profileSchema,
  selfProfileSchema,
  updateProfile,
} from "@smart-clinic/shared";
import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { fieldErrors, type FormState } from "@/lib/form";
import { createClient } from "@/lib/supabase/server";

export type ProfileValues = {
  fullName: string;
  dateOfBirth: string;
  gender: string;
  relationship: string;
  phone: string;
  insuranceNumber: string;
};

export type ProfileFormState = FormState<ProfileValues>;
export type DeleteState = { message: string };

const INVALID = "Vui lòng kiểm tra lại các ô được báo lỗi.";

function readValues(formData: FormData): ProfileValues {
  const text = (name: string) => String(formData.get(name) ?? "");
  return {
    fullName: text("fullName"),
    dateOfBirth: text("dateOfBirth"),
    gender: text("gender"),
    relationship: text("relationship"),
    phone: text("phone"),
    insuranceNumber: text("insuranceNumber"),
  };
}

async function ownedProfile(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  formData: FormData,
) {
  const profileId = formData.get("profileId");
  const profile =
    isProfileId(profileId) && (await fetchProfile(supabase, userId, profileId));
  if (!profile || !profile.isOwner) notFound();
  return profile;
}

export async function createProfileAction(
  _previous: ProfileFormState,
  formData: FormData,
): Promise<ProfileFormState> {
  const user = await requireRole("patient");
  const values = readValues(formData);

  const input = profileSchema.safeParse(values);
  if (!input.success) {
    return {
      message: INVALID,
      errors: fieldErrors<ProfileValues>(input.error.issues),
      values,
    };
  }

  let profileId: string;
  try {
    profileId = await createProfile(await createClient(), user.id, input.data);
  } catch (error) {
    return { message: errorMessage(error), errors: {}, values };
  }

  revalidatePath("/patient", "layout");
  redirect(`/patient/profiles/${profileId}`);
}

export async function updateProfileAction(
  _previous: ProfileFormState,
  formData: FormData,
): Promise<ProfileFormState> {
  const user = await requireRole("patient");
  const supabase = await createClient();
  const profile = await ownedProfile(supabase, user.id, formData);
  const values = readValues(formData);

  const input = (
    profile.relationship === "self" ? selfProfileSchema : profileSchema
  ).safeParse(values);
  if (!input.success) {
    return {
      message: INVALID,
      errors: fieldErrors<ProfileValues>(input.error.issues),
      values,
    };
  }

  try {
    await updateProfile(supabase, profile.id, input.data);
  } catch (error) {
    return { message: errorMessage(error), errors: {}, values };
  }

  revalidatePath("/patient", "layout");
  redirect(`/patient/profiles/${profile.id}`);
}

export async function deleteProfileAction(
  _previous: DeleteState,
  formData: FormData,
): Promise<DeleteState> {
  const user = await requireRole("patient");
  const supabase = await createClient();
  const profile = await ownedProfile(supabase, user.id, formData);

  try {
    await deleteProfile(supabase, profile.id);
  } catch (error) {
    return { message: errorMessage(error) };
  }

  revalidatePath("/patient", "layout");
  redirect("/patient");
}
