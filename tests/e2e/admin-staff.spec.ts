import { expect, test, type Page } from '@playwright/test';
import {
  type Account,
  createDoctorAccount,
  linkInEmail,
  randomEmail,
  randomPassword,
  staff,
  STAFF,
  writeDatabase,
} from './support/local-stack';

const CONFIRM_SUBJECT = 'Xác nhận email Smart Clinic';
const ALREADY_SENT = 'Email này đang có lời mời còn hiệu lực.';

test.describe.configure({ mode: 'serial' });

async function login(page: Page, { email, password }: Account, home: string) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Mật khẩu').fill(password);
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await expect(page).toHaveURL(home);
}

async function logout(page: Page) {
  await page.getByRole('button', { name: 'Đăng xuất' }).click();
  await expect(page).toHaveURL('/login');
}

async function inviteStaff(page: Page, { email, role, fullName }: { email: string; role: string; fullName: string }) {
  await page.goto('/admin/staff');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Vai trò').selectOption(role);
  await page.getByLabel('Họ và tên').fill(fullName);
  await page.getByRole('button', { name: 'Gửi lời mời' }).click();
}

async function registerAndConfirm(page: Page, account: Account, fullName: string) {
  await page.goto('/register');
  await page.getByLabel('Họ và tên').fill(fullName);
  await page.getByLabel('Email').fill(account.email);
  await page.getByLabel('Ngày sinh').fill('1990-02-28');
  await page.getByLabel('Giới tính').selectOption('FEMALE');
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Đăng ký' }).click();
  await expect(page.getByRole('status')).toHaveText('Kiểm tra hộp thư để xác nhận email.');

  const link = await linkInEmail(account.email, CONFIRM_SUBJECT);
  await page.goto(link);
  await page.getByLabel('Mật khẩu').fill(account.password);
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Xác nhận và đăng nhập' }).click();
  await expect(page).toHaveURL('/doctor');
}

test('mời bác sĩ, đăng ký đúng email thì vào cổng bác sĩ', async ({ page }) => {
  const account: Account = { email: randomEmail(), password: randomPassword() };
  await login(page, await staff('admin'), '/admin');
  await inviteStaff(page, { email: account.email, role: 'doctor', fullName: 'Bác Sĩ Được Mời' });
  await expect(page.getByRole('status')).toHaveText(`Đã mời ${account.email}.`);

  await logout(page);
  await registerAndConfirm(page, account, 'Bác Sĩ Được Mời');
  await expect(page.getByRole('banner').getByText('Bác Sĩ Được Mời')).toBeVisible();
});

test('mời trùng email còn hạn thì báo lỗi', async ({ page }) => {
  const email = randomEmail();
  await login(page, await staff('admin'), '/admin');
  await inviteStaff(page, { email, role: 'receptionist', fullName: 'Lễ Tân Một' });
  await expect(page.getByRole('status')).toHaveText(`Đã mời ${email}.`);

  await inviteStaff(page, { email, role: 'receptionist', fullName: 'Lễ Tân Hai' });
  await expect(page.locator('form').getByRole('alert')).toHaveText(ALREADY_SENT);
});

test('thu hồi lời mời rồi mời lại được', async ({ page }) => {
  const email = randomEmail();
  await login(page, await staff('admin'), '/admin');
  await inviteStaff(page, { email, role: 'receptionist', fullName: 'Lễ Tân Thu Hồi' });
  await expect(page.getByRole('status')).toHaveText(`Đã mời ${email}.`);

  await page
    .getByRole('listitem')
    .filter({ hasText: email })
    .getByRole('button', { name: `Thu hồi lời mời ${email}` })
    .click();
  await page.getByRole('button', { name: 'Thu hồi', exact: true }).click();
  const invitationList = page.locator('section').filter({ hasText: 'Lời mời chưa dùng' });
  await expect(invitationList.getByText(email)).toHaveCount(0);

  await inviteStaff(page, { email, role: 'receptionist', fullName: 'Lễ Tân Thu Hồi' });
  await expect(page.getByRole('status')).toHaveText(`Đã mời ${email}.`);
});

test('lễ tân gõ thẳng đường dẫn quản trị thì về cổng của mình', async ({ page }) => {
  await login(page, await staff('receptionist'), '/reception');
  await page.goto('/admin/staff');
  await expect(page).toHaveURL('/reception');
  await expect(page.getByRole('banner').getByText(STAFF.receptionist.fullName)).toBeVisible();
});

test('khóa tài khoản nhân viên thì phiên đang mở mất quyền, mở khóa thì dùng lại được', async ({ page, browser }) => {
  const fullName = `Bác Sĩ Nghỉ Việc ${randomEmail().split('@')[0]}`;
  const account = await createDoctorAccount(fullName);
  const doctorPage = await (await browser.newContext()).newPage();
  await login(doctorPage, account, '/doctor');

  await login(page, await staff('admin'), '/admin');
  await page.goto('/admin/staff');
  const own = page.getByRole('listitem').filter({ hasText: STAFF.admin.email });
  await expect(own.getByText('Tài khoản của bạn')).toBeVisible();
  await expect(own.getByRole('button')).toHaveCount(0);

  const row = page.getByRole('listitem').filter({ hasText: account.email });
  await row.getByRole('button', { name: `Khóa tài khoản ${fullName}` }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Khóa', exact: true }).click();
  await expect(row.getByText('Đã khóa')).toBeVisible();
  await doctorPage.goto('/doctor');
  await expect(doctorPage).not.toHaveURL('/doctor');

  await row.getByRole('button', { name: `Mở khóa tài khoản ${fullName}` }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Mở khóa', exact: true }).click();
  await expect(row.getByText('Đã khóa')).toHaveCount(0);
  await doctorPage.context().clearCookies();
  await login(doctorPage, account, '/doctor');
});

test('lời mời hết hạn có nhãn và mời lại được', async ({ page }) => {
  const email = randomEmail();
  await login(page, await staff('admin'), '/admin');
  await inviteStaff(page, { email, role: 'receptionist', fullName: 'Lễ Tân Hết Hạn' });
  await expect(page.getByRole('status')).toHaveText(`Đã mời ${email}.`);
  writeDatabase(`update public.staff_invitations set expires_at = now() - interval '1 minute' where email = '${email}'`);

  await page.reload();
  const row = page.getByRole('listitem').filter({ hasText: email });
  await expect(row.getByText('Đã hết hạn')).toBeVisible();
  await inviteStaff(page, { email, role: 'receptionist', fullName: 'Lễ Tân Hết Hạn' });
  await expect(page.getByRole('status')).toHaveText(`Đã mời ${email}.`);
  await expect(row).toHaveCount(1);
  await expect(row.getByText('Đã hết hạn')).toHaveCount(0);
});
