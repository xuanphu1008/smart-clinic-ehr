import { randomUUID } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';
import { type Account, createDoctorAccount, readDatabase, staff, writeDatabase } from './support/local-stack';

const field = (page: Page, label: string, exact = false) => page.getByLabel(label, { exact }).filter({ visible: true });

test.describe.configure({ mode: 'serial' });

test.beforeAll(async () => {
  await staff('admin');
});

async function login(page: Page, { email, password }: Account, home: string) {
  await page.goto('/login');
  await field(page, 'Email').fill(email);
  await field(page, 'Mật khẩu').fill(password);
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await expect(page).toHaveURL(home);
}

function randomCode() {
  return Math.random().toString(36).slice(2, 10).toUpperCase();
}

function createDoctorProfile(email: string) {
  writeDatabase(
    `insert into public.doctors (user_id, specialty_id, room_number)
     values ((select id from public.users where email = '${email}'), (select id from public.specialties order by code limit 1), 'P201')`,
  );
}

function doctorIdFor(email: string): string {
  return readDatabase(
    `select id from public.doctors where user_id = (select id from public.users where email = '${email}')`,
  )[0].id;
}

function createOtherDoctor(): string {
  const userId = randomUUID();
  writeDatabase(
    `insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data) values
     ('${userId}', 'doc-${userId}@test.local', '{"app_role":"doctor","full_name":"Bac Si Khac"}', '{}')`,
  );
  writeDatabase(
    `insert into public.doctors (user_id, specialty_id) values ('${userId}', (select id from public.specialties order by code limit 1))`,
  );
  return readDatabase(`select id from public.doctors where user_id = '${userId}'`)[0].id;
}

function createWalkInProfile(fullName: string, phone: string): string {
  writeDatabase(
    `insert into public.family_profiles (owner_user_id, full_name, date_of_birth, gender, relationship, phone, created_by)
     values (null, '${fullName}', '1985-01-01', 'MALE', 'other', '${phone}', (select id from public.users where role = 'admin' limit 1))`,
  );
  return readDatabase(
    `select id from public.family_profiles where full_name = '${fullName}' order by created_at desc limit 1`,
  )[0].id;
}

function insertTodayAppointment(profileId: string, doctorId: string, status: string): string {
  const bookingCode = randomCode();
  writeDatabase(
    `insert into public.appointments (booking_code, profile_id, doctor_id, appointment_date, slot_start_time, slot_end_time, status)
     values ('${bookingCode}', '${profileId}', '${doctorId}', (now() at time zone 'Asia/Ho_Chi_Minh')::date, '09:00', '09:30', '${status}')`,
  );
  return bookingCode;
}

function insertTodayCancelledAppointment(profileId: string, doctorId: string, status: 'CANCELLED' | 'NO_SHOW'): string {
  const bookingCode = randomCode();
  writeDatabase(
    `insert into public.appointments (booking_code, profile_id, doctor_id, appointment_date, slot_start_time, slot_end_time, status, cancel_reason, cancelled_by)
     values ('${bookingCode}', '${profileId}', '${doctorId}', (now() at time zone 'Asia/Ho_Chi_Minh')::date, '09:00', '09:30', '${status}', 'Fixture', (select id from public.users where role = 'admin' limit 1))`,
  );
  return bookingCode;
}

test('bac si thay dung benh nhan cua minh, khong thay cua bac si khac', async ({ page }) => {
  const fullName = `Bac Si Hang Doi ${randomCode()}`;
  const account = await createDoctorAccount(fullName);
  createDoctorProfile(account.email);
  const doctorId = doctorIdFor(account.email);
  const otherDoctorId = createOtherDoctor();

  const mineName = `Benh Nhan Cua Toi ${randomCode()}`;
  const othersName = `Benh Nhan Nguoi Khac ${randomCode()}`;
  const mineProfile = createWalkInProfile(mineName, '0933333301');
  const othersProfile = createWalkInProfile(othersName, '0933333302');
  insertTodayAppointment(mineProfile, doctorId, 'CHECKED_IN');
  insertTodayAppointment(othersProfile, otherDoctorId, 'CHECKED_IN');

  await login(page, account, '/doctor');
  await expect(page.getByText(mineName, { exact: false })).toBeVisible();
  await expect(page.getByText(othersName, { exact: false })).not.toBeVisible();
});

test('lich da huy hoac khong den khong hien trong hang doi', async ({ page }) => {
  const fullName = `Bac Si Loc Trang Thai ${randomCode()}`;
  const account = await createDoctorAccount(fullName);
  createDoctorProfile(account.email);
  const doctorId = doctorIdFor(account.email);

  const activeName = `Benh Nhan Dang Cho ${randomCode()}`;
  const cancelledName = `Benh Nhan Da Huy ${randomCode()}`;
  const noShowName = `Benh Nhan Khong Den ${randomCode()}`;
  const activeProfile = createWalkInProfile(activeName, '0933333305');
  const cancelledProfile = createWalkInProfile(cancelledName, '0933333306');
  const noShowProfile = createWalkInProfile(noShowName, '0933333307');
  insertTodayAppointment(activeProfile, doctorId, 'CHECKED_IN');
  insertTodayCancelledAppointment(cancelledProfile, doctorId, 'CANCELLED');
  insertTodayCancelledAppointment(noShowProfile, doctorId, 'NO_SHOW');

  await login(page, account, '/doctor');
  await expect(page.getByText(activeName, { exact: false })).toBeVisible();
  await expect(page.getByText(cancelledName, { exact: false })).not.toBeVisible();
  await expect(page.getByText(noShowName, { exact: false })).not.toBeVisible();
  await expect(page.getByText('Bệnh nhân', { exact: true })).not.toBeVisible();
});

test('goi vao kham, chuyen xet nghiem, goi lai, hoan tat di het duoc', async ({ page }) => {
  const fullName = `Bac Si Luong Trang Thai ${randomCode()}`;
  const account = await createDoctorAccount(fullName);
  createDoctorProfile(account.email);
  const doctorId = doctorIdFor(account.email);
  const profileId = createWalkInProfile(`Benh Nhan Luong Trang Thai ${randomCode()}`, '0933333303');
  const bookingCode = insertTodayAppointment(profileId, doctorId, 'CHECKED_IN');

  await login(page, account, '/doctor');
  await page.getByRole('button', { name: 'Gọi vào khám' }).click();
  await expect(page.getByRole('button', { name: 'Chuyển xét nghiệm' })).toBeVisible();
  let [row] = readDatabase(`select status from public.appointments where booking_code = '${bookingCode}'`);
  expect(row.status).toBe('IN_CONSULTATION');

  await page.getByRole('button', { name: 'Chuyển xét nghiệm' }).click();
  await expect(page.getByRole('button', { name: 'Gọi lại' })).toBeVisible();
  [row] = readDatabase(`select status from public.appointments where booking_code = '${bookingCode}'`);
  expect(row.status).toBe('TESTING');

  await page.getByRole('button', { name: 'Gọi lại' }).click();
  await expect(page.getByRole('button', { name: 'Hoàn tất' })).toBeVisible();
  [row] = readDatabase(`select status from public.appointments where booking_code = '${bookingCode}'`);
  expect(row.status).toBe('IN_CONSULTATION');

  await page.getByRole('button', { name: 'Hoàn tất' }).click();
  await expect(page.getByText(bookingCode, { exact: false })).toBeVisible();
  [row] = readDatabase(`select status from public.appointments where booking_code = '${bookingCode}'`);
  expect(row.status).toBe('COMPLETED');
});

test('bac si chua co ho so bac si thay cau nhac lien he quan tri vien', async ({ page }) => {
  const account = await createDoctorAccount(`Bac Si Chua Co Ho So ${randomCode()}`);

  await login(page, account, '/doctor');
  await expect(
    page.getByText('Tài khoản này chưa có hồ sơ bác sĩ. Vui lòng liên hệ quản trị viên để được lập hồ sơ và ca làm việc.'),
  ).toBeVisible();
});

test('man hinh phong cho hien so dang goi, khong hien ten benh nhan', async ({ page }) => {
  const fullName = `Bac Si Phong Cho ${randomCode()}`;
  const account = await createDoctorAccount(fullName);
  createDoctorProfile(account.email);
  const doctorId = doctorIdFor(account.email);
  const patientName = `Benh Nhan Phong Cho ${randomCode()}`;
  const profileId = createWalkInProfile(patientName, '0933333304');
  insertTodayAppointment(profileId, doctorId, 'IN_CONSULTATION');

  await login(page, await staff('receptionist'), '/reception');
  await page.goto('/reception/waiting-room');
  await expect(page.getByText(fullName, { exact: false })).toBeVisible();
  await expect(page.getByText(patientName, { exact: false })).not.toBeVisible();
});
