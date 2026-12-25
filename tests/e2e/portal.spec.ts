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
import { chooseSlot } from './support/actions';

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

  await login(page, await staff('receptionist'), '/reception');
  await expect(page.getByRole('heading', { level: 2, name: fullName, exact: true })).toHaveCount(2);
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

async function openBooking(page: Page, maxPatientsPerSlot: number, endTime = '22:00') {
  const patient = await createPatient();
  const { doctorId } = await createQueueDoctor(`Bac Si Dat Lich ${randomCode()}`);
  for (let day = 0; day <= 6; day++) {
    writeDatabase(
      `insert into public.doctor_schedules (doctor_id, day_of_week, start_time, end_time, slot_duration_minutes, max_patients_per_slot)
       values ('${doctorId}', ${day}, '06:00', '${endTime}', 30, ${maxPatientsPerSlot})`,
    );
  }
  const [{ specialty_id: specialtyId }] = readDatabase(`select specialty_id from public.doctors where id = '${doctorId}'`);
  await login(page, patient, '/patient');
  await page.goto(`/patient/appointments/new?specialty=${specialtyId}&doctor=${doctorId}`);
  await page.waitForLoadState('networkidle');
  return { patient, doctorId };
}

const appointmentsOf = (doctorId: string) =>
  readDatabase(
    `select a.slot_start_time::text as start, a.appointment_date::text as date, p.owner_user_id
     from public.appointments a join public.family_profiles p on p.id = a.profile_id
     where a.doctor_id = '${doctorId}' and a.status = 'CONFIRMED'`,
  );

const bookButton = (page: Page) => page.getByRole('button', { name: 'Đặt lịch', exact: true }).filter({ visible: true });
const openSlots = (page: Page) => page.locator('input[name="slot"]:not([disabled])').filter({ visible: true });
const TICKET_URL = /\/patient\/appointments\/[0-9a-f-]+$/;

test('chon gio chua dat lich, thieu gio thi khong gui len may chu', async ({ page }) => {
  const { doctorId } = await openBooking(page, 5);
  await field(page, 'Hồ sơ đặt khám').selectOption({ index: 1 });
  let posts = 0;
  page.on('request', (request) => {
    if (request.method() === 'POST') posts++;
  });

  await bookButton(page).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Vui lòng chọn giờ khám.' })).toBeVisible();
  await expect(openSlots(page).first()).toBeFocused();

  await chooseSlot(page);
  await expect(page.getByText('Vui lòng chọn giờ khám.')).toHaveCount(0);
  await page.locator('input[name="slot"]:checked').filter({ visible: true }).press('Enter');
  await page.waitForTimeout(500);
  expect(posts).toBe(0);
  expect(appointmentsOf(doctorId)).toHaveLength(0);
});

test('gio vua het cho thi giu ho so va ghi chu, chon gio khac dat duoc', async ({ page }) => {
  const { patient, doctorId } = await openBooking(page, 1);
  const profile = field(page, 'Hồ sơ đặt khám');
  const note = field(page, 'Ghi chú triệu chứng (không bắt buộc)');
  await profile.selectOption({ index: 1 });
  const profileId = await profile.inputValue();
  await note.fill('Ho keo dai');
  const taken = await chooseSlot(page);
  const [date, start] = taken.split('|') as [string, string];
  const other = await createPatient();
  writeDatabase(
    `insert into public.appointments (booking_code, profile_id, doctor_id, appointment_date, slot_start_time, slot_end_time, status)
     values ('${randomCode()}', (select id from public.family_profiles where owner_user_id = '${other.id}' and relationship = 'self'),
       '${doctorId}', '${date}', '${start}', ('${start}'::time + interval '30 minutes')::time, 'CONFIRMED')`,
  );

  await bookButton(page).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Khung giờ vừa hết chỗ' })).toBeVisible();
  await expect(profile).toHaveValue(profileId);
  await expect(note).toHaveValue('Ho keo dai');
  const review = page.getByRole('region', { name: 'Xem lại' });
  await expect(review.locator('dt:text-is("Giờ khám") + dd')).toHaveText('Chưa chọn');
  await expect(page.locator('input[name="slot"]:checked').filter({ visible: true })).toHaveCount(0);

  const next = await chooseSlot(page, date);
  await bookButton(page).click();
  await expect(page).toHaveURL(TICKET_URL);
  const mine = appointmentsOf(doctorId).filter((row: { owner_user_id: string }) => row.owner_user_id === patient.id);
  expect(mine).toHaveLength(1);
  expect(`${mine[0].date}|${mine[0].start}`.startsWith(next)).toBe(true);
});

test('ngay vua het gio cuoi thi bao da chuyen sang ngay khac', async ({ page }) => {
  const { doctorId } = await openBooking(page, 1, '06:30');
  await field(page, 'Hồ sơ đặt khám').selectOption({ index: 1 });
  const [date, start] = (await chooseSlot(page)).split('|') as [string, string];
  const other = await createPatient();
  writeDatabase(
    `insert into public.appointments (booking_code, profile_id, doctor_id, appointment_date, slot_start_time, slot_end_time, status)
     values ('${randomCode()}', (select id from public.family_profiles where owner_user_id = '${other.id}' and relationship = 'self'),
       '${doctorId}', '${date}', '${start}', ('${start}'::time + interval '30 minutes')::time, 'CONFIRMED')`,
  );

  await bookButton(page).click();
  const notice = page.getByRole('alert').filter({ hasText: 'Khung giờ vừa hết chỗ' });
  await expect(notice).toContainText(`Ngày ${date.split('-').reverse().join('/')} không còn giờ trống, đang hiện ngày`);
  await openSlots(page).first().check();
  await expect(notice).toHaveCount(0);
  expect(appointmentsOf(doctorId)).toHaveLength(1);
});

for (const role of ['benh nhan', 'le tan'] as const) {
  test(`bac si vua bao nghi thi ngay do bien mat khoi bieu mau cua ${role}`, async ({ page }) => {
    test.setTimeout(90_000);
    const { patient, doctorId } = await openBooking(page, 5);
    if (role === 'le tan') {
      const [{ id: profileId }] = readDatabase(`select id from public.family_profiles where owner_user_id = '${patient.id}'`);
      const { search } = new URL(page.url());
      await page.getByRole('button', { name: 'Đăng xuất' }).click();
      await expect(page).toHaveURL(/\/login/);
      await login(page, await staff('receptionist'), '/reception');
      await page.goto(`/reception/book${search}&profile=${profileId}`);
      await page.waitForLoadState('networkidle');
    }
    await field(page, 'Hồ sơ đặt khám').selectOption({ index: 1 });
    const [date] = (await chooseSlot(page)).split('|') as [string];
    writeDatabase(
      `insert into public.doctor_schedule_exceptions (doctor_id, exception_date, reason) values ('${doctorId}', '${date}', 'Hop dot xuat')`,
    );

    await bookButton(page).click();
    await expect(page.getByRole('alert').filter({ hasText: 'Bác sĩ nghỉ vào ngày này.' })).toBeVisible();
    await expect(page.locator(`input[name="day"][value="${date}"]`).filter({ visible: true })).toHaveCount(0);
    await expect(page.locator('input[name="slot"]:checked').filter({ visible: true })).toHaveCount(0);
    expect(appointmentsOf(doctorId)).toHaveLength(0);
  });
}

async function tabTo(page: Page, target: ReturnType<Page['locator']>) {
  for (let step = 0; step < 60; step++) {
    if (await target.evaluate((element) => element === document.activeElement)) return;
    await page.keyboard.press('Tab');
  }
  await expect(target).toBeFocused();
}

test('dat lich chi bang ban phim', async ({ page }) => {
  const { doctorId } = await openBooking(page, 5);
  await tabTo(page, page.locator('input[name="day"]:checked').filter({ visible: true }));
  await page.keyboard.press('ArrowRight');
  await tabTo(page, openSlots(page).first());
  await page.keyboard.press('ArrowRight');
  const chosen = await page.locator('input[name="slot"]:checked').filter({ visible: true }).getAttribute('value');
  await tabTo(page, field(page, 'Hồ sơ đặt khám'));
  await page.keyboard.press('ArrowDown');
  await tabTo(page, bookButton(page));
  await page.keyboard.press('Enter');

  await expect(page).toHaveURL(TICKET_URL);
  const rows = appointmentsOf(doctorId);
  expect(rows).toHaveLength(1);
  expect(`${rows[0].date}|${rows[0].start}`.startsWith(chosen!)).toBe(true);
});

test('quan tri khong cuon ngang o man hep', async ({ page }) => {
  test.setTimeout(90_000);
  const admin = await staff('admin');
  const longName = `Bac Si ${randomCode().repeat(6)} Ten Rat Dai`;
  const { doctorId } = await createQueueDoctor(longName);
  writeDatabase(
    `insert into public.doctor_schedules (doctor_id, day_of_week, start_time, end_time, slot_duration_minutes, max_patients_per_slot)
     values ('${doctorId}', 1, '08:00', '12:00', 30, 2)`,
  );
  writeDatabase(
    `insert into public.doctor_schedule_exceptions (doctor_id, exception_date, start_time, end_time, reason)
     values ('${doctorId}', (now() at time zone 'Asia/Ho_Chi_Minh')::date + 10, '08:00', '10:00', '${randomCode().repeat(8)}')`,
  );
  const email = `${randomCode().repeat(7)}@test.local`.toLowerCase();
  writeDatabase(
    `insert into public.staff_invitations (email, role, full_name) values ('${email}', 'receptionist', '${longName}')`,
  );

  try {
    await page.setViewportSize({ width: 375, height: 812 });
    await login(page, admin, '/admin');
    for (const [url, text] of [
      ['/admin/staff', email],
      ['/admin/doctors', longName],
      [`/admin/doctors/${doctorId}/schedule`, 'Thứ Hai: 08:00–12:00'],
    ] as const) {
      await page.goto(url);
      await expect(page.getByText(text).filter({ visible: true }).first()).toBeVisible();
      await expectNoSidewaysScroll(page);
    }
  } finally {
    writeDatabase(`delete from public.staff_invitations where email = '${email}'`);
  }
});
