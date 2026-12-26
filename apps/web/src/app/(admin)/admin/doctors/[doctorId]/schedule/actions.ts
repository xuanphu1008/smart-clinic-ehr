"use server";

import {
  addScheduleException,
  deactivateDoctorSchedule,
  deleteScheduleException,
  errorMessage,
  fetchExceptions,
  fetchSchedules,
  isProfileId,
  saveDoctorSchedule,
  scheduleExceptionSchema,
  scheduleSchema,
} from "@smart-clinic/shared";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { fieldErrors, type FormState, GONE, INVALID } from "@/lib/form";
import { createClient } from "@/lib/supabase/server";

export type ScheduleValues = {
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  slotDurationMinutes: string;
  maxPatientsPerSlot: string;
};
export type ScheduleFormState = FormState<ScheduleValues> & { savedAt: number };
export type DeleteState = { message: string };

function readScheduleValues(formData: FormData): ScheduleValues {
  const text = (name: string) => String(formData.get(name) ?? "");
  return {
    dayOfWeek: text("dayOfWeek"),
    startTime: text("startTime"),
    endTime: text("endTime"),
    slotDurationMinutes: text("slotDurationMinutes"),
    maxPatientsPerSlot: text("maxPatientsPerSlot"),
  };
}

export async function saveScheduleAction(
  _previous: ScheduleFormState,
  formData: FormData,
): Promise<ScheduleFormState> {
  await requireRole("admin");
  const doctorId = String(formData.get("doctorId") ?? "");
  const scheduleId = String(formData.get("scheduleId") ?? "") || undefined;
  const values = readScheduleValues(formData);

  const input = scheduleSchema.safeParse(values);
  if (!input.success) {
    return { message: INVALID, errors: fieldErrors<ScheduleValues>(input.error.issues), values, savedAt: 0 };
  }

  try {
    await saveDoctorSchedule(await createClient(), { doctorId, id: scheduleId, ...input.data });
  } catch (error) {
    return { message: errorMessage(error), errors: {}, values, savedAt: 0 };
  }

  revalidatePath(`/admin/doctors/${doctorId}/schedule`);
  return {
    message: "",
    errors: {},
    values: { dayOfWeek: "", startTime: "", endTime: "", slotDurationMinutes: "", maxPatientsPerSlot: "" },
    savedAt: Date.now(),
  };
}

export type ExceptionValues = { exceptionDate: string; reason: string; startTime: string; endTime: string };
export type ExceptionFormState = FormState<ExceptionValues> & { needsConfirm: boolean };

function readExceptionValues(formData: FormData): ExceptionValues {
  const text = (name: string) => String(formData.get(name) ?? "");
  return {
    exceptionDate: text("exceptionDate"),
    reason: text("reason"),
    startTime: text("startTime"),
    endTime: text("endTime"),
  };
}

async function submitException(
  doctorId: string,
  values: ExceptionValues,
  cancelConfirmed: boolean,
): Promise<ExceptionFormState> {
  const input = scheduleExceptionSchema.safeParse(values);
  if (!input.success) {
    return { message: INVALID, errors: fieldErrors<ExceptionValues>(input.error.issues), values, needsConfirm: false };
  }

  try {
    await addScheduleException(await createClient(), {
      doctorId,
      exceptionDate: input.data.exceptionDate,
      reason: input.data.reason,
      startTime: input.data.startTime,
      endTime: input.data.endTime,
      cancelConfirmed,
    });
  } catch (error) {
    const message = (error as { message?: unknown } | null)?.message;
    if (message === "EXCEPTION_CONFLICTS_WITH_BOOKINGS") {
      return { message: errorMessage(error), errors: {}, values, needsConfirm: true };
    }
    return { message: errorMessage(error), errors: {}, values, needsConfirm: false };
  }

  revalidatePath(`/admin/doctors/${doctorId}/schedule`);
  return { message: "", errors: {}, values: { exceptionDate: "", reason: "", startTime: "", endTime: "" }, needsConfirm: false };
}

export async function addExceptionAction(
  previous: ExceptionFormState,
  formData: FormData,
): Promise<ExceptionFormState> {
  await requireRole("admin");
  const doctorId = String(formData.get("doctorId") ?? "");
  const values = readExceptionValues(formData);
  const { exceptionDate, startTime, endTime } = previous.values;
  const unchanged = values.exceptionDate === exceptionDate && values.startTime === startTime && values.endTime === endTime;
  const cancelConfirmed = formData.get("cancelConfirmed") === "true" && previous.needsConfirm && unchanged;
  return submitException(doctorId, values, cancelConfirmed);
}

export async function deleteExceptionAction(_previous: DeleteState, formData: FormData): Promise<DeleteState> {
  await requireRole("admin");
  const supabase = await createClient();
  const doctorId = String(formData.get("doctorId") ?? "");
  const exceptionId = formData.get("exceptionId");

  try {
    const exceptions = await fetchExceptions(supabase, doctorId);
    if (!isProfileId(exceptionId) || !exceptions.some((item) => item.id === exceptionId)) {
      revalidatePath(`/admin/doctors/${doctorId}/schedule`);
      return { message: GONE };
    }
    await deleteScheduleException(supabase, exceptionId);
  } catch (error) {
    return { message: errorMessage(error) };
  }

  revalidatePath(`/admin/doctors/${doctorId}/schedule`);
  return { message: "" };
}

export async function deactivateScheduleAction(_previous: DeleteState, formData: FormData): Promise<DeleteState> {
  await requireRole("admin");
  const supabase = await createClient();
  const doctorId = String(formData.get("doctorId") ?? "");
  const scheduleId = formData.get("scheduleId");

  try {
    const schedules = await fetchSchedules(supabase, doctorId);
    if (!isProfileId(scheduleId) || !schedules.some((item) => item.id === scheduleId)) {
      revalidatePath(`/admin/doctors/${doctorId}/schedule`);
      return { message: GONE };
    }
    await deactivateDoctorSchedule(supabase, scheduleId);
  } catch (error) {
    return { message: errorMessage(error) };
  }

  revalidatePath(`/admin/doctors/${doctorId}/schedule`);
  return { message: "" };
}
