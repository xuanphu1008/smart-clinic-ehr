"use server";

import {
  errorMessage,
  isProfileId,
  linkWalkInProfile,
  type ProfileSummary,
  RELATIONSHIP_LABELS,
  searchProfilesForReception,
} from "@smart-clinic/shared";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export async function searchAccountsAction(query: string): Promise<ProfileSummary[]> {
  await requireRole("receptionist");
  return searchProfilesForReception(await createClient(), String(query), { accountsOnly: true });
}

export async function linkProfileAction(_previous: { message: string }, formData: FormData): Promise<{ message: string }> {
  await requireRole("receptionist");
  const profileId = String(formData.get("profileId") ?? "");
  const accountProfileId = String(formData.get("accountProfileId") ?? "");
  const chosen = String(formData.get("relationship") ?? "");
  const relationship = (Object.keys(RELATIONSHIP_LABELS) as (keyof typeof RELATIONSHIP_LABELS)[]).find(
    (value) => value === chosen,
  );
  if (!relationship) return { message: "Vui lòng chọn quan hệ." };
  if (!isProfileId(profileId) || !isProfileId(accountProfileId)) return { message: "Vui lòng chọn lại tài khoản." };

  try {
    await linkWalkInProfile(await createClient(), { profileId, accountProfileId, relationship });
  } catch (error) {
    return { message: errorMessage(error) };
  }

  revalidatePath("/reception/book");
  redirect(`/reception/link?profile=${profileId}&asked=${relationship}`);
}
