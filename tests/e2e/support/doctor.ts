import { expect, type Page } from '@playwright/test';
import { type Account, readDatabase, writeDatabase } from './local-stack';

export const field = (page: Page, label: string, exact = false) =>
  page.getByLabel(label, { exact }).filter({ visible: true });

export async function login(page: Page, { email, password }: Account, home: string) {
  await page.goto('/login');
  await field(page, 'Email').fill(email);
  await field(page, 'Mật khẩu').fill(password);
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await expect(page).toHaveURL(home);
}

export function randomCode() {
  return Math.random().toString(36).slice(2, 10).toUpperCase();
}

export function createDoctorProfile(email: string) {
  writeDatabase(
    `insert into public.doctors (user_id, specialty_id, room_number)
     values ((select id from public.users where email = '${email}'), (select id from public.specialties order by code limit 1), 'P201')`,
  );
}

export function doctorIdFor(email: string): string {
  return readDatabase(
    `select id from public.doctors where user_id = (select id from public.users where email = '${email}')`,
  )[0].id;
}

export function createWalkInProfile(fullName: string, phone: string): string {
  writeDatabase(
    `insert into public.family_profiles (owner_user_id, full_name, date_of_birth, gender, relationship, phone, created_by)
     values (null, '${fullName}', '1985-01-01', 'MALE', 'other', '${phone}', (select id from public.users where role = 'admin' limit 1))`,
  );
  return readDatabase(
    `select id from public.family_profiles where full_name = '${fullName}' order by created_at desc limit 1`,
  )[0].id;
}

export function insertTodayAppointment(profileId: string, doctorId: string, status: string): string {
  const bookingCode = randomCode();
  writeDatabase(
    `insert into public.appointments (booking_code, profile_id, doctor_id, appointment_date, slot_start_time, slot_end_time, status)
     values ('${bookingCode}', '${profileId}', '${doctorId}', (now() at time zone 'Asia/Ho_Chi_Minh')::date, '09:00', '09:30', '${status}')`,
  );
  return bookingCode;
}
