import { type Database, fetchProfile, isProfileId } from "@smart-clinic/shared";
import type { SupabaseClient } from "@supabase/supabase-js";
import { notFound } from "next/navigation";

export async function ownedProfile(
  supabase: SupabaseClient<Database>,
  userId: string,
  formData: FormData,
) {
  const profileId = formData.get("profileId");
  const profile =
    isProfileId(profileId) && (await fetchProfile(supabase, userId, profileId));
  if (!profile || !profile.isOwner) notFound();
  return profile;
}
