import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import {
  createDoctorProfile,
  createWalkInProfile,
  doctorIdFor,
  insertTodayAppointment,
  login,
  randomCode,
} from './support/doctor';
import { createDoctorAccount, readDatabase, staff, writeDatabase } from './support/local-stack';
import { signedVisit } from './support/visit';

test.describe.configure({ mode: 'serial' });

test.beforeAll(async () => {
  await staff('admin');
});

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

test('goi vao kham, chuyen xet nghiem khi co chi dinh, goi lai; khong con nut hoan tat o hang doi', async ({ page }) => {
  const fullName = `Bac Si Luong Trang Thai ${randomCode()}`;
  const account = await createDoctorAccount(fullName);
  createDoctorProfile(account.email);
  const doctorId = doctorIdFor(account.email);
  const profileId = createWalkInProfile(`Benh Nhan Luong Trang Thai ${randomCode()}`, '0933333303');
  const bookingCode = insertTodayAppointment(profileId, doctorId, 'CHECKED_IN');

  await login(page, account, '/doctor');
  await page.getByRole('button', { name: 'Gọi vào khám' }).click();
  await expect(page).toHaveURL(/\/doctor\/encounters\//);
  await page.getByRole('link', { name: 'Hàng đợi' }).click();
  await expect(page.getByRole('button', { name: 'Chuyển xét nghiệm' })).toBeVisible();
  let [row] = readDatabase(`select status from public.appointments where booking_code = '${bookingCode}'`);
  expect(row.status).toBe('IN_CONSULTATION');

  await page.getByRole('button', { name: 'Chuyển xét nghiệm' }).click();
  await expect(page.getByText('Chưa có chỉ định xét nghiệm nào đang chờ. Mở ca khám để chỉ định.')).toBeVisible();
  [row] = readDatabase(`select status from public.appointments where booking_code = '${bookingCode}'`);
  expect(row.status).toBe('IN_CONSULTATION');

  writeDatabase(
    `insert into public.lab_orders_and_results (medical_record_id, profile_id, lab_test_id, test_name, source_type)
     select m.id, m.profile_id, c.id, c.name, 'CLINIC_SYSTEM' from public.medical_records m, public.lab_test_catalog c
     where m.profile_id = '${profileId}' and c.code = 'GLU'`,
  );
  await page.getByRole('button', { name: 'Chuyển xét nghiệm' }).click();
  await expect(page.getByRole('button', { name: 'Gọi lại' })).toBeVisible();
  [row] = readDatabase(`select status from public.appointments where booking_code = '${bookingCode}'`);
  expect(row.status).toBe('TESTING');

  await page.getByRole('button', { name: 'Gọi lại' }).click();
  await expect(page).toHaveURL(/\/doctor\/encounters\//);
  await page.getByRole('link', { name: 'Hàng đợi' }).click();
  await expect(page.getByRole('button', { name: 'Chuyển xét nghiệm' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Hoàn tất' })).toHaveCount(0);
  [row] = readDatabase(`select status from public.appointments where booking_code = '${bookingCode}'`);
  expect(row.status).toBe('IN_CONSULTATION');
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

test('bac si mo lai benh an vua ky tu hang doi, ke ca ca cua ngay truoc', async ({ page }) => {
  const { doctorAccount, appointmentId } = await signedVisit();
  await login(page, doctorAccount, '/doctor');
  await page.getByRole('link', { name: 'Xem bệnh án' }).click();
  await expect(page).toHaveURL(`/doctor/encounters/${appointmentId}`);

  writeDatabase(`update public.appointments set appointment_date = appointment_date - 1 where id = '${appointmentId}'`);
  await page.goto('/doctor');
  const signed = page.getByRole('region', { name: 'Ca của ngày trước, ký trong 24 giờ qua' });
  await expect(signed.getByRole('link', { name: 'Xem bệnh án' })).toBeVisible();
  writeDatabase(`update public.appointments set completed_at = now() - interval '25 hours' where id = '${appointmentId}'`);
  await page.goto('/doctor');
  await expect(signed).toHaveCount(0);
});

test('bac si thay ty le uong thuoc 30 ngay qua cua nguoi benh', async ({ page }) => {
  const { doctorAccount, profileId } = await signedVisit();
  writeDatabase(
    `update public.medication_logs set status = 'MISSED', scheduled_at = scheduled_at - interval '6 days' where profile_id = '${profileId}'`,
  );
  writeDatabase(
    `update public.medication_logs set status = 'TAKEN', taken_at = now() where id = (select id from public.medication_logs where profile_id = '${profileId}' order by scheduled_at limit 1)`,
  );
  const bookingCode = insertTodayAppointment(profileId, doctorIdFor(doctorAccount.email), 'IN_CONSULTATION');
  writeDatabase(
    `insert into public.medical_records (appointment_id, profile_id, doctor_id) select id, profile_id, doctor_id from public.appointments where booking_code = '${bookingCode}'`,
  );
  await login(page, doctorAccount, '/doctor');
  await page.getByRole('link', { name: 'Mở ca khám' }).click();
  await expect(page.getByText('Đã uống 1/5 liều (20%) · Bỏ qua 0 · Không xác nhận 4')).toBeVisible();
});

test('ghi chu trieu chung khong hien o hang doi, chi hien trong trang kham', async ({ page }) => {
  const account = await createDoctorAccount(`Bac Si Ghi Chu ${randomCode()}`);
  createDoctorProfile(account.email);
  const doctorId = doctorIdFor(account.email);
  const note = `Dau nguc ${randomCode()}`;
  const waitingName = `Benh Nhan Co Ghi Chu ${randomCode()}`;
  const profileId = createWalkInProfile(waitingName, '0933333308');
  const bookingCode = insertTodayAppointment(profileId, doctorId, 'CHECKED_IN');
  writeDatabase(`update public.appointments set symptoms_note = '${note}' where booking_code = '${bookingCode}'`);

  await login(page, account, '/doctor');
  await expect(page.getByText(waitingName)).toBeVisible();
  await expect(page.getByText(note).filter({ visible: true })).toHaveCount(0);

  await page.getByRole('button', { name: 'Gọi vào khám' }).click();
  await expect(page).toHaveURL(/\/doctor\/encounters\//);
  await expect(page.getByText(note).filter({ visible: true })).toBeVisible();
  await page.getByRole('link', { name: 'Hàng đợi' }).click();
  await expect(page.getByRole('button', { name: 'Chuyển xét nghiệm' })).toBeVisible();
  await expect(page.getByText(note).filter({ visible: true })).toHaveCount(0);
});
