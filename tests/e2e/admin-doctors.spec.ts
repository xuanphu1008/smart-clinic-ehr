import { expect, test, type Page } from '@playwright/test';
import { type Account, linkInEmail, randomEmail, randomPassword, readDatabase, staff } from './support/local-stack';

const CONFIRM_SUBJECT = 'Xác nhận email Smart Clinic';
const LICENSE_TAKEN = 'Số chứng chỉ hành nghề này đã dùng cho bác sĩ khác.';

const field = (page: Page, label: string | RegExp) => page.getByLabel(label).filter({ visible: true });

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

async function inviteDoctor(page: Page, email: string, fullName: string) {
  await page.goto('/admin/staff');
  await field(page, 'Email').fill(email);
  await field(page, 'Vai trò').selectOption('doctor');
  await field(page, 'Họ và tên').fill(fullName);
  await page.getByRole('button', { name: 'Gửi lời mời' }).click();
  await expect(page.getByRole('status')).toHaveText(`Đã mời ${email}.`);
}

async function registerAndConfirm(page: Page, account: Account, fullName: string) {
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
}

async function inviteAndRegisterDoctor(page: Page, fullName: string): Promise<Account> {
  const account: Account = { email: randomEmail(), password: randomPassword() };
  await login(page, await staff('admin'), '/admin');
  await inviteDoctor(page, account.email, fullName);
  await logout(page);
  await registerAndConfirm(page, account, fullName);
  await logout(page);
  return account;
}

test('tạo hồ sơ bác sĩ, sửa phòng, tắt nhận lịch', async ({ page }) => {
  const fullName = 'Bác Sĩ Hồ Sơ Mới';
  const account = await inviteAndRegisterDoctor(page, fullName);

  await login(page, await staff('admin'), '/admin');
  await page.goto('/admin/doctors/new');
  await field(page, 'Tài khoản bác sĩ').selectOption({ label: `${fullName} (${account.email})` });
  await field(page, 'Chuyên khoa').selectOption({ index: 1 });
  await field(page, 'Số chứng chỉ hành nghề (không bắt buộc)').fill('LIC-TASK3-001');
  await field(page, 'Số năm kinh nghiệm').fill('5');
  await field(page, 'Phí khám (đồng)').fill('200000');
  await page.getByRole('button', { name: 'Lưu' }).click();

  await expect(page).toHaveURL(/\/admin\/doctors\/[0-9a-f-]+$/);
  const created = readDatabase(
    `select room_number, consultation_fee, is_active from public.doctors where license_number = 'LIC-TASK3-001'`,
  );
  expect(created).toHaveLength(1);
  expect(Number(created[0].consultation_fee)).toBe(200000);
  expect(created[0].is_active).toBe(true);

  await field(page, 'Số phòng (không bắt buộc)').fill('P201');
  await field(page, 'Đang nhận lịch khám').uncheck();
  await page.getByRole('button', { name: 'Lưu' }).click();

  const updated = readDatabase(
    `select room_number, is_active from public.doctors where license_number = 'LIC-TASK3-001'`,
  );
  expect(updated[0].room_number).toBe('P201');
  expect(updated[0].is_active).toBe(false);
});

test('số chứng chỉ trùng thì báo lỗi', async ({ page }) => {
  const nameA = 'Bác Sĩ Chứng Chỉ Một';
  const nameB = 'Bác Sĩ Chứng Chỉ Hai';
  const accountA = await inviteAndRegisterDoctor(page, nameA);
  const accountB = await inviteAndRegisterDoctor(page, nameB);

  await login(page, await staff('admin'), '/admin');
  await page.goto('/admin/doctors/new');
  await field(page, 'Tài khoản bác sĩ').selectOption({ label: `${nameA} (${accountA.email})` });
  await field(page, 'Chuyên khoa').selectOption({ index: 1 });
  await field(page, 'Số chứng chỉ hành nghề (không bắt buộc)').fill('LIC-TASK3-DUP');
  await field(page, 'Số năm kinh nghiệm').fill('1');
  await field(page, 'Phí khám (đồng)').fill('100000');
  await page.getByRole('button', { name: 'Lưu' }).click();
  await expect(page).toHaveURL(/\/admin\/doctors\/[0-9a-f-]+$/);

  await page.goto('/admin/doctors/new');
  await field(page, 'Tài khoản bác sĩ').selectOption({ label: `${nameB} (${accountB.email})` });
  await field(page, 'Chuyên khoa').selectOption({ index: 1 });
  await field(page, 'Số chứng chỉ hành nghề (không bắt buộc)').fill('LIC-TASK3-DUP');
  await field(page, 'Số năm kinh nghiệm').fill('1');
  await field(page, 'Phí khám (đồng)').fill('100000');
  await page.getByRole('button', { name: 'Lưu' }).click();
  await expect(page.locator('form').getByRole('alert')).toHaveText(LICENSE_TAKEN);
  await expect(page).toHaveURL('/admin/doctors/new');
});
