import { expect, test, type Page } from '@playwright/test';
import {
  type Account,
  linkInEmail,
  randomEmail,
  randomPassword,
  readDatabase,
  staff,
  writeDatabase,
} from './support/local-stack';

const CONFIRM_SUBJECT = 'Xác nhận email Smart Clinic';
const GENERIC = 'Chưa lưu được lúc này. Vui lòng thử lại.';
const OVERLAP = 'Ca làm việc này chồng giờ với một ca khác của bác sĩ.';
const MAX_BELOW_BOOKED = 'Không thể giảm số bệnh nhân mỗi khung giờ xuống dưới số đã đặt.';
const EXCEPTION_CONFLICT = 'Khoảng nghỉ này đang có lịch đã xác nhận.';

const field = (page: Page, label: string, exact = false) => page.getByLabel(label, { exact }).filter({ visible: true });

test.describe.configure({ mode: 'serial' });

async function login(page: Page, { email, password }: Account, home: string) {
  await page.goto('/login');
  await field(page, 'Email').fill(email);
  await field(page, 'Mật khẩu').fill(password);
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await expect(page).toHaveURL(home);
}

async function logout(page: Page) {
  await page.getByRole('button', { name: 'Đăng xuất' }).click();
  await expect(page).toHaveURL('/login');
}

async function inviteAndRegisterDoctor(page: Page, fullName: string): Promise<Account> {
  const account: Account = { email: randomEmail(), password: randomPassword() };
  await login(page, await staff('admin'), '/admin');
  await page.goto('/admin/staff');
  await field(page, 'Email').fill(account.email);
  await field(page, 'Vai trò').selectOption('doctor');
  await field(page, 'Họ và tên').fill(fullName);
  await page.getByRole('button', { name: 'Gửi lời mời' }).click();
  await expect(page.getByRole('status')).toHaveText(`Đã mời ${account.email}.`);
  await logout(page);

  await page.goto('/register');
  await field(page, 'Họ và tên').fill(fullName);
  await field(page, 'Email').fill(account.email);
  await field(page, 'Ngày sinh').fill('1990-02-28');
  await field(page, 'Giới tính').selectOption('FEMALE');
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Đăng ký' }).click();
  await expect(page.getByRole('status')).toHaveText('Kiểm tra hộp thư để xác nhận email.');
  const link = await linkInEmail(account.email, CONFIRM_SUBJECT);
  await page.goto(link);
  await field(page, 'Mật khẩu').fill(account.password);
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Xác nhận và đăng nhập' }).click();
  await expect(page).toHaveURL('/doctor');
  await logout(page);
  return account;
}

async function createDoctorProfile(page: Page, fullName: string, account: Account): Promise<string> {
  await login(page, await staff('admin'), '/admin');
  await page.goto('/admin/doctors/new');
  await field(page, 'Tài khoản bác sĩ').selectOption({ label: `${fullName} (${account.email})` });
  await field(page, 'Chuyên khoa').selectOption({ index: 1 });
  await field(page, 'Số năm kinh nghiệm').fill('3');
  await field(page, 'Phí khám (đồng)').fill('150000');
  await page.getByRole('button', { name: 'Lưu' }).click();
  await expect(page).toHaveURL(/\/admin\/doctors\/([0-9a-f-]+)$/);
  return page.url().split('/').pop()!;
}

function nextDateForDow(dow: number): string {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + 3);
  while (date.getUTCDay() !== dow) date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}

function insertConfirmedAppointment(doctorId: string, appointmentDate: string, slotStart: string, slotEnd: string) {
  writeDatabase(
    `insert into public.family_profiles (owner_user_id, full_name, date_of_birth, gender, relationship, phone, created_by)
     values (null, 'Benh Nhan Fixture', '1985-01-01', 'MALE', 'other', '0900000099', (select id from public.users where role='admin' limit 1))`,
  );
  const bookingCode = Math.random().toString(36).slice(2, 10).toUpperCase();
  writeDatabase(
    `insert into public.appointments (booking_code, profile_id, doctor_id, appointment_date, slot_start_time, slot_end_time, status)
     values ('${bookingCode}', (select id from public.family_profiles where full_name='Benh Nhan Fixture' and owner_user_id is null order by created_at desc limit 1), '${doctorId}', '${appointmentDate}', '${slotStart}', '${slotEnd}', 'CONFIRMED')`,
  );
  return bookingCode;
}

test('thêm ca hợp lệ', async ({ page }) => {
  const fullName = 'Bác Sĩ Ca Hợp Lệ';
  const account = await inviteAndRegisterDoctor(page, fullName);
  const doctorId = await createDoctorProfile(page, fullName, account);

  await page.goto(`/admin/doctors/${doctorId}/schedule`);
  await field(page, 'Thứ', true).selectOption('1');
  await field(page, 'Giờ bắt đầu', true).fill('08:00');
  await field(page, 'Giờ kết thúc', true).fill('12:00');
  await field(page, 'Độ dài mỗi khung giờ').selectOption('30');
  await field(page, 'Số bệnh nhân mỗi khung giờ').fill('3');
  await page.getByRole('button', { name: 'Lưu' }).click();
  await expect(page.getByText('Thứ Hai: 08:00–12:00')).toBeVisible();
});

test('ca chồng giờ bị từ chối', async ({ page }) => {
  const fullName = 'Bác Sĩ Ca Chồng Giờ';
  const account = await inviteAndRegisterDoctor(page, fullName);
  const doctorId = await createDoctorProfile(page, fullName, account);

  await page.goto(`/admin/doctors/${doctorId}/schedule`);
  await field(page, 'Thứ', true).selectOption('2');
  await field(page, 'Giờ bắt đầu', true).fill('08:00');
  await field(page, 'Giờ kết thúc', true).fill('12:00');
  await field(page, 'Độ dài mỗi khung giờ').selectOption('30');
  await field(page, 'Số bệnh nhân mỗi khung giờ').fill('1');
  await page.getByRole('button', { name: 'Lưu' }).click();
  await expect(page.getByText('Thứ Ba: 08:00–12:00')).toBeVisible();

  await field(page, 'Thứ', true).selectOption('2');
  await field(page, 'Giờ bắt đầu', true).fill('09:00');
  await field(page, 'Giờ kết thúc', true).fill('13:00');
  await field(page, 'Độ dài mỗi khung giờ').selectOption('30');
  await field(page, 'Số bệnh nhân mỗi khung giờ').fill('1');
  await page.getByRole('button', { name: 'Lưu' }).click();
  await expect(page.locator('form').filter({ hasText: 'Thêm ca làm việc' }).getByRole('alert')).toHaveText(OVERLAP);
});

test('ca co do dai khong chia het slot bi tu choi, khong vao trang loi', async ({ page }) => {
  const fullName = 'Bác Sĩ Ca Lỗi';
  const account = await inviteAndRegisterDoctor(page, fullName);
  const doctorId = await createDoctorProfile(page, fullName, account);

  await page.goto(`/admin/doctors/${doctorId}/schedule`);
  await field(page, 'Thứ', true).selectOption('3');
  await field(page, 'Giờ bắt đầu', true).fill('08:00');
  await field(page, 'Giờ kết thúc', true).fill('08:50');
  await field(page, 'Độ dài mỗi khung giờ').selectOption('30');
  await field(page, 'Số bệnh nhân mỗi khung giờ').fill('1');
  await page.getByRole('button', { name: 'Lưu' }).click();
  await expect(page).toHaveURL(`/admin/doctors/${doctorId}/schedule`);
  await expect(page.locator('form').filter({ hasText: 'Thêm ca làm việc' }).getByRole('alert')).toHaveText(GENERIC);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Ca làm việc');
});

test('giảm số bệnh nhân mỗi khung giờ xuống dưới số đã đặt bị từ chối', async ({ page }) => {
  const fullName = 'Bác Sĩ Giảm Chỗ';
  const account = await inviteAndRegisterDoctor(page, fullName);
  const doctorId = await createDoctorProfile(page, fullName, account);

  await page.goto(`/admin/doctors/${doctorId}/schedule`);
  await field(page, 'Thứ', true).selectOption('4');
  await field(page, 'Giờ bắt đầu', true).fill('08:00');
  await field(page, 'Giờ kết thúc', true).fill('12:00');
  await field(page, 'Độ dài mỗi khung giờ').selectOption('30');
  await field(page, 'Số bệnh nhân mỗi khung giờ').fill('3');
  await page.getByRole('button', { name: 'Lưu' }).click();
  await expect(page.getByText('Thứ Năm: 08:00–12:00')).toBeVisible();

  const appointmentDate = nextDateForDow(4);
  insertConfirmedAppointment(doctorId, appointmentDate, '08:00', '08:30');
  insertConfirmedAppointment(doctorId, appointmentDate, '08:00', '08:30');

  await page.reload();
  await page.getByRole('button', { name: 'Sửa' }).click();
  await field(page, 'Số bệnh nhân mỗi khung giờ').fill('1');
  await page.getByRole('button', { name: 'Lưu' }).click();
  await expect(page.locator('form').filter({ hasText: 'Sửa ca làm việc' }).getByRole('alert')).toHaveText(
    MAX_BELOW_BOOKED,
  );
});

test('thêm ngày nghỉ đụng lịch đã đặt phải xác nhận mới hủy lịch', async ({ page }) => {
  const fullName = 'Bác Sĩ Ngày Nghỉ';
  const account = await inviteAndRegisterDoctor(page, fullName);
  const doctorId = await createDoctorProfile(page, fullName, account);

  await page.goto(`/admin/doctors/${doctorId}/schedule`);
  await field(page, 'Thứ', true).selectOption('5');
  await field(page, 'Giờ bắt đầu', true).fill('08:00');
  await field(page, 'Giờ kết thúc', true).fill('12:00');
  await field(page, 'Độ dài mỗi khung giờ').selectOption('30');
  await field(page, 'Số bệnh nhân mỗi khung giờ').fill('1');
  await page.getByRole('button', { name: 'Lưu' }).click();
  await expect(page.getByText('Thứ Sáu: 08:00–12:00')).toBeVisible();

  const appointmentDate = nextDateForDow(5);
  const bookingCode = insertConfirmedAppointment(doctorId, appointmentDate, '08:00', '08:30');

  await page.reload();
  await field(page, 'Ngày', true).fill(appointmentDate);
  await field(page, 'Lý do', true).fill('Nghỉ phép đột xuất');
  await page.getByRole('button', { name: 'Thêm ngày nghỉ' }).click();
  await expect(page.getByText(EXCEPTION_CONFLICT, { exact: true })).toBeVisible();
  await expect(page.getByText('Hệ thống chưa gửi thông báo cho bệnh nhân')).toBeVisible();

  const otherDate = new Date(Date.parse(appointmentDate) + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const otherCode = insertConfirmedAppointment(doctorId, otherDate, '08:00', '08:30');
  const confirm = page.getByRole('button', { name: 'Xác nhận hủy các lịch đã đặt và lưu ngày nghỉ' });
  await field(page, 'Ngày', true).fill(otherDate);
  await confirm.click();
  await expect(field(page, 'Ngày', true)).toBeEnabled();
  expect(readDatabase(`select status from public.appointments where booking_code = '${otherCode}'`)[0].status).toBe('CONFIRMED');
  await field(page, 'Ngày', true).fill(appointmentDate);
  await confirm.click();
  await expect(field(page, 'Ngày', true)).toBeEnabled();
  expect(readDatabase(`select status from public.appointments where booking_code = '${bookingCode}'`)[0].status).toBe('CONFIRMED');
  await confirm.click();
  await expect(page.getByText(appointmentDate.split('-').reverse().join('/'))).toBeVisible();

  const cancelled = readDatabase(
    `select status from public.appointments where booking_code = '${bookingCode}'`,
  );
  expect(cancelled[0].status).toBe('CANCELLED');
  const notifications = readDatabase(
    `select kind from public.notification_outbox where payload->>'booking_code' = '${bookingCode}'`,
  );
  expect(notifications.some((row: { kind: string }) => row.kind === 'APPOINTMENT_CANCELLED_BY_CLINIC')).toBe(true);
});

test('tắt ca bị từ chối khi còn lịch, hết lịch thì tắt được', async ({ page }) => {
  test.slow();
  const fullName = 'Bác Sĩ Tắt Ca';
  const account = await inviteAndRegisterDoctor(page, fullName);
  const doctorId = await createDoctorProfile(page, fullName, account);

  await page.goto(`/admin/doctors/${doctorId}/schedule`);
  await field(page, 'Thứ', true).selectOption('6');
  await field(page, 'Giờ bắt đầu', true).fill('08:00');
  await field(page, 'Giờ kết thúc', true).fill('12:00');
  await field(page, 'Độ dài mỗi khung giờ').selectOption('30');
  await field(page, 'Số bệnh nhân mỗi khung giờ').fill('1');
  await page.getByRole('button', { name: 'Lưu' }).click();
  const shift = page.locator('li').filter({ hasText: 'Thứ Bảy: 08:00–12:00' });
  await expect(shift).toBeVisible();
  const bookingCode = insertConfirmedAppointment(doctorId, nextDateForDow(6), '08:00', '08:30');

  await shift.getByRole('button', { name: 'Sửa' }).click();
  await expect(page.getByRole('heading', { name: 'Sửa ca làm việc' })).toBeVisible();
  const off = shift.getByRole('button', { name: 'Tắt ca Thứ Bảy: 08:00–12:00' });
  await off.click();
  const dialog = page.getByRole('alertdialog');
  await expect(dialog).toContainText('Thứ Bảy: 08:00–12:00');
  await dialog.getByRole('button', { name: 'Tắt ca' }).click();
  await expect(dialog.getByRole('alert')).toHaveText(
    'Ca này còn lịch đã xác nhận. Nhờ lễ tân hủy các lịch đó hoặc chờ khám xong rồi tắt.',
  );

  writeDatabase(
    `update public.appointments set status = 'CANCELLED', cancel_reason = 'Fixture', cancelled_by = (select id from public.users where role = 'admin' limit 1) where booking_code = '${bookingCode}'`,
  );
  await dialog.getByRole('button', { name: 'Tắt ca' }).click();
  await expect(dialog).not.toBeVisible();
  await expect(shift).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Thêm ca làm việc' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Sửa ca làm việc' })).toHaveCount(0);
  const [row] = readDatabase(`select is_active from public.doctor_schedules where doctor_id = '${doctorId}'`);
  expect(row.is_active).toBe(false);
});
