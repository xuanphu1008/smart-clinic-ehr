import { expect, test, type Page } from '@playwright/test';
import { type Account, linkInEmail, randomEmail, randomPassword, staff, STAFF } from './support/local-stack';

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
