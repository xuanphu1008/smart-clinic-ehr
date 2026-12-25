"use server";

import {
  cancelAppointment,
  createDoctor,
  doctorSchema,
  editDoctorSchema,
  errorMessage,
  updateDoctor,
} from "@smart-clinic/shared";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { fieldErrors, type FormState, INVALID } from "@/lib/form";
import { createClient } from "@/lib/supabase/server";

export type DoctorValues = {
  userId: string;
  specialtyId: string;
  degree: string;
  licenseNumber: string;
  experienceYears: string;
  roomNumber: string;
  consultationFee: string;
  bio: string;
};

export type EditDoctorValues = Omit<DoctorValues, "userId"> & { isActive: string };

export type DoctorFormState = FormState<DoctorValues>;
export type EditDoctorFormState = FormState<EditDoctorValues>;

function readValues(formData: FormData): DoctorValues {
  const text = (name: string) => String(formData.get(name) ?? "");
  return {
    userId: text("userId"),
    specialtyId: text("specialtyId"),
    degree: text("degree"),
    licenseNumber: text("licenseNumber"),
    experienceYears: text("experienceYears"),
    roomNumber: text("roomNumber"),
    consultationFee: text("consultationFee"),
    bio: text("bio"),
  };
}

function readEditValues(formData: FormData): EditDoctorValues {
  const text = (name: string) => String(formData.get(name) ?? "");
  return {
    specialtyId: text("specialtyId"),
    degree: text("degree"),
    licenseNumber: text("licenseNumber"),
    experienceYears: text("experienceYears"),
    roomNumber: text("roomNumber"),
    consultationFee: text("consultationFee"),
    bio: text("bio"),
    isActive: formData.get("isActive") ? "on" : "",
  };
}

export async function createDoctorAction(
  _previous: DoctorFormState,
  formData: FormData,
): Promise<DoctorFormState> {
  await requireRole("admin");
  const values = readValues(formData);

  const input = doctorSchema.safeParse(values);
  if (!input.success) {
    return { message: INVALID, errors: fieldErrors<DoctorValues>(input.error.issues), values };
  }

  let doctorId: string;
  try {
    doctorId = await createDoctor(await createClient(), input.data);
  } catch (error) {
    return { message: errorMessage(error), errors: {}, values };
  }

  revalidatePath("/admin/doctors");
  redirect(`/admin/doctors/${doctorId}`);
}

export async function updateDoctorAction(
  _previous: EditDoctorFormState,
  formData: FormData,
): Promise<EditDoctorFormState> {
  await requireRole("admin");
  const doctorId = String(formData.get("doctorId") ?? "");
  const values = readEditValues(formData);

  const input = editDoctorSchema.safeParse(values);
  if (!input.success) {
    return { message: INVALID, errors: fieldErrors<EditDoctorValues>(input.error.issues), values };
  }

  try {
    await updateDoctor(await createClient(), doctorId, { ...input.data, isActive: values.isActive === "on" });
  } catch (error) {
    return { message: errorMessage(error), errors: {}, values };
  }

  revalidatePath("/admin/doctors");
  redirect(`/admin/doctors/${doctorId}`);
}

export async function cancelStuckVisitAction(
  _previous: { message: string },
  formData: FormData,
): Promise<{ message: string }> {
  await requireRole("admin");
  try {
    await cancelAppointment(
      await createClient(),
      String(formData.get("appointmentId") ?? ""),
      String(formData.get("reason") ?? ""),
    );
  } catch (error) {
    return { message: errorMessage(error) };
  }
  revalidatePath("/admin/doctors");
  return { message: "" };
}
