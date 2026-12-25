"use server";

import { callPatient, errorMessage, sendToTesting } from "@smart-clinic/shared";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type ActionState = { message: string };

export async function callPatientAction(_previous: ActionState, formData: FormData): Promise<ActionState> {
  await requireRole("doctor");
  const appointmentId = String(formData.get("appointmentId") ?? "");

  try {
    await callPatient(await createClient(), appointmentId);
  } catch (error) {
    return { message: errorMessage(error) };
  }

  revalidatePath("/doctor");
  redirect(`/doctor/encounters/${appointmentId}`);
}

export async function sendToTestingAction(_previous: ActionState, formData: FormData): Promise<ActionState> {
  await requireRole("doctor");
  const appointmentId = String(formData.get("appointmentId") ?? "");

  try {
    await sendToTesting(await createClient(), appointmentId);
  } catch (error) {
    return { message: errorMessage(error) };
  }

  revalidatePath("/doctor");
  return { message: "" };
}
