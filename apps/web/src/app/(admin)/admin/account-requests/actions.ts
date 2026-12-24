"use server";

import { completeAccountDeletion, errorMessage, isProfileId } from "@smart-clinic/shared";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { GONE } from "@/lib/form";
import { createClient } from "@/lib/supabase/server";

export type CompleteState = { message: string };

export async function completeRequestAction(_previous: CompleteState, formData: FormData): Promise<CompleteState> {
  await requireRole("admin");
  const requestId = formData.get("requestId");
  if (!isProfileId(requestId)) return { message: GONE };

  try {
    await completeAccountDeletion(await createClient(), requestId);
  } catch (error) {
    return { message: errorMessage(error) };
  }

  revalidatePath("/admin/account-requests");
  return { message: "" };
}
