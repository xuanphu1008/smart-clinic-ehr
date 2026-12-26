import { randomUUID } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';
import { chooseSlot } from './support/actions';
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

function insertScheduleAllDays(doctorId: string, maxPatientsPerSlot: number) {
  for (let day = 0; day <= 6; day++) {
    writeDatabase(
      `insert into public.doctor_schedules (doctor_id, day_of_week, start_time, end_time, slot_duration_minutes, max_patients_per_slot)
       values ('${doctorId}', ${day}, '06:00', '22:00', 30, ${maxPatientsPerSlot})`,
    );
  }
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

test('thành viên chỉ xem thấy phiếu khám mà không có nút hủy', async ({ page }) => {
  const owner = await createPatient();
  const member = await createPatient();
  const profileId = selfProfileId(owner.id);
  const bookingCode = insertFarAppointment(profileId, createTestDoctor().doctorId);
  writeDatabase(`insert into public.profile_members (profile_id, user_id, status) values ('${profileId}', '${member.id}', 'ACTIVE')`);
  const [{ id }] = readDatabase(`select id from public.appointments where booking_code = '${bookingCode}'`);

  await login(page, member);
  await page.goto(`/patient/appointments/${id}`);
  await expect(page.getByText(bookingCode)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Hủy lịch hẹn' })).toHaveCount(0);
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

async function openBookingPage(page: Page, specialtyName: string, fullName: string) {
  await page.goto('/patient/appointments/new');
  await page.getByRole('link', { name: specialtyName, exact: true }).click();
  await page.getByRole('link', { name: fullName, exact: false }).click();
  await expect(page.getByRole('heading', { level: 1 })).toContainText(fullName);
}

test('đặt lịch khám đầu-cuối', async ({ page }) => {
  const account = await createPatient();
  const { doctorId, fullName, specialtyName } = createTestDoctor();
  insertScheduleAllDays(doctorId, 5);

  await login(page, account);
  await openBookingPage(page, specialtyName, fullName);
  await field(page, 'Hồ sơ đặt khám').selectOption({ index: 1 });
  await field(page, 'Ghi chú triệu chứng (không bắt buộc)').fill('Dau dau keo dai');

  await chooseSlot(page);
  await page.getByRole('button', { name: 'Đặt lịch', exact: true }).click();

  await expect(page).toHaveURL(/\/patient\/appointments\/[0-9a-f-]+$/);
  await expect(page.getByRole('heading', { name: 'Phiếu khám' })).toBeVisible();
  const rows = readDatabase(`select status, symptoms_note from public.appointments where doctor_id = '${doctorId}'`);
  expect(rows).toHaveLength(1);
  expect(rows[0].status).toBe('CONFIRMED');
  expect(rows[0].symptoms_note).toBe('Dau dau keo dai');
});

test('đặt lại cùng bác sĩ trong ngày bị từ chối', async ({ page }) => {
  const account = await createPatient();
  const { doctorId, fullName, specialtyName } = createTestDoctor();
  insertScheduleAllDays(doctorId, 5);

  await login(page, account);
  await openBookingPage(page, specialtyName, fullName);
  await field(page, 'Hồ sơ đặt khám').selectOption({ index: 1 });

  const firstValue = await chooseSlot(page);
  await page.getByRole('button', { name: 'Đặt lịch', exact: true }).click();
  await expect(page).toHaveURL(/\/patient\/appointments\/[0-9a-f-]+$/);

  const bookedDate = firstValue.split('|')[0];
  await openBookingPage(page, specialtyName, fullName);
  await field(page, 'Hồ sơ đặt khám').selectOption({ index: 1 });
  await chooseSlot(page, bookedDate);
  await page.locator('input[name="slot"]:not([disabled])').filter({ visible: true }).first().check();
  await page.getByRole('button', { name: 'Đặt lịch', exact: true }).click();

  await expect(page.getByRole('alert').filter({ hasText: 'đã có lịch khám với bác sĩ này trong ngày' })).toBeVisible();
  const rows = readDatabase(`select count(*)::int as n from public.appointments where doctor_id = '${doctorId}'`);
  expect(rows[0].n).toBe(1);
});

test('slot vừa hết chỗ thì báo lỗi và danh sách slot cập nhật', async ({ page }) => {
  const account = await createPatient();
  const { doctorId, fullName, specialtyName } = createTestDoctor();
  insertScheduleAllDays(doctorId, 1);

  await login(page, account);
  await openBookingPage(page, specialtyName, fullName);
  await field(page, 'Hồ sơ đặt khám').selectOption({ index: 1 });

  const targetValue = await chooseSlot(page);
  const [targetDate, targetStart] = targetValue.split('|') as [string, string];

  const competitor = await createPatient();
  insertFarAppointmentAt(selfProfileId(competitor.id), doctorId, targetDate, targetStart);

  await page.getByRole('button', { name: 'Đặt lịch', exact: true }).click();

  await expect(
    page.getByRole('alert').filter({ hasText: 'Khung giờ vừa hết chỗ, vui lòng chọn giờ khác.' }),
  ).toBeVisible();
  await expect(page.locator(`input[name="slot"][value="${targetValue}"]`)).toBeDisabled();
  const rows = readDatabase(`select count(*)::int as n from public.appointments where doctor_id = '${doctorId}' and status = 'CONFIRMED'`);
  expect(rows[0].n).toBe(1);
});

test('ghi chú triệu chứng quá dài thì báo lỗi ở ô, không gọi RPC', async ({ page }) => {
  const account = await createPatient();
  const { doctorId, fullName, specialtyName } = createTestDoctor();
  insertScheduleAllDays(doctorId, 5);

  await login(page, account);
  await openBookingPage(page, specialtyName, fullName);
  await field(page, 'Hồ sơ đặt khám').selectOption({ index: 1 });
  await field(page, 'Ghi chú triệu chứng (không bắt buộc)').fill('a'.repeat(501));
  await chooseSlot(page);
  await page.getByRole('button', { name: 'Đặt lịch', exact: true }).click();

  await expect(page.getByText('Ghi chú triệu chứng tối đa 500 ký tự.')).toBeVisible();
  const rows = readDatabase(`select count(*)::int as n from public.appointments where doctor_id = '${doctorId}'`);
  expect(rows[0].n).toBe(0);
});

function insertFarAppointmentAt(profileId: string, doctorId: string, appointmentDate: string, slotStart: string) {
  const bookingCode = randomCode();
  writeDatabase(
    `insert into public.appointments (booking_code, profile_id, doctor_id, appointment_date, slot_start_time, slot_end_time, status)
     values ('${bookingCode}', '${profileId}', '${doctorId}', '${appointmentDate}', '${slotStart}', ('${slotStart}'::time + interval '30 minutes')::time, 'CONFIRMED')`,
  );
  return bookingCode;
}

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
