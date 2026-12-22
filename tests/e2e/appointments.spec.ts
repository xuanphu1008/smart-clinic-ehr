import { randomUUID } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';
import { type Account, createPatient, readDatabase, writeDatabase } from './support/local-stack';

const field = (page: Page, label: string, exact = false) => page.getByLabel(label, { exact }).filter({ visible: true });

const CANCEL_TOO_LATE = 'Chỉ hủy được khi còn hơn 2 giờ tới giờ hẹn. Vui lòng liên hệ lễ tân.';

async function login(page: Page, { email, password }: Account) {
  await page.goto('/login');
  await field(page, 'Email').fill(email);
  await field(page, 'Mật khẩu').fill(password);
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await expect(page).toHaveURL('/patient');
}

function randomCode() {
  return Math.random().toString(36).slice(2, 10).toUpperCase();
}

function createTestDoctor(): { doctorId: string; fullName: string; specialtyName: string } {
  const userId = randomUUID();
  const fullName = `Bac Si Phieu ${randomCode()}`;
  writeDatabase(
    `insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data) values
     ('${userId}', 'doc-${userId}@test.local', '{"app_role":"doctor","full_name":"${fullName}"}', '{}')`,
  );
  writeDatabase(
    `insert into public.doctors (user_id, specialty_id) values ('${userId}', (select id from public.specialties order by code limit 1))`,
  );
  const [{ id: doctorId }] = readDatabase(`select id from public.doctors where user_id = '${userId}'`);
  const [{ name: specialtyName }] = readDatabase(
    `select name from public.specialties order by code limit 1`,
  );
  return { doctorId, fullName, specialtyName };
}

function selfProfileId(patientId: string): string {
  return readDatabase(
    `select id from public.family_profiles where owner_user_id = '${patientId}' and relationship = 'self'`,
  )[0].id;
}

function insertFarAppointment(profileId: string, doctorId: string, symptomsNote?: string): string {
  const bookingCode = randomCode();
  const note = symptomsNote ? `'${symptomsNote}'` : 'null';
  writeDatabase(
    `insert into public.appointments (booking_code, profile_id, doctor_id, appointment_date, slot_start_time, slot_end_time, status, symptoms_note)
     values ('${bookingCode}', '${profileId}', '${doctorId}', (current_date + 3), '09:00', '09:30', 'CONFIRMED', ${note})`,
  );
  return bookingCode;
}

function insertNearAppointment(profileId: string, doctorId: string): string {
  const bookingCode = randomCode();
  writeDatabase(`
    with t as (
      select case when extract(hour from (now() at time zone 'Asia/Ho_Chi_Minh')) >= 22
        then (now() at time zone 'Asia/Ho_Chi_Minh') - interval '1 hour'
        else (now() at time zone 'Asia/Ho_Chi_Minh') + interval '1 hour'
      end as near
    )
    insert into public.appointments (booking_code, profile_id, doctor_id, appointment_date, slot_start_time, slot_end_time, status)
    select '${bookingCode}', '${profileId}', '${doctorId}', near::date, near::time, (near + interval '30 minutes')::time, 'CONFIRMED'
    from t
  `);
  return bookingCode;
}

test('xem danh sách và phiếu khám', async ({ page }) => {
  const account = await createPatient();
  const { doctorId, fullName, specialtyName } = createTestDoctor();
  const profileId = selfProfileId(account.id);
  const bookingCode = insertFarAppointment(profileId, doctorId, 'Ho va sot nhe');

  await login(page, account);
  await page.goto('/patient/appointments');
  await expect(page.getByText(fullName, { exact: false })).toBeVisible();
  await expect(page.getByText(bookingCode, { exact: false })).toBeVisible();

  await page.getByText(bookingCode, { exact: false }).click();
  await expect(page).toHaveURL(/\/patient\/appointments\/[0-9a-f-]+$/);
  await expect(page.getByRole('heading', { name: 'Phiếu khám' })).toBeVisible();
  await expect(page.getByText(specialtyName, { exact: false }).first()).toBeVisible();
  await expect(page.getByText('Ho va sot nhe')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Hủy lịch hẹn' })).toBeVisible();
});

test('hủy lịch còn hơn 2 giờ thì thành công', async ({ page }) => {
  const account = await createPatient();
  const { doctorId } = createTestDoctor();
  const profileId = selfProfileId(account.id);
  const bookingCode = insertFarAppointment(profileId, doctorId);

  await login(page, account);
  await page.goto('/patient/appointments');
  await page.getByText(bookingCode, { exact: false }).click();

  await page.getByRole('button', { name: 'Hủy lịch hẹn' }).first().click();
  await field(page, 'Lý do hủy').fill('Bận việc đột xuất');
  await page.getByRole('button', { name: 'Hủy lịch hẹn' }).last().click();

  await expect(page).toHaveURL('/patient/appointments');
  const [row] = readDatabase(`select status, cancel_reason from public.appointments where booking_code = '${bookingCode}'`);
  expect(row.status).toBe('CANCELLED');
  expect(row.cancel_reason).toBe('Bận việc đột xuất');
});

test('hủy lịch trong vòng 2 giờ bị từ chối', async ({ page }) => {
  const account = await createPatient();
  const { doctorId } = createTestDoctor();
  const profileId = selfProfileId(account.id);
  const bookingCode = insertNearAppointment(profileId, doctorId);

  await login(page, account);
  await page.goto('/patient/appointments');
  await page.getByText(bookingCode, { exact: false }).click();

  await page.getByRole('button', { name: 'Hủy lịch hẹn' }).first().click();
  await field(page, 'Lý do hủy').fill('Thử hủy sát giờ');
  await page.getByRole('button', { name: 'Hủy lịch hẹn' }).last().click();

  await expect(page.getByRole('alert').filter({ hasText: CANCEL_TOO_LATE })).toBeVisible();
  const [row] = readDatabase(`select status from public.appointments where booking_code = '${bookingCode}'`);
  expect(row.status).toBe('CONFIRMED');
});

test('gõ thẳng đường dẫn phiếu khám của hồ sơ người khác thì không thấy', async ({ page }) => {
  const viewer = await createPatient();
  const owner = await createPatient();
  const { doctorId } = createTestDoctor();
  const ownerProfileId = selfProfileId(owner.id);
  const bookingCode = insertFarAppointment(ownerProfileId, doctorId);
  const [{ id: appointmentId }] = readDatabase(
    `select id from public.appointments where booking_code = '${bookingCode}'`,
  );

  await login(page, viewer);
  await page.goto(`/patient/appointments/${appointmentId}`);
  await expect(page.getByRole('heading', { level: 1, name: 'Không tìm thấy trang' })).toBeVisible();
});
