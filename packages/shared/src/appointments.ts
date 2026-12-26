import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { emailSchema, todayInVietnam } from './auth';
import type { Database } from './database.types';

type AppRole = Database['public']['Enums']['app_role'];
type AppointmentStatus = Database['public']['Enums']['appointment_status'];

export type Specialty = { id: string; code: string; name: string };

export type DoctorDirectoryEntry = {
  id: string;
  userId: string;
  fullName: string;
  specialtyId: string;
  specialtyCode: string;
  specialtyName: string;
  degree: string | null;
  experienceYears: number;
  roomNumber: string | null;
  consultationFee: number;
  bio: string | null;
  isActive: boolean;
};

export type DoctorCandidate = { id: string; fullName: string; email: string };

export type DaySlots = { date: string; slots: { start: string; end: string; remaining: number }[] };

export type Appointment = {
  id: string;
  bookingCode: string;
  profileId: string;
  doctorId: string;
  doctorFullName: string | null;
  specialtyName: string | null;
  appointmentDate: string;
  slotStartTime: string;
  slotEndTime: string;
  symptomsNote: string | null;
  queueNumber: number | null;
  status: AppointmentStatus;
  checkedInAt: string | null;
  calledAt: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  cancelReason: string | null;
};

export type DoctorSchedule = {
  id: string;
  doctorId: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  slotDurationMinutes: number;
  maxPatientsPerSlot: number;
};

export type ScheduleException = {
  id: string;
  doctorId: string;
  exceptionDate: string;
  startTime: string | null;
  endTime: string | null;
  reason: string;
};

export type StaffInvitation = {
  id: string;
  email: string;
  role: AppRole;
  fullName: string;
  expiresAt: string;
  consumedAt: string | null;
};

export type DoctorInput = {
  userId: string;
  specialtyId: string;
  degree?: string | null;
  licenseNumber?: string | null;
  experienceYears: number;
  roomNumber?: string | null;
  consultationFee: number;
  bio?: string | null;
};

export const staffInviteSchema = z.object({
  email: emailSchema,
  role: z.enum(['receptionist', 'doctor', 'admin'], 'Vui lòng chọn vai trò.'),
  fullName: z.string().trim().min(1, 'Vui lòng nhập họ và tên.').max(200, 'Họ và tên quá dài.'),
});
export type StaffInviteInput = z.infer<typeof staffInviteSchema>;

const FEE_MESSAGE = 'Phí khám là số nguyên, tối đa 12 chữ số, có thể dùng dấu chấm ngăn nghìn.';
const EXPERIENCE_MESSAGE = 'Số năm kinh nghiệm từ 0 đến 70.';

function moneySchema(message: string) {
  return z
    .string()
    .trim()
    .transform((value, ctx) => {
      const normalized = value.replace(/[.,\s]/g, '');
      if (!/^\d{1,12}$/.test(normalized)) {
        ctx.addIssue({ code: 'custom', message });
        return z.NEVER;
      }
      return Number(normalized);
    });
}

function experienceSchema(message: string) {
  return z
    .string()
    .trim()
    .transform((value, ctx) => {
      if (!/^\d{1,2}$/.test(value) || Number(value) > 70) {
        ctx.addIssue({ code: 'custom', message });
        return z.NEVER;
      }
      return Number(value);
    });
}

export const doctorSchema = z.object({
  userId: z.guid('Vui lòng chọn tài khoản.'),
  specialtyId: z.guid('Vui lòng chọn chuyên khoa.'),
  degree: z.string().trim().max(100, 'Học vị tối đa 100 ký tự.'),
  licenseNumber: z.string().trim().max(50, 'Số chứng chỉ tối đa 50 ký tự.'),
  experienceYears: experienceSchema(EXPERIENCE_MESSAGE),
  roomNumber: z.string().trim().max(20, 'Số phòng tối đa 20 ký tự.'),
  consultationFee: moneySchema(FEE_MESSAGE),
  bio: z.string().trim().max(1000, 'Giới thiệu tối đa 1000 ký tự.'),
});
export const editDoctorSchema = doctorSchema.omit({ userId: true });
export type DoctorFormInput = z.output<typeof doctorSchema>;
export type EditDoctorFormInput = z.output<typeof editDoctorSchema>;

export const scheduleSchema = z.object({
  dayOfWeek: z.enum(['0', '1', '2', '3', '4', '5', '6'], 'Vui lòng chọn thứ.').transform(Number),
  startTime: z.string().regex(/^\d{2}:\d{2}$/, 'Vui lòng nhập giờ bắt đầu.'),
  endTime: z.string().regex(/^\d{2}:\d{2}$/, 'Vui lòng nhập giờ kết thúc.'),
  slotDurationMinutes: z.enum(['15', '20', '30'], 'Vui lòng chọn độ dài khung giờ.').transform(Number),
  maxPatientsPerSlot: z
    .string()
    .regex(/^[1-9]\d{0,2}$/, 'Số bệnh nhân mỗi khung giờ phải từ 1 trở lên.')
    .transform(Number),
});
export type ScheduleFormInput = z.output<typeof scheduleSchema>;

export const scheduleExceptionSchema = z
  .object({
    exceptionDate: z.iso.date('Vui lòng chọn ngày.'),
    reason: z.string().trim().min(1, 'Vui lòng nhập lý do.').max(200, 'Lý do tối đa 200 ký tự.'),
    startTime: z.union([
      z.literal('').transform(() => null),
      z.string().regex(/^\d{2}:\d{2}$/, 'Giờ bắt đầu không hợp lệ.'),
    ]),
    endTime: z.union([
      z.literal('').transform(() => null),
      z.string().regex(/^\d{2}:\d{2}$/, 'Giờ kết thúc không hợp lệ.'),
    ]),
  })
  .refine((value) => (value.startTime === null) === (value.endTime === null), {
    path: ['endTime'],
    message: 'Nhập cả giờ bắt đầu và kết thúc, hoặc để trống cả hai (nghỉ cả ngày).',
  });
export type ScheduleExceptionFormInput = z.output<typeof scheduleExceptionSchema>;

export const bookingSchema = z.object({
  profileId: z.guid('Vui lòng chọn hồ sơ.'),
  symptomsNote: z.string().trim().max(500, 'Ghi chú triệu chứng tối đa 500 ký tự.'),
});
export type BookingFormInput = z.output<typeof bookingSchema>;

const DOCTOR_DIRECTORY_COLUMNS =
  'id, user_id, full_name, specialty_id, specialty_code, specialty_name, degree, experience_years, room_number, consultation_fee, bio, is_active';

function toDoctorDirectoryEntry(
  row: Database['public']['Views']['doctors_directory']['Row'],
): DoctorDirectoryEntry {
  return {
    id: row.id,
    userId: row.user_id,
    fullName: row.full_name,
    specialtyId: row.specialty_id,
    specialtyCode: row.specialty_code,
    specialtyName: row.specialty_name,
    degree: row.degree,
    experienceYears: row.experience_years,
    roomNumber: row.room_number,
    consultationFee: row.consultation_fee,
    bio: row.bio,
    isActive: row.is_active,
  };
}

export async function fetchSpecialties(client: SupabaseClient<Database>): Promise<Specialty[]> {
  const { data, error } = await client.from('specialties').select('id, code, name').eq('is_active', true).order('name');
  if (error) throw error;
  return data;
}

export async function fetchDoctors(
  client: SupabaseClient<Database>,
  options: { specialtyId?: string; activeOnly?: boolean } = {},
): Promise<DoctorDirectoryEntry[]> {
  let query = client.from('doctors_directory').select(DOCTOR_DIRECTORY_COLUMNS);
  if (options.specialtyId) query = query.eq('specialty_id', options.specialtyId);
  if (options.activeOnly) query = query.eq('is_active', true);
  const { data, error } = await query.order('full_name');
  if (error) throw error;
  return data.map(toDoctorDirectoryEntry);
}

export async function fetchDoctor(client: SupabaseClient<Database>, doctorId: string): Promise<DoctorDirectoryEntry | null> {
  const { data, error } = await client
    .from('doctors_directory')
    .select(DOCTOR_DIRECTORY_COLUMNS)
    .eq('id', doctorId)
    .maybeSingle();
  if (error) throw error;
  return data && toDoctorDirectoryEntry(data);
}

export type DoctorRecord = {
  id: string;
  userId: string;
  accountFullName: string;
  specialtyId: string;
  degree: string | null;
  licenseNumber: string | null;
  experienceYears: number;
  roomNumber: string | null;
  consultationFee: number;
  bio: string | null;
  isActive: boolean;
};

export async function fetchDoctorRecord(client: SupabaseClient<Database>, doctorId: string): Promise<DoctorRecord | null> {
  const { data, error } = await client
    .from('doctors')
    .select('id, user_id, specialty_id, degree, license_number, experience_years, room_number, consultation_fee, bio, is_active')
    .eq('id', doctorId)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;

  const { data: account, error: accountError } = await client
    .from('users')
    .select('full_name')
    .eq('id', data.user_id)
    .maybeSingle();
  if (accountError) throw accountError;

  return {
    id: data.id,
    userId: data.user_id,
    accountFullName: account?.full_name ?? '',
    specialtyId: data.specialty_id,
    degree: data.degree,
    licenseNumber: data.license_number,
    experienceYears: data.experience_years,
    roomNumber: data.room_number,
    consultationFee: data.consultation_fee,
    bio: data.bio,
    isActive: data.is_active,
  };
}

export async function fetchDoctorCandidates(client: SupabaseClient<Database>): Promise<DoctorCandidate[]> {
  const { data: assigned, error: assignedError } = await client.from('doctors').select('user_id');
  if (assignedError) throw assignedError;

  const excluded = assigned.map((row) => row.user_id);
  let query = client.from('users').select('id, full_name, email').eq('role', 'doctor');
  if (excluded.length > 0) query = query.not('id', 'in', `(${excluded.join(',')})`);
  const { data, error } = await query.order('full_name');
  if (error) throw error;
  return data.map((row) => ({ id: row.id, fullName: row.full_name, email: row.email }));
}

function mapDoctorError(error: { code?: string; message?: string }): Error {
  if (error.code === '23505' && error.message?.includes('license_number')) {
    return new Error('LICENSE_NUMBER_TAKEN');
  }
  return error as unknown as Error;
}

export async function createDoctor(client: SupabaseClient<Database>, input: DoctorInput): Promise<string> {
  const { data, error } = await client
    .from('doctors')
    .insert({
      user_id: input.userId,
      specialty_id: input.specialtyId,
      degree: input.degree || null,
      license_number: input.licenseNumber || null,
      experience_years: input.experienceYears,
      room_number: input.roomNumber || null,
      consultation_fee: input.consultationFee,
      bio: input.bio || null,
    })
    .select('id')
    .single();
  if (error) throw mapDoctorError(error);
  return data.id;
}

export async function updateDoctor(
  client: SupabaseClient<Database>,
  doctorId: string,
  input: Omit<DoctorInput, 'userId'> & { isActive: boolean },
): Promise<void> {
  const { data, error } = await client
    .from('doctors')
    .update({
      specialty_id: input.specialtyId,
      degree: input.degree || null,
      license_number: input.licenseNumber || null,
      experience_years: input.experienceYears,
      room_number: input.roomNumber || null,
      consultation_fee: input.consultationFee,
      bio: input.bio || null,
      is_active: input.isActive,
    })
    .eq('id', doctorId)
    .select('id');
  if (error) throw mapDoctorError(error);
  if (data.length === 0) throw new Error('DOCTOR_NOT_FOUND');
}

function addDays(date: string, days: number): string {
  const parsed = new Date(`${date}T00:00:00Z`);
  parsed.setUTCDate(parsed.getUTCDate() + days);
  return parsed.toISOString().slice(0, 10);
}

const slotRows = z.array(
  z.object({
    slot_date: z.iso.date(),
    slot_start: z.string(),
    slot_end: z.string(),
    remaining: z.number(),
  }),
);

export async function fetchAvailableSlots(client: SupabaseClient<Database>, doctorId: string): Promise<DaySlots[]> {
  const from = todayInVietnam();
  const to = addDays(from, 30);
  const { data, error } = await client.rpc('get_available_slots', { p_doctor_id: doctorId, p_from: from, p_to: to });
  if (error) throw error;

  const parsed = slotRows.safeParse(data);
  if (!parsed.success) throw new Error('AVAILABLE_SLOTS_SHAPE');

  const byDate = new Map<string, DaySlots['slots']>();
  for (const row of parsed.data) {
    const slots = byDate.get(row.slot_date) ?? [];
    slots.push({ start: row.slot_start, end: row.slot_end, remaining: row.remaining });
    byDate.set(row.slot_date, slots);
  }

  return [...byDate.entries()]
    .filter(([, slots]) => slots.some((slot) => slot.remaining > 0))
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, slots]) => ({ date, slots }));
}

const APPOINTMENT_COLUMNS =
  'id, booking_code, profile_id, doctor_id, appointment_date, slot_start_time, slot_end_time, symptoms_note, queue_number, status, checked_in_at, called_at, completed_at, cancelled_at, cancel_reason';

type AppointmentRow = Pick<
  Database['public']['Tables']['appointments']['Row'],
  | 'id'
  | 'booking_code'
  | 'profile_id'
  | 'doctor_id'
  | 'appointment_date'
  | 'slot_start_time'
  | 'slot_end_time'
  | 'symptoms_note'
  | 'queue_number'
  | 'status'
  | 'checked_in_at'
  | 'called_at'
  | 'completed_at'
  | 'cancelled_at'
  | 'cancel_reason'
>;

async function fetchDoctorNames(
  client: SupabaseClient<Database>,
  doctorIds: string[],
): Promise<Map<string, { fullName: string; specialtyName: string }>> {
  if (doctorIds.length === 0) return new Map();
  const { data, error } = await client.from('doctors_directory').select('id, full_name, specialty_name').in('id', doctorIds);
  if (error) throw error;
  return new Map(data.map((row) => [row.id, { fullName: row.full_name, specialtyName: row.specialty_name }]));
}

function toAppointment(row: AppointmentRow, doctor: { fullName: string; specialtyName: string } | undefined): Appointment {
  return {
    id: row.id,
    bookingCode: row.booking_code,
    profileId: row.profile_id,
    doctorId: row.doctor_id,
    doctorFullName: doctor?.fullName ?? null,
    specialtyName: doctor?.specialtyName ?? null,
    appointmentDate: row.appointment_date,
    slotStartTime: row.slot_start_time,
    slotEndTime: row.slot_end_time,
    symptomsNote: row.symptoms_note,
    queueNumber: row.queue_number,
    status: row.status,
    checkedInAt: row.checked_in_at,
    calledAt: row.called_at,
    completedAt: row.completed_at,
    cancelledAt: row.cancelled_at,
    cancelReason: row.cancel_reason,
  };
}

export async function fetchAppointments(client: SupabaseClient<Database>, profileIds: string[]): Promise<Appointment[]> {
  if (profileIds.length === 0) return [];

  const { data, error } = await client
    .from('appointments')
    .select(APPOINTMENT_COLUMNS)
    .in('profile_id', profileIds)
    .order('appointment_date', { ascending: false })
    .order('slot_start_time', { ascending: false });
  if (error) throw error;

  const doctors = await fetchDoctorNames(client, [...new Set(data.map((row) => row.doctor_id))]);
  return data.map((row) => toAppointment(row, doctors.get(row.doctor_id)));
}

export async function fetchAppointment(client: SupabaseClient<Database>, appointmentId: string): Promise<Appointment | null> {
  const { data, error } = await client.from('appointments').select(APPOINTMENT_COLUMNS).eq('id', appointmentId).maybeSingle();
  if (error) throw error;
  if (!data) return null;

  const doctors = await fetchDoctorNames(client, [data.doctor_id]);
  return toAppointment(data, doctors.get(data.doctor_id));
}

export async function bookAppointment(
  client: SupabaseClient<Database>,
  input: { profileId: string; doctorId: string; date: string; slotStart: string; symptomsNote?: string | null },
): Promise<string> {
  const { data, error } = await client.rpc('book_appointment', {
    p_profile_id: input.profileId,
    p_doctor_id: input.doctorId,
    p_date: input.date,
    p_slot_start: input.slotStart,
    p_symptoms_note: input.symptomsNote || undefined,
  });
  if (error) throw error;
  return data;
}

export async function cancelAppointment(client: SupabaseClient<Database>, appointmentId: string, reason: string): Promise<void> {
  const { error } = await client.rpc('cancel_appointment', { p_id: appointmentId, p_reason: reason });
  if (error) throw error;
}

export async function fetchAppointmentIdByBookingCode(client: SupabaseClient<Database>, bookingCode: string): Promise<string> {
  const { data, error } = await client.from('appointments').select('id').eq('booking_code', bookingCode).single();
  if (error) throw error;
  return data.id;
}

export async function fetchSchedules(client: SupabaseClient<Database>, doctorId: string): Promise<DoctorSchedule[]> {
  const { data, error } = await client
    .from('doctor_schedules')
    .select('id, doctor_id, day_of_week, start_time, end_time, slot_duration_minutes, max_patients_per_slot')
    .eq('doctor_id', doctorId)
    .eq('is_active', true)
    .order('day_of_week')
    .order('start_time');
  if (error) throw error;
  return data.map((row) => ({
    id: row.id,
    doctorId: row.doctor_id,
    dayOfWeek: row.day_of_week,
    startTime: row.start_time,
    endTime: row.end_time,
    slotDurationMinutes: row.slot_duration_minutes,
    maxPatientsPerSlot: row.max_patients_per_slot,
  }));
}

export async function saveDoctorSchedule(
  client: SupabaseClient<Database>,
  input: {
    doctorId: string;
    dayOfWeek: number;
    startTime: string;
    endTime: string;
    slotDurationMinutes: number;
    maxPatientsPerSlot: number;
    id?: string;
  },
): Promise<string> {
  const { data, error } = await client.rpc('save_doctor_schedule', {
    p_doctor_id: input.doctorId,
    p_day_of_week: input.dayOfWeek,
    p_start_time: input.startTime,
    p_end_time: input.endTime,
    p_slot_duration_minutes: input.slotDurationMinutes,
    p_max_patients_per_slot: input.maxPatientsPerSlot,
    p_id: input.id,
  });
  if (error) throw error;
  return data;
}

export async function fetchExceptions(client: SupabaseClient<Database>, doctorId: string): Promise<ScheduleException[]> {
  const { data, error } = await client
    .from('doctor_schedule_exceptions')
    .select('id, doctor_id, exception_date, start_time, end_time, reason')
    .eq('doctor_id', doctorId)
    .order('exception_date');
  if (error) throw error;
  return data.map((row) => ({
    id: row.id,
    doctorId: row.doctor_id,
    exceptionDate: row.exception_date,
    startTime: row.start_time,
    endTime: row.end_time,
    reason: row.reason,
  }));
}

export async function addScheduleException(
  client: SupabaseClient<Database>,
  input: {
    doctorId: string;
    exceptionDate: string;
    reason: string;
    startTime?: string | null;
    endTime?: string | null;
    cancelConfirmed?: boolean;
  },
): Promise<string> {
  const { data, error } = await client.rpc('add_schedule_exception', {
    p_doctor_id: input.doctorId,
    p_exception_date: input.exceptionDate,
    p_reason: input.reason,
    p_start_time: input.startTime || undefined,
    p_end_time: input.endTime || undefined,
    p_cancel_confirmed: input.cancelConfirmed ?? false,
  });
  if (error) throw error;
  return data;
}

export async function deactivateDoctorSchedule(client: SupabaseClient<Database>, scheduleId: string): Promise<void> {
  const { error } = await client.rpc('deactivate_doctor_schedule', { p_id: scheduleId });
  if (error) throw error;
}

export async function deleteScheduleException(client: SupabaseClient<Database>, exceptionId: string): Promise<void> {
  const { error } = await client.rpc('delete_schedule_exception', { p_id: exceptionId });
  if (error) throw error;
}

export async function fetchStaffInvitations(client: SupabaseClient<Database>): Promise<StaffInvitation[]> {
  const { data, error } = await client
    .from('staff_invitations')
    .select('id, email, role, full_name, expires_at, consumed_at')
    .is('consumed_at', null)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data.map((row) => ({
    id: row.id,
    email: row.email,
    role: row.role,
    fullName: row.full_name,
    expiresAt: row.expires_at,
    consumedAt: row.consumed_at,
  }));
}

export type StaffAccount = { id: string; fullName: string; email: string; role: AppRole; isActive: boolean };

export async function fetchStaffAccounts(client: SupabaseClient<Database>): Promise<StaffAccount[]> {
  const { data, error } = await client
    .from('users')
    .select('id, full_name, email, role, is_active')
    .neq('role', 'patient')
    .order('is_active', { ascending: false })
    .order('full_name');
  if (error) throw error;
  return data.map((row) => ({ id: row.id, fullName: row.full_name, email: row.email, role: row.role, isActive: row.is_active }));
}

export async function setStaffActive(client: SupabaseClient<Database>, userId: string, isActive: boolean): Promise<void> {
  const { data, error } = await client
    .from('users')
    .update({ is_active: isActive })
    .eq('id', userId)
    .neq('role', 'patient')
    .select('id');
  if (error) throw error;
  if (data.length === 0) throw new Error('STAFF_NOT_FOUND');
}

export async function inviteStaff(
  client: SupabaseClient<Database>,
  input: { email: string; role: AppRole; fullName: string },
): Promise<string> {
  const { data, error } = await client.rpc('invite_staff', {
    p_email: input.email,
    p_role: input.role,
    p_full_name: input.fullName,
  });
  if (error) throw error;
  return data;
}

export async function revokeStaffInvitation(client: SupabaseClient<Database>, invitationId: string): Promise<void> {
  const { error } = await client.rpc('revoke_staff_invitation', { p_id: invitationId });
  if (error) throw error;
}

export type AppointmentTransitionResult = { id: string; status: AppointmentStatus; queueNumber: number | null };

function toTransitionResult(row: { id: string; status: AppointmentStatus; queue_number: number | null }): AppointmentTransitionResult {
  return { id: row.id, status: row.status, queueNumber: row.queue_number };
}

export async function checkIn(client: SupabaseClient<Database>, bookingCode: string): Promise<AppointmentTransitionResult> {
  const { data, error } = await client.rpc('check_in', { p_booking_code: bookingCode.trim().toUpperCase() });
  if (error) throw error;
  return toTransitionResult(data);
}

export async function callPatient(client: SupabaseClient<Database>, appointmentId: string): Promise<AppointmentTransitionResult> {
  const { data, error } = await client.rpc('call_patient', { p_id: appointmentId });
  if (error) throw error;
  return toTransitionResult(data);
}

export async function sendToTesting(client: SupabaseClient<Database>, appointmentId: string): Promise<AppointmentTransitionResult> {
  const { data, error } = await client.rpc('send_to_testing', { p_id: appointmentId });
  if (error) throw error;
  return toTransitionResult(data);
}

export type ReceptionAppointment = {
  id: string;
  bookingCode: string;
  profileId: string;
  profileFullName: string;
  doctorId: string;
  doctorFullName: string;
  appointmentDate: string;
  slotStartTime: string;
  slotEndTime: string;
  queueNumber: number | null;
  status: AppointmentStatus;
};

const RECEPTION_COLUMNS =
  'id, booking_code, profile_id, profile_full_name, doctor_id, doctor_full_name, appointment_date, slot_start_time, slot_end_time, queue_number, status';

type ReceptionAppointmentRow = Pick<
  Database['public']['Views']['appointments_for_reception']['Row'],
  | 'id'
  | 'booking_code'
  | 'profile_id'
  | 'profile_full_name'
  | 'doctor_id'
  | 'doctor_full_name'
  | 'appointment_date'
  | 'slot_start_time'
  | 'slot_end_time'
  | 'queue_number'
  | 'status'
>;

function toReceptionAppointment(row: ReceptionAppointmentRow): ReceptionAppointment {
  return {
    id: row.id,
    bookingCode: row.booking_code,
    profileId: row.profile_id,
    profileFullName: row.profile_full_name,
    doctorId: row.doctor_id,
    doctorFullName: row.doctor_full_name,
    appointmentDate: row.appointment_date,
    slotStartTime: row.slot_start_time,
    slotEndTime: row.slot_end_time,
    queueNumber: row.queue_number,
    status: row.status,
  };
}

export async function fetchReceptionAppointments(
  client: SupabaseClient<Database>,
  date: string,
): Promise<ReceptionAppointment[]> {
  const { data, error } = await client
    .from('appointments_for_reception')
    .select(RECEPTION_COLUMNS)
    .eq('appointment_date', date)
    .order('queue_number', { ascending: true, nullsFirst: false })
    .order('slot_start_time', { ascending: true });
  if (error) throw error;
  return data.map(toReceptionAppointment);
}

export async function fetchLeftoverCheckIns(client: SupabaseClient<Database>, today: string): Promise<ReceptionAppointment[]> {
  const { data, error } = await client
    .from('appointments_for_reception')
    .select(RECEPTION_COLUMNS)
    .eq('status', 'CHECKED_IN')
    .lt('appointment_date', today)
    .order('appointment_date')
    .order('slot_start_time');
  if (error) throw error;
  return data.map(toReceptionAppointment);
}

export async function fetchStuckVisits(client: SupabaseClient<Database>): Promise<ReceptionAppointment[]> {
  const locked = await client.from('doctors').select('id, users!inner(is_active)').eq('users.is_active', false);
  if (locked.error) throw locked.error;
  if (locked.data.length === 0) return [];

  const { data, error } = await client
    .from('appointments_for_reception')
    .select(RECEPTION_COLUMNS)
    .in('doctor_id', locked.data.map(({ id }) => id))
    .in('status', ['IN_CONSULTATION', 'TESTING'])
    .order('appointment_date')
    .order('slot_start_time');
  if (error) throw error;
  return data.map(toReceptionAppointment);
}

export type DoctorQueueEntry = {
  id: string;
  bookingCode: string;
  profileId: string;
  profileFullName: string | null;
  appointmentDate: string;
  slotStartTime: string;
  slotEndTime: string;
  queueNumber: number | null;
  status: AppointmentStatus;
};

export async function fetchDoctorQueue(
  client: SupabaseClient<Database>,
  doctorId: string,
  date: string,
): Promise<DoctorQueueEntry[]> {
  const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { data, error } = await client
    .from('appointments_for_doctor')
    .select('id, booking_code, profile_id, appointment_date, slot_start_time, slot_end_time, queue_number, status')
    .eq('doctor_id', doctorId)
    .or(
      `and(appointment_date.eq.${date},status.in.(CHECKED_IN,IN_CONSULTATION,TESTING,COMPLETED)),and(appointment_date.lt.${date},status.in.(IN_CONSULTATION,TESTING)),and(appointment_date.lt.${date},status.eq.COMPLETED,completed_at.gt.${dayAgo})`,
    )
    .order('appointment_date', { ascending: true })
    .order('queue_number', { ascending: true, nullsFirst: false })
    .order('slot_start_time', { ascending: true });
  if (error) throw error;

  const profileIds = [...new Set(data.map((row) => row.profile_id))];
  const names = new Map<string, string>();
  if (profileIds.length > 0) {
    const { data: profiles, error: profileError } = await client
      .from('family_profiles')
      .select('id, full_name')
      .in('id', profileIds);
    if (profileError) throw profileError;
    for (const profile of profiles) names.set(profile.id, profile.full_name);
  }

  return data.map((row) => ({
    id: row.id,
    bookingCode: row.booking_code,
    profileId: row.profile_id,
    profileFullName: names.get(row.profile_id) ?? null,
    appointmentDate: row.appointment_date,
    slotStartTime: row.slot_start_time,
    slotEndTime: row.slot_end_time,
    queueNumber: row.queue_number,
    status: row.status,
  }));
}

export async function fetchMyDoctor(client: SupabaseClient<Database>, userId: string): Promise<DoctorDirectoryEntry | null> {
  const { data, error } = await client
    .from('doctors_directory')
    .select(DOCTOR_DIRECTORY_COLUMNS)
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  return data && toDoctorDirectoryEntry(data);
}
