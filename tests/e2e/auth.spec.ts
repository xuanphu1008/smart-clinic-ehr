import { expect, test, type Page } from '@playwright/test';
import { type Account, createPatient, PATIENT_NAME, setActive, STAFF, staff } from './support/local-stack';

const LOCKED = 'Tài khoản đã bị khóa. Vui lòng liên hệ phòng khám.';
const WRONG_CREDENTIALS = 'Email hoặc mật khẩu không đúng.';

async function login(page: Page, { email, password }: Account) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Mật khẩu').fill(password);
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
}

async function sessionCookies(page: Page) {
  return (await page.context().cookies()).filter(({ name }) => name.startsWith('sb-'));
}

const alert = (page: Page) => page.locator('form').getByRole('alert');

test.describe('mỗi vai trò vào đúng cổng', () => {
  test('bệnh nhân', async ({ page }) => {
    await login(page, await createPatient());
    await expect(page).toHaveURL('/patient');
    await expect(page.getByText(PATIENT_NAME)).toBeVisible();
  });

  for (const [role, path] of [['receptionist', '/reception'], ['doctor', '/doctor'], ['admin', '/admin']] as const) {
    test(role, async ({ page }) => {
      await login(page, await staff(role));
      await expect(page).toHaveURL(path);
      await expect(page.getByText(STAFF[role].fullName)).toBeVisible();
    });
  }
});

test('chưa đăng nhập thì về trang đăng nhập', async ({ page }) => {
  await page.goto('/patient');
  await expect(page).toHaveURL('/login');
  await expect(page.getByRole('button', { name: 'Đăng nhập' })).toBeVisible();
});

test('bệnh nhân mở cổng quản trị thì về cổng của mình', async ({ page }) => {
  await login(page, await createPatient());
  await expect(page).toHaveURL('/patient');
  await page.goto('/admin');
  await expect(page).toHaveURL('/patient');
  await expect(page.getByText(PATIENT_NAME)).toBeVisible();
});

test('sai mật khẩu và email lạ cho cùng thông báo, giữ email', async ({ page }) => {
  const { email } = await createPatient();
  for (const address of [email, `unknown-${email}`]) {
    await login(page, { email: address, password: 'sai-mat-khau' });
    await expect(alert(page)).toHaveText(WRONG_CREDENTIALS);
    await expect(page.getByLabel('Email')).toHaveValue(address);
    await expect(page).toHaveURL('/login');
  }
  expect(await sessionCookies(page)).toEqual([]);
});

test('tài khoản bị khóa trước khi đăng nhập', async ({ page }) => {
  const patient = await createPatient();
  await setActive(patient.id, false);
  await login(page, patient);
  await expect(alert(page)).toHaveText(LOCKED);
  expect(await sessionCookies(page)).toEqual([]);
});

test('tài khoản bị khóa giữa phiên', async ({ page }) => {
  const patient = await createPatient();
  await login(page, patient);
  await expect(page.getByText(PATIENT_NAME)).toBeVisible();
  await setActive(patient.id, false);

  const documents: string[] = [];
  page.on('request', (request) => {
    if (request.isNavigationRequest()) documents.push(new URL(request.url()).pathname);
  });
  await page.reload();
  await expect(page).toHaveURL('/login?error=locked');
  await expect(alert(page)).toHaveText(LOCKED);
  await page.waitForTimeout(1000);
  await expect(page).toHaveURL('/login?error=locked');
  expect(documents).toEqual(['/patient', '/login']);
});

test('đăng xuất', async ({ page }) => {
  await login(page, await createPatient());
  await page.getByRole('button', { name: 'Đăng xuất' }).click();
  await expect(page).toHaveURL('/login');
  await expect(page.getByLabel('Email')).toHaveValue('');
  await expect(page.getByLabel('Mật khẩu')).toHaveValue('');
  await expect(page.getByText(PATIENT_NAME)).toBeHidden();
  expect(await sessionCookies(page)).toEqual([]);
  await page.goto('/patient');
  await expect(page).toHaveURL('/login');
});
