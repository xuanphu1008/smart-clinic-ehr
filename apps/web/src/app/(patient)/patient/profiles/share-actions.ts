"use server";

import {
  createShareLink,
  errorMessage,
  fetchShareLinks,
  isProfileId,
  revokeShareLink,
} from "@smart-clinic/shared";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { DeleteState } from "./actions";
import { ownedProfile } from "./owned-profile";

export type CreateLinkResult = {
  message: string;
  id: string;
  token: string;
  expiresAt: string;
  expiresInSeconds: number;
};

const GONE = "Mục này không còn. Vui lòng tải lại trang.";
const DURATIONS = { "30": 30, "1440": 1440 } as const;

const FAILED = { id: "", token: "", expiresAt: "", expiresInSeconds: 0 };

export async function createShareLinkAction(
  formData: FormData,
): Promise<CreateLinkResult> {
  const user = await requireRole("patient");
  const supabase = await createClient();
  const profile = await ownedProfile(supabase, user.id, formData);
  const duration = String(formData.get("minutes"));

  if (!Object.hasOwn(DURATIONS, duration)) {
    return { message: "Vui lòng chọn thời hạn.", ...FAILED };
  }

  let created;
  try {
    created = await createShareLink(
      supabase,
      profile.id,
      DURATIONS[duration as keyof typeof DURATIONS],
    );
  } catch (error) {
    return { message: errorMessage(error), ...FAILED };
  }

  revalidatePath("/patient", "layout");
  const remaining = Math.floor((Date.parse(created.expiresAt) - Date.now()) / 1000);
  return { message: "", ...created, expiresInSeconds: Math.max(0, remaining) };
}

export async function revokeShareLinkAction(
  _previous: DeleteState,
  formData: FormData,
): Promise<DeleteState> {
  const user = await requireRole("patient");
  const supabase = await createClient();
  const profile = await ownedProfile(supabase, user.id, formData);
  const linkId = formData.get("linkId");

  try {
    const links = await fetchShareLinks(supabase, profile.id);
    if (!isProfileId(linkId) || !links.some((link) => link.id === linkId)) {
      revalidatePath("/patient", "layout");
      return { message: GONE };
    }
    await revokeShareLink(supabase, linkId);
  } catch (error) {
    return { message: errorMessage(error) };
  }

  revalidatePath("/patient", "layout");
  return { message: "" };
}
