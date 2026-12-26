"use server";

import { bookAppointment, bookingSchema, errorMessage, fetchAppointmentIdByBookingCode } from "@smart-clinic/shared";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { BookingFormState, BookingValues } from "@/components/booking-form";
import { requireRole } from "@/lib/auth";
import { fieldErrors, INVALID } from "@/lib/form";
import { createClient } from "@/lib/supabase/server";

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

  const supabase = await createClient();
  let bookingCode: string;
  try {
    bookingCode = await bookAppointment(supabase, {
      profileId: input.data.profileId,
      doctorId,
      date,
      slotStart,
      symptomsNote: input.data.symptomsNote || null,
    });
  } catch (error) {
    const message = (error as { message?: unknown } | null)?.message;
    if (String(message).startsWith("SLOT_")) {
      revalidatePath("/patient/appointments/new");
    }
    return { message: errorMessage(error), errors: {}, values };
  }

  revalidatePath("/patient/appointments");
  const appointmentId = await fetchAppointmentIdByBookingCode(supabase, bookingCode).catch(() => "");
  redirect(`/patient/appointments/${appointmentId}`);
}
