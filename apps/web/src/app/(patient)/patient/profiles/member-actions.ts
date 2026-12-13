"use server";

import {
  emailSchema,
  errorMessage,
  fetchMembers,
  inviteMember,
  isProfileId,
  respondInvitation,
  revokeMember,
} from "@smart-clinic/shared";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { fieldErrors, type FormState } from "@/lib/form";
import { createClient } from "@/lib/supabase/server";
import type { DeleteState } from "./actions";
import { ownedProfile } from "./owned-profile";

export type InviteValues = { email: string };
export type InviteFormState = FormState<InviteValues> & { sentTo: string };
export type RespondState = { message: string };

const GONE = "Mục này không còn. Vui lòng tải lại trang.";

export async function inviteMemberAction(
  _previous: InviteFormState,
  formData: FormData,
): Promise<InviteFormState> {
  const user = await requireRole("patient");
  const supabase = await createClient();
  const profile = await ownedProfile(supabase, user.id, formData);
  const values = { email: String(formData.get("email") ?? "").trim() };

  const input = emailSchema.safeParse(values.email);
  if (!input.success) {
    return {
      message: "",
      errors: fieldErrors<InviteValues>([
        { path: ["email"], message: input.error.issues[0].message },
      ]),
      values,
      sentTo: "",
    };
  }

  try {
    await inviteMember(supabase, profile.id, input.data);
  } catch (error) {
    return { message: errorMessage(error), errors: {}, values, sentTo: "" };
  }

  revalidatePath("/patient", "layout");
  return { message: "", errors: {}, values: { email: "" }, sentTo: input.data };
}

export async function revokeMemberAction(
  _previous: DeleteState,
  formData: FormData,
): Promise<DeleteState> {
  const user = await requireRole("patient");
  const supabase = await createClient();
  const profile = await ownedProfile(supabase, user.id, formData);
  const memberId = formData.get("memberId");

  try {
    const members = await fetchMembers(supabase, profile.id);
    if (!isProfileId(memberId) || !members.some((m) => m.id === memberId)) {
      revalidatePath("/patient", "layout");
      return { message: GONE };
    }
    await revokeMember(supabase, memberId);
  } catch (error) {
    return { message: errorMessage(error) };
  }

  revalidatePath("/patient", "layout");
  return { message: "" };
}

export async function respondInvitationAction(
  _previous: RespondState,
  formData: FormData,
): Promise<RespondState> {
  await requireRole("patient");
  const invitationId = formData.get("invitationId");
  const decision = formData.get("decision");
  if (!isProfileId(invitationId) || (decision !== "accept" && decision !== "decline")) {
    return { message: errorMessage({ message: "INVITATION_NOT_FOUND" }) };
  }

  let message = "";
  try {
    await respondInvitation(await createClient(), invitationId, decision === "accept");
  } catch (error) {
    message = errorMessage(error);
  }

  revalidatePath("/patient", "layout");
  return { message };
}
