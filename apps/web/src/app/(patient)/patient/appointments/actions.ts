"use server";

import { cancelAppointment, errorMessage, fetchAppointment, isProfileId } from "@smart-clinic/shared";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type CancelState = { message: string };

export async function cancelAppointmentAction(_previous: CancelState, formData: FormData): Promise<CancelState> {
  await requireRole("patient");
  const supabase = await createClient();
  const appointmentId = formData.get("appointmentId");
  const reason = String(formData.get("reason") ?? "");

  if (!isProfileId(appointmentId)) {
    return { message: errorMessage({ message: "APPOINTMENT_NOT_FOUND" }) };
  }

  const existing = await fetchAppointment(supabase, appointmentId);
  if (!existing) {
    return { message: errorMessage({ message: "APPOINTMENT_NOT_FOUND" }) };
  }

  try {
    await cancelAppointment(supabase, appointmentId, reason);
  } catch (error) {
    return { message: errorMessage(error) };
  }

  revalidatePath("/patient/appointments");
  redirect("/patient/appointments");
}
