import { randomUUID } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';
import { chooseSlot } from './support/actions';
import { type Account, createPatient, readDatabase, staff, writeDatabase } from './support/local-stack';

const field = (page: Page, label: string, exact = false) => page.getByLabel(label, { exact }).filter({ visible: true });

test.describe.configure({ mode: 'serial' });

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

function createTestDoctor(): { doctorId: string; fullName: string; specialtyName: string } {
  const userId = randomUUID();
  const fullName = `Bac Si Le Tan ${randomCode()}`;
  writeDatabase(
    `insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data) values
     ('${userId}', 'doc-${userId}@test.local', '{"app_role":"doctor","full_name":"${fullName}"}', '{}')`,
  );
  writeDatabase(
    `insert into public.doctors (user_id, specialty_id) values ('${userId}', (select id from public.specialties order by code limit 1))`,
  );
  const [{ id: doctorId }] = readDatabase(`select id from public.doctors where user_id = '${userId}'`);
  const [{ name: specialtyName }] = readDatabase(`select name from public.specialties order by code limit 1`);
  return { doctorId, fullName, specialtyName };
}

function insertScheduleAllDays(doctorId: string, maxPatientsPerSlot: number) {
  for (let day = 0; day <= 6; day++) {
    writeDatabase(
      `insert into public.doctor_schedules (doctor_id, day_of_week, start_time, end_time, slot_duration_minutes, max_patients_per_slot)
       values ('${doctorId}', ${day}, '06:00', '22:00', 30, ${maxPatientsPerSlot})`,
    );
  }
}

function selfProfileId(patientId: string): string {
  return readDatabase(
    `select id from public.family_profiles where owner_user_id = '${patientId}' and relationship = 'self'`,
  )[0].id;
}

function insertTodayAppointment(profileId: string, doctorId: string, status = 'CONFIRMED'): string {
  const bookingCode = randomCode();
  writeDatabase(
    `insert into public.appointments (booking_code, profile_id, doctor_id, appointment_date, slot_start_time, slot_end_time, status)
     values ('${bookingCode}', '${profileId}', '${doctorId}', (now() at time zone 'Asia/Ho_Chi_Minh')::date, '09:00', '09:30', '${status}')`,
  );
  return bookingCode;
}

function insertOtherDayAppointment(profileId: string, doctorId: string): string {
  const bookingCode = randomCode();
  writeDatabase(
    `insert into public.appointments (booking_code, profile_id, doctor_id, appointment_date, slot_start_time, slot_end_time, status)
     values ('${bookingCode}', '${profileId}', '${doctorId}', (now() at time zone 'Asia/Ho_Chi_Minh')::date + 3, '09:00', '09:30', 'CONFIRMED')`,
  );
  return bookingCode;
}

function insertExistingProfile(fullName: string, phone: string): string {
  writeDatabase(
    `insert into public.family_profiles (owner_user_id, full_name, date_of_birth, gender, relationship, phone, created_by)
     values (null, '${fullName}', '1988-05-05', 'FEMALE', 'other', '${phone}', (select id from public.users where role = 'admin' limit 1))`,
  );
  return readDatabase(
    `select id from public.family_profiles where full_name = '${fullName}' order by created_at desc limit 1`,
  )[0].id;
}

test('check-in bang ma dung co so thu tu', async ({ page }) => {
  const patient = await createPatient();
  const { doctorId } = createTestDoctor();
  const profileId = selfProfileId(patient.id);
  const bookingCode = insertTodayAppointment(profileId, doctorId);

  await login(page, await staff('receptionist'), '/reception');
  await field(page, 'Mã phiếu khám').fill(bookingCode);
  await page.getByRole('button', { name: 'Check-in' }).click();

  await expect(page.getByRole('status').getByText(/Số \d+/)).toBeVisible();
  const [row] = readDatabase(`select status, queue_number from public.appointments where booking_code = '${bookingCode}'`);
  expect(row.status).toBe('CHECKED_IN');
  expect(row.queue_number).toBeGreaterThanOrEqual(1);
});

test('ma sai bao khong tim thay', async ({ page }) => {
  await login(page, await staff('receptionist'), '/reception');
  await field(page, 'Mã phiếu khám').fill('ZZZZZZZZ');
  await page.getByRole('button', { name: 'Check-in' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Không tìm thấy mã phiếu khám này.' })).toBeVisible();
});

test('ma cua lich ngay khac bao khong phai hom nay', async ({ page }) => {
  const patient = await createPatient();
  const { doctorId } = createTestDoctor();
  const profileId = selfProfileId(patient.id);
  const bookingCode = insertOtherDayAppointment(profileId, doctorId);

  await login(page, await staff('receptionist'), '/reception');
  await field(page, 'Mã phiếu khám').fill(bookingCode);
  await page.getByRole('button', { name: 'Check-in' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Mã phiếu này không phải của hôm nay.' })).toBeVisible();
});

test('check-in hai lan bao da doi trang thai', async ({ page }) => {
  const patient = await createPatient();
  const { doctorId } = createTestDoctor();
  const profileId = selfProfileId(patient.id);
  const bookingCode = insertTodayAppointment(profileId, doctorId);

  await login(page, await staff('receptionist'), '/reception');
  await field(page, 'Mã phiếu khám').fill(bookingCode);
  await page.getByRole('button', { name: 'Check-in' }).click();
  await expect(page.getByRole('status').getByText(/Số \d+/)).toBeVisible();

  await field(page, 'Mã phiếu khám').fill(bookingCode);
  await page.getByRole('button', { name: 'Check-in' }).click();
  await expect(
    page.getByRole('alert').filter({ hasText: 'Lịch khám đã đổi trạng thái, vui lòng tải lại trang.' }),
  ).toBeVisible();
});

test('huy tai quay kem ly do', async ({ page }) => {
  const patient = await createPatient();
  const { doctorId } = createTestDoctor();
  const profileId = selfProfileId(patient.id);
  const bookingCode = insertTodayAppointment(profileId, doctorId);

  await login(page, await staff('receptionist'), '/reception');
  const appointmentRow = page.locator('li').filter({ hasText: bookingCode });
  await expect(appointmentRow).toBeVisible();
  await appointmentRow.getByRole('button', { name: 'Hủy' }).click();
  await field(page, 'Lý do hủy').fill('Benh nhan khong den duoc');
  await page.getByRole('alertdialog').getByRole('button', { name: 'Hủy' }).click();

  await expect(page.getByRole('alertdialog')).not.toBeVisible();
  const [saved] = readDatabase(`select status, cancel_reason from public.appointments where booking_code = '${bookingCode}'`);
  expect(saved.status).toBe('CANCELLED');
  expect(saved.cancel_reason).toBe('Benh nhan khong den duoc');
});

test('dat ho cho ho so san co', async ({ page }) => {
  const receptionist = await staff('receptionist');
  const { doctorId, fullName, specialtyName } = createTestDoctor();
  insertScheduleAllDays(doctorId, 5);
  const profileName = `Benh Nhan Co San ${randomCode()}`;
  const profileId = insertExistingProfile(profileName, '0911111111');

  await login(page, receptionist, '/reception');
  await page.goto('/reception/book');
  await field(page, 'Họ tên hoặc số điện thoại').fill(profileName);
  await page.getByRole('button', { name: 'Tìm' }).click();
  await expect(page.getByRole('link', { name: profileName, exact: false })).toBeVisible();
  await expect(page).toHaveURL('/reception/book');
  await page.getByRole('link', { name: profileName, exact: false }).click();
  await expect(page).toHaveURL(`/reception/book?profile=${profileId}`);

  await page.getByRole('link', { name: specialtyName, exact: true }).click();
  await page.getByRole('link', { name: fullName, exact: false }).click();
  await field(page, 'Hồ sơ đặt khám').selectOption({ index: 1 });
  await chooseSlot(page);
  await page.getByRole('button', { name: 'Đặt lịch', exact: true }).click();

  await expect(page).toHaveURL(/\/reception\?code=[A-Z0-9]{8}$/);
  const [row] = readDatabase(`select doctor_id, status from public.appointments where profile_id = '${profileId}'`);
  expect(row.doctor_id).toBe(doctorId);
  expect(row.status).toBe('CONFIRMED');
});

test('tao ho so vang lai roi dat lich', async ({ page }) => {
  const receptionist = await staff('receptionist');
  const { doctorId, fullName, specialtyName } = createTestDoctor();
  insertScheduleAllDays(doctorId, 5);
  const walkInName = `Khach Vang Lai ${randomCode()}`;

  await login(page, receptionist, '/reception');
  await page.goto('/reception/book');
  await field(page, 'Họ và tên').fill(walkInName);
  await field(page, 'Ngày sinh').fill('1995-06-15');
  await field(page, 'Giới tính').selectOption('MALE');
  await field(page, 'Số điện thoại', true).fill('0922222222');
  await page.getByRole('button', { name: 'Tạo hồ sơ và đặt lịch' }).click();

  await expect(page).toHaveURL(/\/reception\/book\?profile=[0-9a-f-]+$/);
  const profileId = new URL(page.url()).searchParams.get('profile')!;
  const [row] = readDatabase(`select owner_user_id from public.family_profiles where id = '${profileId}'`);
  expect(row.owner_user_id).toBeNull();

  await page.getByRole('link', { name: specialtyName, exact: true }).click();
  await page.getByRole('link', { name: fullName, exact: false }).click();
  await field(page, 'Hồ sơ đặt khám').selectOption({ index: 1 });
  await chooseSlot(page);
  await page.getByRole('button', { name: 'Đặt lịch', exact: true }).click();

  await expect(page).toHaveURL(/\/reception\?code=[A-Z0-9]{8}$/);
  const [appointment] = readDatabase(`select profile_id from public.appointments where profile_id = '${profileId}'`);
  expect(appointment.profile_id).toBe(profileId);
});

test('benh nhan khong vao duoc cong le tan', async ({ page }) => {
  const patient = await createPatient();
  await login(page, patient, '/patient');
  await page.goto('/reception');
  await expect(page).toHaveURL('/patient');
});

test('tim ho so co ky tu dac biet khong hong va khong khop tat ca', async ({ page }) => {
  const name = `Le Thi (Ba), "Hai" ${randomCode()}`;
  insertExistingProfile(name, '0911111112');
  await login(page, await staff('receptionist'), '/reception');
  await page.goto('/reception/book');
  for (const [query, found] of [[name, true], ['%', false], ['_', false], ['*', false], ['a\\,phone.ilike.*', false]] as const) {
    await field(page, 'Họ tên hoặc số điện thoại').fill(query);
    await page.getByRole('button', { name: 'Tìm' }).click();
    if (found) await expect(page.getByRole('link', { name })).toBeVisible();
    else await expect(page.getByText('Không tìm thấy hồ sơ nào.')).toBeVisible();
  }
});

test('nguoi da check-in tu hom truoc van hien de huy', async ({ page }) => {
  const patient = await createPatient();
  const { doctorId } = createTestDoctor();
  const bookingCode = insertTodayAppointment(selfProfileId(patient.id), doctorId, 'CHECKED_IN');
  writeDatabase(`update public.appointments set appointment_date = appointment_date - 1 where booking_code = '${bookingCode}'`);

  await login(page, await staff('receptionist'), '/reception');
  const leftovers = page.getByRole('region', { name: 'Đã check-in từ ngày trước, chưa khám' });
  await leftovers.getByRole('listitem').filter({ hasText: bookingCode }).getByRole('button', { name: 'Hủy' }).click();
  await field(page, 'Lý do hủy').fill('Khong kham hom qua');
  await page.getByRole('alertdialog').getByRole('button', { name: 'Hủy' }).click();
  await expect(leftovers.getByText(bookingCode)).toHaveCount(0);
});

test('xem ngay khac, huy lich va khung gio trong lai', async ({ page }) => {
  test.slow();
  const patient = await createPatient();
  const { doctorId } = createTestDoctor();
  insertScheduleAllDays(doctorId, 1);
  const bookingCode = insertOtherDayAppointment(selfProfileId(patient.id), doctorId);
  const [{ date }] = readDatabase(
    `select appointment_date::text as date from public.appointments where booking_code = '${bookingCode}'`,
  );
  const remaining = () =>
    readDatabase(`select remaining from public.get_available_slots('${doctorId}', '${date}', '${date}') where slot_start = '09:00'`)[0]
      .remaining;
  expect(remaining()).toBe(0);

  await login(page, await staff('receptionist'), '/reception');
  const row = page.locator('li').filter({ hasText: bookingCode });
  await expect(page.getByRole('button', { name: 'Check-in' })).toBeVisible();
  await expect(row).toHaveCount(0);
  await field(page, 'Ngày', true).fill(date);
  await page.getByRole('button', { name: 'Xem' }).click();
  await expect(page).toHaveURL(`/reception?date=${date}`);
  await expect(row).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toContainText(date.split('-').reverse().join('/'));
  await expect(page.getByText('Chỉ dùng cho lịch hẹn hôm nay.')).toBeVisible();

  await row.getByRole('button', { name: 'Hủy' }).click();
  await field(page, 'Lý do hủy').fill('Bac si ban viec');
  await page.getByRole('alertdialog').getByRole('button', { name: 'Hủy' }).click();
  await expect(page.getByRole('alertdialog')).not.toBeVisible();
  await expect(row.getByRole('button', { name: 'Hủy' })).toHaveCount(0);
  await expect(page).toHaveURL(`/reception?date=${date}`);
  const [saved] = readDatabase(`select status from public.appointments where booking_code = '${bookingCode}'`);
  expect(saved.status).toBe('CANCELLED');
  expect(remaining()).toBe(1);

  await page.getByRole('link', { name: 'Hôm nay' }).click();
  await expect(page).toHaveURL('/reception');
  await expect(field(page, 'Ngày', true)).not.toHaveValue(date);
});

test('ngay khac khong co nut goi vao kham, ngay sai dinh dang ve hom nay', async ({ page }) => {
  test.slow();
  const patient = await createPatient();
  const { doctorId } = createTestDoctor();
  const bookingCode = insertTodayAppointment(selfProfileId(patient.id), doctorId, 'CHECKED_IN');
  writeDatabase(`update public.appointments set appointment_date = appointment_date - 1 where booking_code = '${bookingCode}'`);
  const [{ date, today }] = readDatabase(
    `select appointment_date::text as date, (appointment_date + 1)::text as today from public.appointments where booking_code = '${bookingCode}'`,
  );

  await login(page, await staff('receptionist'), '/reception');
  await page.goto(`/reception?date=${date}`);
  await expect(page.locator('li').filter({ hasText: bookingCode }).getByRole('button', { name: 'Hủy' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Gọi vào khám' })).toHaveCount(0);
  await expect(page.getByRole('region', { name: 'Đã check-in từ ngày trước, chưa khám' })).toHaveCount(0);

  await page.goto('/reception?date=2000-01-01');
  await expect(page.getByText('Ngày này chưa có lịch hẹn nào.')).toBeVisible();

  for (const invalid of ['2026-02-31', 'abc']) {
    await page.goto(`/reception?date=${invalid}`);
    await expect(field(page, 'Ngày', true)).toHaveValue(today);
    await expect(page.getByRole('link', { name: 'Hôm nay' })).toHaveCount(0);
  }
});
