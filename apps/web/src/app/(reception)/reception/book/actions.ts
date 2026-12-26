"use server";

import {
  bookAppointment,
  bookingSchema,
  createWalkInProfile,
  errorMessage,
  isProfileId,
  phoneSchema,
  type ProfileSummary,
  searchProfilesForReception,
  unlinkWalkInProfile,
  walkInProfileSchema,
} from "@smart-clinic/shared";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { BookingFormState, BookingValues } from "@/components/booking-form";
import { requireRole } from "@/lib/auth";
import { fieldErrors, type FormState, GONE, INVALID } from "@/lib/form";
import { createClient } from "@/lib/supabase/server";

export type WalkInValues = {
  fullName: string;
  dateOfBirth: string;
  gender: string;
  phone: string;
  insuranceNumber: string;
};
export type WalkInFormState = FormState<WalkInValues>;
export type ProfileSearchState = { message: string; query: string; results: ProfileSummary[] };

export async function searchProfilesAction(_previous: ProfileSearchState, formData: FormData): Promise<ProfileSearchState> {
  await requireRole("receptionist");
  const query = String(formData.get("q") ?? "").trim();
  try {
    return { message: "", query, results: await searchProfilesForReception(await createClient(), query) };
  } catch (error) {
    return { message: errorMessage(error), query, results: [] };
  }
}

function readWalkInValues(formData: FormData): WalkInValues {
  const text = (name: string) => String(formData.get(name) ?? "");
  return {
    fullName: text("fullName"),
    dateOfBirth: text("dateOfBirth"),
    gender: text("gender"),
    phone: text("phone"),
    insuranceNumber: text("insuranceNumber"),
  };
}

export async function createWalkInProfileAction(
  _previous: WalkInFormState,
  formData: FormData,
): Promise<WalkInFormState> {
  await requireRole("receptionist");
  const values = readWalkInValues(formData);

  const input = walkInProfileSchema.safeParse(values);
  if (!input.success) {
    return { message: INVALID, errors: fieldErrors<WalkInValues>(input.error.issues), values };
  }

  let profileId: string;
  try {
    profileId = await createWalkInProfile(await createClient(), input.data);
  } catch (error) {
    return { message: errorMessage(error), errors: {}, values };
  }

  redirect(`/reception/book?profile=${profileId}`);
}

function readBookingValues(formData: FormData): BookingValues {
  return {
    profileId: String(formData.get("profileId") ?? ""),
    symptomsNote: String(formData.get("symptomsNote") ?? ""),
  };
}

export async function bookForPatientAction(
  _previous: BookingFormState,
  formData: FormData,
): Promise<BookingFormState> {
  await requireRole("receptionist");
  const doctorId = String(formData.get("doctorId") ?? "");
  const slot = String(formData.get("slot") ?? "");
  const [date, slotStart] = slot.split("|");
  const values = readBookingValues(formData);

  const input = bookingSchema.safeParse(values);
  if (!input.success || !date || !slotStart) {
    return { message: INVALID, errors: fieldErrors<BookingValues>(input.success ? [] : input.error.issues), values };
  }

  let bookingCode: string;
  try {
    bookingCode = await bookAppointment(await createClient(), {
      profileId: input.data.profileId,
      doctorId,
      date,
      slotStart,
      symptomsNote: input.data.symptomsNote || null,
    });
  } catch (error) {
    const message = (error as { message?: unknown } | null)?.message;
    if (String(message).startsWith("SLOT_")) revalidatePath("/reception/book");
    return { message: errorMessage(error), errors: {}, values };
  }

  revalidatePath("/reception");
  redirect(`/reception?code=${bookingCode}`);
}

export async function unlinkProfileAction(_previous: { message: string }, formData: FormData): Promise<{ message: string }> {
  await requireRole("receptionist");
  const profileId = String(formData.get("profileId") ?? "");
  const phone = phoneSchema.safeParse(String(formData.get("phone") ?? "").trim());
  if (!phone.success) return { message: phone.error.issues[0].message };
  if (!isProfileId(profileId)) return { message: GONE };

  try {
    await unlinkWalkInProfile(await createClient(), profileId, phone.data || undefined);
  } catch (error) {
    return { message: errorMessage(error) };
  }

  revalidatePath("/reception/book");
  return { message: "" };
}
