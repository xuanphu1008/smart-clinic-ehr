"use server";

import {
  errorMessage,
  fetchStaffInvitations,
  inviteStaff,
  isProfileId,
  revokeStaffInvitation,
  setStaffActive,
  staffInviteSchema,
} from "@smart-clinic/shared";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { fieldErrors, type FormState, GONE, INVALID } from "@/lib/form";
import { createClient } from "@/lib/supabase/server";

export type StaffInviteValues = { email: string; role: string; fullName: string };
export type StaffInviteFormState = FormState<StaffInviteValues> & { sentTo: string };
export type RevokeState = { message: string };

function readValues(formData: FormData): StaffInviteValues {
  const text = (name: string) => String(formData.get(name) ?? "");
  return { email: text("email"), role: text("role"), fullName: text("fullName") };
}

export async function inviteStaffAction(
  _previous: StaffInviteFormState,
  formData: FormData,
): Promise<StaffInviteFormState> {
  await requireRole("admin");
  const values = readValues(formData);

  const input = staffInviteSchema.safeParse(values);
  if (!input.success) {
    return { message: INVALID, errors: fieldErrors<StaffInviteValues>(input.error.issues), values, sentTo: "" };
  }

  try {
    await inviteStaff(await createClient(), input.data);
  } catch (error) {
    return { message: errorMessage(error), errors: {}, values, sentTo: "" };
  }

  revalidatePath("/admin/staff");
  return { message: "", errors: {}, values: { email: "", role: "", fullName: "" }, sentTo: input.data.email };
}

export async function setStaffActiveAction(_previous: RevokeState, formData: FormData): Promise<RevokeState> {
  await requireRole("admin");
  try {
    await setStaffActive(await createClient(), String(formData.get("userId")), formData.get("isActive") === "true");
  } catch (error) {
    return { message: errorMessage(error) };
  } finally {
    revalidatePath("/admin/staff");
  }
  return { message: "" };
}

export async function revokeInvitationAction(_previous: RevokeState, formData: FormData): Promise<RevokeState> {
  await requireRole("admin");
  const supabase = await createClient();
  const invitationId = formData.get("invitationId");

  try {
    const invitations = await fetchStaffInvitations(supabase);
    if (!isProfileId(invitationId) || !invitations.some((i) => i.id === invitationId)) {
      revalidatePath("/admin/staff");
      return { message: GONE };
    }
    await revokeStaffInvitation(supabase, invitationId);
  } catch (error) {
    return { message: errorMessage(error) };
  }

  revalidatePath("/admin/staff");
  return { message: "" };
}
