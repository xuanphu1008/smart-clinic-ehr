"use server";

import { bookAppointment, bookingSchema, errorMessage, fetchAppointmentIdByBookingCode } from "@smart-clinic/shared";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { fieldErrors, type FormState, INVALID } from "@/lib/form";
import { createClient } from "@/lib/supabase/server";

export type BookingValues = { profileId: string; symptomsNote: string };
export type BookingFormState = FormState<BookingValues>;

function readValues(formData: FormData): BookingValues {
  return {
    profileId: String(formData.get("profileId") ?? ""),
    symptomsNote: String(formData.get("symptomsNote") ?? ""),
  };
}

export async function bookAppointmentAction(
  _previous: BookingFormState,
  formData: FormData,
): Promise<BookingFormState> {
  await requireRole("patient");
  const doctorId = String(formData.get("doctorId") ?? "");
  const slot = String(formData.get("slot") ?? "");
  const [date, slotStart] = slot.split("|");
  const values = readValues(formData);

  const input = bookingSchema.safeParse(values);
  if (!input.success || !date || !slotStart) {
    return { message: INVALID, errors: fieldErrors<BookingValues>(input.success ? [] : input.error.issues), values };
  }

  let appointmentId: string;
  try {
    const supabase = await createClient();
    const bookingCode = await bookAppointment(supabase, {
      profileId: input.data.profileId,
      doctorId,
      date,
      slotStart,
      symptomsNote: input.data.symptomsNote || null,
    });
    appointmentId = await fetchAppointmentIdByBookingCode(supabase, bookingCode);
  } catch (error) {
    const message = (error as { message?: unknown } | null)?.message;
    if (message === "SLOT_FULL") {
      revalidatePath("/patient/appointments/new");
    }
    return { message: errorMessage(error), errors: {}, values };
  }

  revalidatePath("/patient/appointments");
  redirect(`/patient/appointments/${appointmentId}`);
}
