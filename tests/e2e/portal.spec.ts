import { expect, test, type Page } from '@playwright/test';
import {
  type Account,
  createDoctorAccount,
  createPatient,
  PATIENT_NAME,
  readDatabase,
  staff,
  STAFF,
  writeDatabase,
} from './support/local-stack';

const field = (page: Page, label: string) => page.getByLabel(label).filter({ visible: true });
const nav = (page: Page) => page.getByRole('navigation', { name: 'Điều hướng' });
const navLink = (page: Page, name: string) => nav(page).getByRole('link', { name, exact: true });

test.describe.configure({ mode: 'serial' });

async function login(page: Page, { email, password }: Account, home: string) {
  await page.goto('/login');
  await field(page, 'Email').fill(email);
  await field(page, 'Mật khẩu').fill(password);
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await expect(page).toHaveURL(home);
}

async function visit(page: Page, name: string, url: string) {
  await navLink(page, name).click();
  await expect(page).toHaveURL(url);
  await expect(navLink(page, name)).toHaveAttribute('aria-current', 'page');
  await expect(nav(page).locator('[aria-current="page"]')).toHaveCount(1);
}

test('benh nhan di giua Gia dinh va Lich kham', async ({ page }) => {
  await login(page, await createPatient(), '/patient');
  await expect(navLink(page, 'Gia đình')).toHaveAttribute('aria-current', 'page');
  await visit(page, 'Lịch khám', '/patient/appointments');
  await visit(page, 'Gia đình', '/patient');
});

test('le tan di qua ba man, phong cho khong co phan dau', async ({ page }) => {
  await login(page, await staff('receptionist'), '/reception');
  await expect(navLink(page, 'Điều phối')).toHaveAttribute('aria-current', 'page');
  await visit(page, 'Đặt lịch hộ', '/reception/book');

  await navLink(page, 'Phòng chờ').click();
  await expect(page).toHaveURL('/reception/waiting-room');
  await expect(page.getByRole('heading', { name: 'Màn hình phòng chờ' })).toBeVisible();
  await expect(page.getByText(STAFF.receptionist.fullName)).not.toBeVisible();
  await expect(page.getByRole('button', { name: 'Đăng xuất' })).not.toBeVisible();

  await page.getByRole('link', { name: 'Điều phối', exact: true }).filter({ visible: true }).click();
  await expect(page).toHaveURL('/reception');
  await expect(navLink(page, 'Điều phối')).toHaveAttribute('aria-current', 'page');
});

test('quan tri di qua ba muc roi ve trang chinh', async ({ page }) => {
  await login(page, await staff('admin'), '/admin');
  await visit(page, 'Nhân viên', '/admin/staff');
  await visit(page, 'Bác sĩ', '/admin/doctors');
  await visit(page, 'Yêu cầu xóa', '/admin/account-requests');
  await page.getByRole('banner').getByRole('link', { name: 'Smart Clinic' }).click();
  await expect(page).toHaveURL('/admin');
});

test('nen doi theo che do sang toi cua may', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/login');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(244, 247, 246)');
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(15, 22, 21)');
});

const randomCode = () => Math.random().toString(36).slice(2, 10).toUpperCase();

async function createQueueDoctor(fullName: string) {
  const account = await createDoctorAccount(fullName);
  writeDatabase(
    `insert into public.doctors (user_id, specialty_id, room_number)
     values ('${account.id}', (select id from public.specialties order by code limit 1), 'P201')`,
  );
  const [{ id: doctorId }] = readDatabase(`select id from public.doctors where user_id = '${account.id}'`);
  return { account, doctorId: doctorId as string };
}

function addAppointment(doctorId: string, patientName: string, status: string, queueNumber: number | null) {
  writeDatabase(
    `insert into public.family_profiles (owner_user_id, full_name, date_of_birth, gender, relationship, phone, created_by)
     values (null, '${patientName}', '1985-01-01', 'MALE', 'other', '0933333399', (select id from public.users where role = 'admin' limit 1))`,
  );
  const bookingCode = randomCode();
  writeDatabase(
    `insert into public.appointments (booking_code, profile_id, doctor_id, appointment_date, slot_start_time, slot_end_time, status, queue_number)
     values ('${bookingCode}', (select id from public.family_profiles where full_name = '${patientName}' limit 1), '${doctorId}',
       (now() at time zone 'Asia/Ho_Chi_Minh')::date, '09:00', '09:30', '${status}', ${queueNumber ?? 'null'})`,
  );
  return bookingCode;
}

async function expectNoSidewaysScroll(page: Page) {
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth))
    .toBeLessThanOrEqual(0);
}

test('le tan va bac si khong cuon ngang o man hep', async ({ browser }) => {
  test.setTimeout(120_000);
  await staff('admin');
  const { account, doctorId } = await createQueueDoctor(`Bac Si Man Hep ${randomCode()}`);
  const longName = `Benh Nhan ${randomCode().repeat(6)} Ten Rat Dai`;
  addAppointment(doctorId, longName, 'IN_CONSULTATION', 1);
  addAppointment(doctorId, `Cho Kham ${randomCode()}`, 'CHECKED_IN', 2);
  addAppointment(doctorId, `Xet Nghiem ${randomCode()}`, 'TESTING', 3);
  addAppointment(doctorId, `Da Xong ${randomCode()}`, 'COMPLETED', 4);
  addAppointment(doctorId, `Da Dat ${randomCode()}`, 'CONFIRMED', null);

  for (const [user, home] of [
    [await staff('receptionist'), '/reception'],
    [account, '/doctor'],
  ] as const) {
    const context = await browser.newContext({ viewport: { width: 375, height: 812 } });
    const page = await context.newPage();
    await login(page, user, home);
    await expect(page.getByText(longName).first()).toBeVisible();
    await expectNoSidewaysScroll(page);
    await context.close();
  }
});

test('tai lai dinh ky khong dong hop huy va khong mat chu dang go', async ({ page }) => {
  test.setTimeout(90_000);
  await staff('admin');
  const { doctorId } = await createQueueDoctor(`Bac Si Tai Lai ${randomCode()}`);
  const bookingCode = addAppointment(doctorId, `Benh Nhan Tai Lai ${randomCode()}`, 'CONFIRMED', null);

  await login(page, await staff('receptionist'), '/reception');
  await field(page, 'Mã phiếu khám').fill('AB12');
  await page.locator('li').filter({ hasText: bookingCode }).getByRole('button', { name: 'Hủy' }).click();
  await field(page, 'Lý do hủy').fill('Dang go do');
  await page.waitForTimeout(11_000);

  await expect(page.getByRole('alertdialog')).toBeVisible();
  await expect(field(page, 'Lý do hủy')).toHaveValue('Dang go do');
  await page.getByRole('button', { name: 'Giữ lại' }).click();
  await expect(field(page, 'Mã phiếu khám')).toHaveValue('AB12');
});

test('hai bac si trung ten co hai muc rieng', async ({ page }) => {
  test.setTimeout(90_000);
  await staff('admin');
  const fullName = `Bac Si Trung Ten ${randomCode()}`;
  for (let index = 0; index < 2; index++) {
    const { doctorId } = await createQueueDoctor(fullName);
    addAppointment(doctorId, `Benh Nhan Trung Ten ${randomCode()}`, 'CHECKED_IN', 1);
  }
  const duplicateKeys: string[] = [];
  page.on('console', (message) => {
    if (message.text().includes('same key')) duplicateKeys.push(message.text());
  });

  await login(page, await staff('receptionist'), '/reception');
  await expect(page.getByRole('heading', { level: 2, name: fullName, exact: true })).toHaveCount(2);
  expect(duplicateKeys).toEqual([]);
});

function addOwnAppointment(patientId: string, doctorId: string, daysAhead: number, status: 'CONFIRMED' | 'CANCELLED') {
  const bookingCode = randomCode();
  const cancelled = status === 'CANCELLED';
  writeDatabase(
    `insert into public.appointments (booking_code, profile_id, doctor_id, appointment_date, slot_start_time, slot_end_time, status, cancel_reason, cancelled_by)
     values ('${bookingCode}', (select id from public.family_profiles where owner_user_id = '${patientId}' and relationship = 'self'), '${doctorId}',
       (now() at time zone 'Asia/Ho_Chi_Minh')::date + ${daysAhead}, '09:00', '09:30', '${status}',
       ${cancelled ? "'Ban viec'" : 'null'}, ${cancelled ? `'${patientId}'` : 'null'})`,
  );
  const [{ id }] = readDatabase(`select id from public.appointments where booking_code = '${bookingCode}'`);
  return { id: id as string, bookingCode };
}

const profileAccessCount = (userId: string) =>
  readDatabase(
    `select count(*)::int as n from public.audit_logs
     where actor_user_id = '${userId}'
        or profile_id in (select id from public.family_profiles where owner_user_id = '${userId}')`,
  )[0].n;

test('trang gia dinh hien lich sap toi gan nhat va khong ghi nhat ky doc ho so', async ({ page }) => {
  const patient = await createPatient();
  const { doctorId } = await createQueueDoctor(`Bac Si Gan Nhat ${randomCode()}`);
  addOwnAppointment(patient.id, doctorId, 1, 'CANCELLED');
  const next = addOwnAppointment(patient.id, doctorId, 2, 'CONFIRMED');
  addOwnAppointment(patient.id, doctorId, 5, 'CONFIRMED');
  const before = profileAccessCount(patient.id);

  await login(page, patient, '/patient');
  const block = page.getByRole('region', { name: 'Lịch khám gần nhất' });
  await expect(block.getByRole('link', { name: 'Mở phiếu khám' })).toHaveAttribute('href', `/patient/appointments/${next.id}`);
  await expect(block.getByText('Phòng P201')).toBeVisible();
  expect(profileAccessCount(patient.id)).toBe(before);
});

test('phieu kham tren dien thoai thay du gio, nguoi kham va ma QR ma khong cuon', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  const patient = await createPatient();
  const { doctorId } = await createQueueDoctor(`Bac Si Phieu Hep ${randomCode()}`);
  const appointment = addOwnAppointment(patient.id, doctorId, 2, 'CONFIRMED');

  await login(page, patient, '/patient');
  await page.goto(`/patient/appointments/${appointment.id}`);
  const main = page.getByRole('main');
  for (const item of [
    main.getByText('09:00', { exact: true }),
    main.getByText(PATIENT_NAME, { exact: true }),
    main.getByText(appointment.bookingCode, { exact: true }),
    main.locator('svg:has(title)').filter({ hasText: 'Mã QR của phiếu khám' }),
  ]) {
    await expect(item).toBeInViewport({ ratio: 1 });
  }
  await expectNoSidewaysScroll(page);
});
