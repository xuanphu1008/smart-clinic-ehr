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

async function sessionCookieNames(page: Page) {
  return (await page.context().cookies()).map(({ name }) => name).filter((name) => name.startsWith('sb-'));
}

const alert = (page: Page) => page.locator('form').getByRole('alert');

async function expectCleanLogin(page: Page) {
  await expect(page.getByText(PATIENT_NAME)).toHaveCount(0);
  await expect(page.getByText('Hồ sơ gia đình')).toHaveCount(0);
  await expect(page.getByLabel('Email')).toHaveValue('');
  await expect(page.getByLabel('Mật khẩu')).toHaveValue('');
  await expect(alert(page)).toHaveText('');
}

test.describe('mỗi vai trò vào đúng cổng', () => {
  test('bệnh nhân', async ({ page }) => {
    await login(page, await createPatient());
    await expect(page).toHaveURL('/patient');
    await expect(page.getByRole('banner').getByText(PATIENT_NAME)).toBeVisible();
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
  await expect(page.getByRole('banner').getByText(PATIENT_NAME)).toBeVisible();
});

test('sai mật khẩu và email lạ cho cùng thông báo, giữ email', async ({ page }) => {
  const { email } = await createPatient();
  for (const address of [email, `unknown-${email}`]) {
    await login(page, { email: address, password: 'sai-mat-khau' });
    await expect(alert(page)).toHaveText(WRONG_CREDENTIALS);
    await expect(page.getByLabel('Email')).toHaveValue(address);
    await expect(page).toHaveURL('/login');
  }
  expect(await sessionCookieNames(page)).toEqual([]);
});

test('tài khoản bị khóa trước khi đăng nhập', async ({ page }) => {
  const patient = await createPatient();
  await setActive(patient.id, false);
  await login(page, patient);
  await expect(alert(page)).toHaveText(LOCKED);
  expect(await sessionCookieNames(page)).toEqual([]);
});

test('tài khoản bị khóa giữa phiên', async ({ page }) => {
  const patient = await createPatient();
  await login(page, patient);
  await expect(page.getByRole('banner').getByText(PATIENT_NAME)).toBeVisible();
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
  expect(await sessionCookieNames(page)).toEqual([]);

  await setActive(patient.id, true);
  await page.goto('/patient');
  await expect(page).toHaveURL('/login');
});

test('liên kết báo khóa không đăng xuất người dùng hợp lệ', async ({ page }) => {
  await login(page, await createPatient());
  await expect(page).toHaveURL('/patient');
  await page.goto('/login?error=locked');
  await expect(page.getByRole('button', { name: 'Đăng nhập' })).toBeVisible();
  await page.goto('/patient');
  await expect(page).toHaveURL('/patient');
  await expect(page.getByRole('banner').getByText(PATIENT_NAME)).toBeVisible();
});

test('đăng xuất', async ({ page }) => {
  const patient = await createPatient();
  await login(page, { email: `unknown-${patient.email}`, password: 'sai-mat-khau' });
  await expect(alert(page)).toHaveText(WRONG_CREDENTIALS);
  await page.getByLabel('Email').fill(patient.email);
  await page.getByLabel('Mật khẩu').fill(patient.password);
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await expect(page).toHaveURL('/patient');

  await page.getByRole('button', { name: 'Đăng xuất' }).click();
  await expect(page).toHaveURL('/login');
  await expectCleanLogin(page);
  expect(await sessionCookieNames(page)).toEqual([]);

  await page.goBack();
  await expect(page).toHaveURL('/login');
  await expectCleanLogin(page);

  await page.goto('/patient');
  await expect(page).toHaveURL('/login');
});

test('trang không tồn tại', async ({ page }) => {
  const response = await page.goto('/khong-co');
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1, name: 'Không tìm thấy trang' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Về trang chính' })).toHaveAttribute('href', '/patient');
});

test('không có thanh cuộn ngang ở điện thoại', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  const expectNoHorizontalScroll = async (path: string) => {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const { scrollWidth, clientWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(scrollWidth, path).toBeLessThanOrEqual(clientWidth);
  };
  await expectNoHorizontalScroll('/login');
  await expectNoHorizontalScroll('/register');
  await login(page, await createPatient());
  await expect(page).toHaveURL('/patient');
  await expectNoHorizontalScroll('/patient');
});

test('mỗi trang có tiêu đề riêng', async ({ page }) => {
  await page.goto('/login');
  await expect(page).toHaveTitle('Đăng nhập – Smart Clinic');
  await page.goto('/register');
  await expect(page).toHaveTitle('Đăng ký – Smart Clinic');
  await page.goto('/khong-co');
  await expect(page).toHaveTitle('Không tìm thấy trang – Smart Clinic');
});

test('các trang đang giữ trong bộ nhớ không trùng id', async ({ page }) => {
  await page.goto('/login');
  await page.getByRole('link', { name: 'Quên mật khẩu?' }).click();
  await expect(page).toHaveURL('/forgot-password');
  await page.getByRole('link', { name: 'Đăng nhập' }).click();
  await page.getByRole('link', { name: 'Đăng ký' }).click();
  await expect(page).toHaveURL('/register');
  const duplicates = await page.evaluate(() => {
    const seen = new Set<string>();
    const found: string[] = [];
    for (const { id } of document.querySelectorAll('[id]')) {
      if (id && seen.has(id)) found.push(id);
      seen.add(id);
    }
    return found;
  });
  expect(duplicates).toEqual([]);
});
