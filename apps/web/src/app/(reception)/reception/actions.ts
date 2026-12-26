"use server";

import {
  callPatient,
  cancelAppointment,
  checkIn,
  errorMessage,
  fetchReceptionAppointments,
  todayInVietnam,
} from "@smart-clinic/shared";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export type CheckInResult = { profileFullName?: string; doctorFullName?: string; queueNumber: number | null };
export type CheckInState = { message: string; result: CheckInResult | null };

export async function checkInAction(_previous: CheckInState, formData: FormData): Promise<CheckInState> {
  await requireRole("receptionist");
  const code = String(formData.get("code") ?? "").trim();
  if (!code) return { message: "Vui lòng nhập mã phiếu khám.", result: null };

  const supabase = await createClient();
  let transition: Awaited<ReturnType<typeof checkIn>>;
  try {
    transition = await checkIn(supabase, code);
  } catch (error) {
    return { message: errorMessage(error), result: null };
  }

  revalidatePath("/reception");
  const list = await fetchReceptionAppointments(supabase, todayInVietnam()).catch(() => []);
  const match = list.find((appointment) => appointment.id === transition.id);
  return {
    message: "",
    result: {
      profileFullName: match?.profileFullName,
      doctorFullName: match?.doctorFullName,
      queueNumber: transition.queueNumber,
    },
  };
}

export type ActionState = { message: string };

export async function callPatientAction(_previous: ActionState, formData: FormData): Promise<ActionState> {
  await requireRole("receptionist");
  const appointmentId = String(formData.get("appointmentId") ?? "");

  try {
    await callPatient(await createClient(), appointmentId);
  } catch (error) {
    return { message: errorMessage(error) };
  }

  revalidatePath("/reception");
  return { message: "" };
}

export async function cancelAtDeskAction(_previous: ActionState, formData: FormData): Promise<ActionState> {
  await requireRole("receptionist");
  const appointmentId = String(formData.get("appointmentId") ?? "");
  const reason = String(formData.get("reason") ?? "");

  try {
    await cancelAppointment(await createClient(), appointmentId, reason);
  } catch (error) {
    return { message: errorMessage(error) };
  }

  revalidatePath("/reception");
  return { message: "" };
}
