import { expect, test, type Page } from '@playwright/test';
import {
  type Account,
  createPatient,
  emailHtml,
  emailsTo,
  findAccount,
  randomEmail,
  randomPassword,
  setActive,
} from './support/local-stack';

const FULL_NAME = 'Trần Đăng Ký';
const CHECK_INBOX = 'Kiểm tra hộp thư để xác nhận email.';
const CONSENT_REQUIRED = 'Bạn cần đồng ý với chính sách xử lý dữ liệu.';
const CONFIRM_FAILED = 'Liên kết xác nhận không hợp lệ hoặc đã hết hạn.';

const newAccount = (): Account => ({ email: randomEmail(), password: randomPassword() });

async function fillForm(page: Page, { email, password }: Account) {
  await page.goto('/register');
  await page.getByLabel('Họ và tên').fill(FULL_NAME);
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Mật khẩu').fill(password);
  await page.getByLabel('Ngày sinh').fill('1990-02-28');
  await page.getByLabel('Giới tính').selectOption('FEMALE');
  await page.getByLabel('Số điện thoại').fill('0901234567');
  await page.getByRole('checkbox').check();
}

const submit = (page: Page) => page.getByRole('button', { name: 'Đăng ký' }).click();

async function register(page: Page, account: Account) {
  await fillForm(page, account);
  await submit(page);
  await expect(page.getByRole('status')).toHaveText(CHECK_INBOX);
}

async function login(page: Page, { email, password }: Account) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Mật khẩu').fill(password);
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
}

const alert = (page: Page) => page.locator('form').getByRole('alert');

async function confirmationEmail(email: string) {
  await expect.poll(async () => (await emailsTo(email)).length).toBe(1);
  const [message] = await emailsTo(email);
  return { subject: message!.Subject, html: await emailHtml(message!.ID) };
}

async function confirmationLink(email: string) {
  const { html } = await confirmationEmail(email);
  const href = html.match(/href="([^"]+)"/)?.[1]?.replaceAll('&amp;', '&');
  expect(href?.startsWith('http://localhost:3000/auth/confirm?token_hash=')).toBe(true);
  return href!;
}

async function hasSession(page: Page) {
  return (await page.context().cookies()).some(({ name }) => /^sb-.+-auth-token(\.\d+)?$/.test(name));
}

test('đăng ký trọn vẹn', async ({ page }) => {
  const account = newAccount();
  await register(page, account);
  await expect(page).toHaveURL('/register');
  expect(await hasSession(page)).toBe(false);

  const { subject, html } = await confirmationEmail(account.email);
  expect(subject).toBe('Xác nhận email Smart Clinic');
  expect(/<img|src=|url\(/i.test(html)).toBe(false);

  await page.goto(await confirmationLink(account.email));
  await expect(page).toHaveURL('/patient');
  await expect(page.getByText(FULL_NAME, { exact: true })).toBeVisible();

  const { users, profiles, consents } = await findAccount(account.email);
  expect(users).toHaveLength(1);
  expect(users[0].phone).toBe('0901234567');
  expect(profiles).toEqual([
    {
      full_name: FULL_NAME,
      date_of_birth: '1990-02-28',
      gender: 'FEMALE',
      relationship: 'self',
      phone: '0901234567',
    },
  ]);
  expect(consents).toEqual([{ purpose: 'HEALTH_DATA_PROCESSING', policy_version: '2026-12' }]);
});

test('chưa xác nhận thì chưa đăng nhập được', async ({ page }) => {
  const account = newAccount();
  await register(page, account);

  await login(page, { ...account, password: 'sai-mat-khau' });
  await expect(alert(page)).toHaveText('Email hoặc mật khẩu không đúng.');
  await login(page, account);
  await expect(alert(page)).toHaveText('Email chưa được xác nhận. Vui lòng kiểm tra hộp thư.');
  expect(await hasSession(page)).toBe(false);
});

test('không đồng ý chính sách thì máy chủ từ chối', async ({ page }) => {
  const account = newAccount();
  await fillForm(page, account);
  await page.getByRole('checkbox').uncheck();

  const sentToServer = page.waitForRequest(
    (request) => request.method() === 'POST' && new URL(request.url()).pathname === '/register',
  );
  await submit(page);
  await sentToServer;

  await expect(page.getByRole('checkbox')).toHaveAccessibleDescription(CONSENT_REQUIRED);
  await expect(page.getByText(CONSENT_REQUIRED)).toBeVisible();
  await expect(page.getByRole('checkbox')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByRole('checkbox')).not.toBeChecked();
  expect((await findAccount(account.email)).users).toEqual([]);
  expect(await emailsTo(account.email)).toEqual([]);
});

test('dữ liệu sai thì báo lỗi cạnh đúng ô và giữ các ô khác', async ({ page }) => {
  const account = { email: randomEmail(), password: '1234567' };
  const tomorrow = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' }).format(Date.now() + 86_400_000);
  await fillForm(page, account);
  await page.getByLabel('Ngày sinh').fill(tomorrow);
  await page.getByLabel('Số điện thoại').fill('12345');

  for (let attempt = 0; attempt < 2; attempt++) {
    await submit(page);
    await expect(page.getByLabel('Mật khẩu')).toHaveAccessibleDescription('Mật khẩu cần ít nhất 8 ký tự.');
    await expect(page.getByLabel('Ngày sinh')).toHaveAccessibleDescription('Ngày sinh phải từ 01/01/1900 đến hôm nay.');
    await expect(page.getByLabel('Số điện thoại')).toHaveAccessibleDescription('Số điện thoại không hợp lệ.');
    await expect(page.locator('[aria-invalid="true"]')).toHaveCount(3);

    await expect(page.getByLabel('Họ và tên')).toHaveValue(FULL_NAME);
    await expect(page.getByLabel('Email')).toHaveValue(account.email);
    await expect(page.getByLabel('Ngày sinh')).toHaveValue(tomorrow);
    await expect(page.getByLabel('Giới tính')).toHaveValue('FEMALE');
    await expect(page.getByLabel('Số điện thoại')).toHaveValue('12345');
    await expect(page.getByRole('checkbox')).toBeChecked();
    await expect(page.getByLabel('Mật khẩu')).toHaveValue('');
    await page.getByLabel('Mật khẩu').fill(account.password);
  }
  await expect(page).toHaveURL('/register');
  expect((await findAccount(account.email)).users).toEqual([]);
});

test('email đã có tài khoản thì hiện như đăng ký mới', async ({ page }) => {
  await register(page, newAccount());
  const newAccountPage = await page.locator('main').innerText();

  const existing = await createPatient();
  await register(page, { email: existing.email, password: randomPassword() });
  expect(await page.locator('main').innerText()).toBe(newAccountPage);

  const { users, profiles, consents } = await findAccount(existing.email);
  expect(users).toHaveLength(1);
  expect(users[0].id).toBe(existing.id);
  expect(profiles).toHaveLength(1);
  expect(consents).toHaveLength(1);

  await login(page, existing);
  await expect(page).toHaveURL('/patient');
});

test('mở liên kết xác nhận lần hai', async ({ page }) => {
  const account = newAccount();
  await register(page, account);
  const link = await confirmationLink(account.email);

  await page.goto(`${link}&next=//example.com`);
  await expect(page).toHaveURL('/patient');
  await page.getByRole('button', { name: 'Đăng xuất' }).click();
  await expect(page).toHaveURL('/login');

  await page.goto(link);
  await expect(page).toHaveURL('/login?error=confirm');
  await expect(alert(page)).toHaveText(CONFIRM_FAILED);

  await page.getByLabel('Email').fill(account.email);
  await page.getByLabel('Mật khẩu').fill(account.password);
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await expect(page).toHaveURL('/patient');
  await expect(page.getByText(FULL_NAME, { exact: true })).toBeVisible();
});

test('liên kết xác nhận sai thì về đường dẫn cố định, không lưu đệm', async ({ request }) => {
  for (const query of [
    '',
    '?type=email',
    '?token_hash=sai&type=email&next=//example.com',
    '?token_hash=sai&type=recovery&next=https://example.com',
  ]) {
    const response = await request.get(`/auth/confirm${query}`, { maxRedirects: 0 });
    expect(response.status()).toBe(303);
    expect(response.headers()['location']).toBe('/login?error=confirm');
    expect(response.headers()['cache-control']).toContain('no-store');
  }
});

test('loại liên kết khác email bị từ chối và không dùng mất mã', async ({ page }) => {
  const account = newAccount();
  await register(page, account);
  const link = await confirmationLink(account.email);

  await page.goto(link.replace('type=email', 'type=signup'));
  await expect(page).toHaveURL('/login?error=confirm');
  expect(await hasSession(page)).toBe(false);

  await page.goto(link);
  await expect(page).toHaveURL('/patient');
});

test('tài khoản bị khóa trước khi xác nhận', async ({ page }) => {
  const account = newAccount();
  await register(page, account);
  const { users } = await findAccount(account.email);
  await setActive(users[0].id, false);

  await page.goto(await confirmationLink(account.email));
  await expect(page).toHaveURL('/login?error=locked');
  await expect(alert(page)).toHaveText('Tài khoản đã bị khóa. Vui lòng liên hệ phòng khám.');
  expect(await hasSession(page)).toBe(false);
});

test('mở chính sách dữ liệu từ biểu mẫu', async ({ page }) => {
  await page.goto('/register');
  const opened = page.waitForEvent('popup');
  await page.getByRole('link', { name: 'chính sách xử lý dữ liệu' }).click();
  const policy = await opened;
  await expect(policy).toHaveURL('/privacy');
  await expect(policy.getByRole('heading', { level: 1 })).toHaveText('Chính sách xử lý dữ liệu');
  await expect(policy.getByText('Phiên bản 2026-12')).toBeVisible();
});
