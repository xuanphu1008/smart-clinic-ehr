import { expect, test, type Page, type Response } from '@playwright/test';
import {
  type Account,
  createDoctorAccount,
  createPatient,
  emailHtml,
  emailsTo,
  findAccount,
  linkInEmail,
  randomEmail,
  randomPassword,
  refreshStatus,
  refreshTokenOf,
  setActive,
  signUpDirect,
} from './support/local-stack';

const FULL_NAME = 'Trần Đăng Ký';
const CHECK_INBOX = 'Kiểm tra hộp thư để xác nhận email.';
const CONSENT_REQUIRED = 'Bạn cần đồng ý với chính sách xử lý dữ liệu.';
const CONFIRM_FAILED = 'Liên kết xác nhận không hợp lệ hoặc đã hết hạn.';
const INVALID_LINK = 'Liên kết không hợp lệ hoặc đã hết hạn.';
const WRONG_LOGIN = 'Email hoặc mật khẩu không đúng.';
const RESET_SENT = 'Nếu email này có tài khoản, thư đặt lại mật khẩu đang được gửi.';
const REGISTRATION_NOTE =
  'Sau khi đăng nhập, hãy kiểm tra họ tên và ngày sinh trong hồ sơ. Nếu đã đăng ký nhiều lần, hệ thống giữ thông tin của lần đầu.';
const CONFIRM_SUBJECT = 'Xác nhận email Smart Clinic';
const RECOVERY_SUBJECT = 'Đặt lại mật khẩu Smart Clinic';

const newAccount = (): Account => ({ email: randomEmail(), password: randomPassword() });

async function fillForm(page: Page, { email }: Account) {
  await page.goto('/register');
  await page.getByLabel('Họ và tên').fill(FULL_NAME);
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Ngày sinh').fill('1990-02-28');
  await page.getByLabel('Giới tính').selectOption('FEMALE');
  await page.getByLabel('Số điện thoại').fill('0901234567');
  await page.getByRole('checkbox').check();
}

const submit = (page: Page) => page.getByRole('button', { name: 'Đăng ký' }).click();

async function register(page: Page, account: Account) {
  await fillForm(page, account);
  await expect(page.getByRole('status')).toHaveText('');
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

const confirmationLink = (email: string) => linkInEmail(email, CONFIRM_SUBJECT);

async function setPassword(page: Page, link: string, password: string, buttonName: string, consent = true) {
  await page.goto(link);
  await page.getByLabel('Mật khẩu').fill(password);
  if (consent && (await page.getByRole('checkbox').count()) > 0) {
    await page.getByRole('checkbox').check();
  }
  await page.getByRole('button', { name: buttonName }).click();
}

const confirmEmail = (page: Page, link: string, password: string) =>
  setPassword(page, link, password, 'Xác nhận và đăng nhập');

async function requestReset(page: Page, email: string) {
  await page.goto('/forgot-password');
  await page.getByLabel('Email').fill(email);
  const reply = page.waitForResponse((candidate) => candidate.request().method() === 'POST');
  await page.getByRole('button', { name: 'Gửi thư đặt lại mật khẩu' }).click();
  const response = await reply;
  await expect(page.getByRole('status')).not.toHaveText('');
  return {
    status: response.status(),
    setCookie: await response.headerValue('set-cookie'),
    text: await page.locator('main').innerText(),
    cookies: (await page.context().cookies()).map(({ name }) => name),
  };
}

async function hasSession(page: Page) {
  return (await page.context().cookies()).some(({ name }) => /^sb-.+-auth-token(\.\d+)?$/.test(name));
}

test('đăng ký trọn vẹn', async ({ page }) => {
  const account = newAccount();
  await page.goto('/register');
  await expect(page.getByLabel('Mật khẩu')).toHaveCount(0);
  await register(page, account);
  await expect(page).toHaveURL('/register');
  expect(await hasSession(page)).toBe(false);

  const { subject, html } = await confirmationEmail(account.email);
  expect(subject).toBe(CONFIRM_SUBJECT);
  expect(/<img|src=|url\(/i.test(html)).toBe(false);

  const link = await confirmationLink(account.email);
  for (let visit = 0; visit < 2; visit++) {
    await page.goto(link);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Xác nhận email');
    await expect(page.getByText('Nếu bạn không đăng ký tài khoản này, hãy đóng trang.')).toBeVisible();
    await expect(page.getByText(REGISTRATION_NOTE)).toBeVisible();
    expect(await hasSession(page)).toBe(false);
  }

  await confirmEmail(page, link, account.password);
  await expect(page).toHaveURL('/patient');
  await expect(page.getByRole('banner').getByText(FULL_NAME, { exact: true })).toBeVisible();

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
  expect(consents).toEqual([
    { purpose: 'HEALTH_DATA_PROCESSING', policy_version: '2026-12.6' },
    { purpose: 'HEALTH_DATA_PROCESSING', policy_version: '2026-12.6' },
  ]);

  await page.getByRole('button', { name: 'Đăng xuất' }).click();
  await expect(page).toHaveURL('/login');
  await login(page, account);
  await expect(page).toHaveURL('/patient');
});

test('người đăng ký trước mất quyền', async ({ page }) => {
  const owner = newAccount();
  const stranger = { email: owner.email, password: randomPassword() };
  await signUpDirect(stranger);

  await confirmEmail(page, await confirmationLink(owner.email), owner.password);
  await expect(page).toHaveURL('/patient');
  await page.getByRole('button', { name: 'Đăng xuất' }).click();
  await expect(page).toHaveURL('/login');

  await login(page, stranger);
  await expect(alert(page)).toHaveText(WRONG_LOGIN);
  expect(await hasSession(page)).toBe(false);
  await login(page, owner);
  await expect(page).toHaveURL('/patient');
});

test('chưa xác nhận thì chưa đăng nhập được', async ({ page }) => {
  const account = newAccount();
  await signUpDirect(account);

  await login(page, { ...account, password: 'sai-mat-khau' });
  await expect(alert(page)).toHaveText(WRONG_LOGIN);
  await login(page, account);
  await expect(alert(page)).toHaveText('Email chưa được xác nhận. Vui lòng kiểm tra hộp thư.');
  expect(await hasSession(page)).toBe(false);
});

test('mật khẩu sai quy tắc không dùng mất mã', async ({ page }) => {
  const account = newAccount();
  await register(page, account);
  const link = await confirmationLink(account.email);

  const tooShort = '1234567';
  const tooLong = `${'ế'.repeat(24)}a`;
  expect(Buffer.byteLength(tooLong)).toBe(73);
  const longest = 'ế'.repeat(24);
  expect(Buffer.byteLength(longest)).toBe(72);

  await page.goto(link);
  await page.getByLabel('Mật khẩu').fill(tooShort);
  await page.getByRole('button', { name: 'Xác nhận và đăng nhập' }).click();
  await expect(page.getByLabel('Mật khẩu')).toHaveAccessibleDescription('Mật khẩu cần ít nhất 8 ký tự.');
  await expect(page.getByRole('checkbox')).toHaveAccessibleDescription(CONSENT_REQUIRED);

  await page.getByLabel('Mật khẩu').fill(tooLong);
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Xác nhận và đăng nhập' }).click();
  await expect(page.getByLabel('Mật khẩu')).toHaveAccessibleDescription(
    'Mật khẩu quá dài. Vui lòng dùng mật khẩu ngắn hơn.',
  );
  await expect(page.getByLabel('Mật khẩu')).toHaveValue('');
  expect(await hasSession(page)).toBe(false);
  expect((await findAccount(account.email)).consents).toHaveLength(1);

  await page.getByLabel('Mật khẩu').fill(longest);
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Xác nhận và đăng nhập' }).click();
  await expect(page).toHaveURL('/patient');
  await page.getByRole('button', { name: 'Đăng xuất' }).click();
  await login(page, { email: account.email, password: longest });
  await expect(page).toHaveURL('/patient');
});

test('quên mật khẩu trọn vẹn', async ({ page }) => {
  const account = await createPatient();
  const oldRefreshToken = await refreshTokenOf(account);
  const fresh = randomPassword();

  expect((await requestReset(page, account.email)).text).toContain(RESET_SENT);
  const link = await linkInEmail(account.email, RECOVERY_SUBJECT);
  await page.goto(link);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Đặt lại mật khẩu');
  await expect(page.getByRole('checkbox')).toHaveCount(0);
  await expect(page.getByText(REGISTRATION_NOTE)).toHaveCount(0);
  await page.getByLabel('Mật khẩu mới').fill(fresh);
  await page.getByRole('button', { name: 'Đặt mật khẩu' }).click();
  await expect(page).toHaveURL('/patient');
  expect((await findAccount(account.email)).consents).toHaveLength(1);

  await page.getByRole('button', { name: 'Đăng xuất' }).click();
  await login(page, account);
  await expect(alert(page)).toHaveText(WRONG_LOGIN);
  await login(page, { email: account.email, password: fresh });
  await expect(page).toHaveURL('/patient');
  expect(await refreshStatus(oldRefreshToken)).toBeGreaterThanOrEqual(400);
});

test('quên mật khẩu không lộ email', async ({ browser }) => {
  const existing = await createPatient();
  const emails = [existing.email, existing.email, randomEmail()];
  const pages = await Promise.all(
    emails.map(async (email) => {
      const page = await (await browser.newContext()).newPage();
      await page.goto('/forgot-password');
      await page.getByLabel('Email').fill(email);
      return page;
    }),
  );

  const seen = [];
  for (const page of pages) {
    const reply = page.waitForResponse((candidate) => candidate.request().method() === 'POST');
    await page.getByRole('button', { name: 'Gửi thư đặt lại mật khẩu' }).click();
    const response = await reply;
    await expect(page.getByRole('status')).not.toHaveText('');
    seen.push({
      status: response.status(),
      setCookie: await response.headerValue('set-cookie'),
      text: await page.locator('main').innerText(),
      cookies: (await page.context().cookies()).map(({ name }) => name),
    });
  }
  expect(seen[0]!.text).toContain(RESET_SENT);
  expect(seen[1]).toEqual(seen[0]);
  expect(seen[2]).toEqual(seen[0]);
  expect(await emailsTo(existing.email)).toHaveLength(1);
  await Promise.all(pages.map((page) => page.context().close()));
});

test('đặt lại bằng đúng mật khẩu cũ vẫn đăng xuất phiên khác', async ({ page }) => {
  const account = await createPatient();
  const otherSession = await refreshTokenOf(account);

  await requestReset(page, account.email);
  await setPassword(page, await linkInEmail(account.email, RECOVERY_SUBJECT), account.password, 'Đặt mật khẩu');
  await expect(page).toHaveURL('/patient');
  expect(await hasSession(page)).toBe(true);
  expect(await refreshStatus(otherSession)).toBeGreaterThanOrEqual(400);

  await page.reload();
  await expect(page).toHaveURL('/patient');
});

test('nhân viên đặt lại mật khẩu', async ({ page }) => {
  const { email } = await createDoctorAccount('Bác Sĩ Quên Mật Khẩu');
  const fresh = randomPassword();
  const before = (await findAccount(email)).consents.length;

  await requestReset(page, email);
  await setPassword(page, await linkInEmail(email, RECOVERY_SUBJECT), fresh, 'Đặt mật khẩu');
  await expect(page).toHaveURL('/doctor');
  expect((await findAccount(email)).consents).toHaveLength(before);
  expect(before).toBe(0);
});

test('type lạ thì không có ô mật khẩu và không dùng mất mã', async ({ page }) => {
  const account = newAccount();
  await register(page, account);
  const link = await confirmationLink(account.email);

  for (const forged of [
    link.replace('type=email', 'type=signup'),
    link.replace('type=email', 'type=magiclink'),
    link.replace('type=email', 'type='),
    link.replace('&type=email', ''),
    '/auth/confirm?type=email',
    '/auth/confirm',
  ]) {
    await page.goto(forged);
    await expect(page.getByText(INVALID_LINK)).toBeVisible();
    await expect(page.getByLabel('Mật khẩu')).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Đăng nhập' })).toHaveAttribute('href', '/login');
    await expect(page.getByRole('link', { name: 'Quên mật khẩu' })).toHaveAttribute('href', '/forgot-password');
  }
  expect(await hasSession(page)).toBe(false);

  await page.goto(link);
  await page.getByLabel('Mật khẩu').fill(account.password);
  await page.getByRole('checkbox').check();
  await page.locator('input[name="type"]').evaluate((input: HTMLInputElement) => (input.value = 'signup'));
  await page.getByRole('button', { name: 'Xác nhận và đăng nhập' }).click();
  await expect(page).toHaveURL('/login?error=confirm');
  expect(await hasSession(page)).toBe(false);

  await confirmEmail(page, link, account.password);
  await expect(page).toHaveURL('/patient');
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
  const account = newAccount();
  const tomorrow = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' }).format(Date.now() + 86_400_000);
  await fillForm(page, account);
  await page.getByLabel('Ngày sinh').fill(tomorrow);
  await page.getByLabel('Số điện thoại').fill('12345');

  for (let attempt = 0; attempt < 2; attempt++) {
    await submit(page);
    await expect(page.getByLabel('Ngày sinh')).toHaveAccessibleDescription('Ngày sinh phải từ 01/01/1900 đến hôm nay.');
    await expect(page.getByLabel('Số điện thoại')).toHaveAccessibleDescription('Số điện thoại không hợp lệ.');
    await expect(page.locator('[aria-invalid="true"]')).toHaveCount(2);

    await expect(page.getByLabel('Họ và tên')).toHaveValue(FULL_NAME);
    await expect(page.getByLabel('Email')).toHaveValue(account.email);
    await expect(page.getByLabel('Ngày sinh')).toHaveValue(tomorrow);
    await expect(page.getByLabel('Giới tính')).toHaveValue('FEMALE');
    await expect(page.getByLabel('Số điện thoại')).toHaveValue('12345');
    await expect(page.getByRole('checkbox')).toBeChecked();
  }
  await expect(page).toHaveURL('/register');
  expect((await findAccount(account.email)).users).toEqual([]);
});

test('email đã có tài khoản thì hiện như đăng ký mới', async ({ page }) => {
  await register(page, newAccount());
  const newAccountPage = await page.locator('main').innerText();

  const existing = await createPatient();
  await register(page, { email: existing.email, password: '' });
  expect(await page.locator('main').innerText()).toBe(newAccountPage);
  expect(await page.context().cookies()).toEqual([]);

  const { users, profiles, consents } = await findAccount(existing.email);
  expect(users).toHaveLength(1);
  expect(users[0].id).toBe(existing.id);
  expect(profiles).toHaveLength(1);
  expect(consents).toHaveLength(1);

  await login(page, existing);
  await expect(page).toHaveURL('/patient');
});

test('họ tên quá 200 ký tự thì báo lỗi ở ô họ tên, đúng 200 ký tự thì đăng ký được', async ({ page }) => {
  const account = newAccount();
  await fillForm(page, account);
  await page.getByLabel('Họ và tên').fill('ế'.repeat(201));
  await submit(page);
  await expect(page.getByLabel('Họ và tên')).toHaveAccessibleDescription('Họ và tên quá dài.');
  await expect(page.locator('[aria-invalid="true"]')).toHaveCount(1);
  expect((await findAccount(account.email)).users).toEqual([]);

  await page.getByLabel('Họ và tên').fill(`  ${'ế'.repeat(200)}  `);
  await submit(page);
  await expect(page.getByRole('status')).toHaveText(CHECK_INBOX);
  expect((await findAccount(account.email)).profiles[0].full_name).toBe('ế'.repeat(200));
});

test('đăng ký lại ngay email chưa xác nhận thì trả lời giống hệt lần đầu', async ({ browser }) => {
  const { email } = newAccount();
  const pages = await Promise.all(
    [1, 2].map(async () => {
      const page = await (await browser.newContext()).newPage();
      await fillForm(page, { email, password: '' });
      return page;
    }),
  );

  const replies: Response[] = [];
  for (const page of pages) {
    const response = page.waitForResponse((candidate) => candidate.request().method() === 'POST');
    await submit(page);
    replies.push(await response);
    const replyText = page.locator('form').getByRole('alert').or(page.getByRole('status')).filter({ hasText: /\S/ });
    await expect(replyText).toHaveCount(1);
  }
  expect(await emailsTo(email), 'lần hai phải bị giới hạn tần suất nên chỉ có một thư').toHaveLength(1);

  const seen = await Promise.all(
    pages.map(async (page, index) => ({
      status: replies[index]!.status(),
      setCookie: await replies[index]!.headerValue('set-cookie'),
      body: await replies[index]!.text(),
      text: await page.locator('main').innerText(),
      cookies: (await page.context().cookies()).map(({ name }) => name),
    })),
  );
  expect(seen[0]!.text).toContain(CHECK_INBOX);
  expect(seen[1]).toEqual(seen[0]);
  await Promise.all(pages.map((page) => page.context().close()));
});

test('mã rác gửi từ trang thì về đăng nhập, trang không lưu đệm', async ({ page }) => {
  const response = await page.goto('/auth/confirm?token_hash=rac-khong-co-that&type=recovery');
  expect(response!.headers()['cache-control']).toContain('no-store');
  await page.getByLabel('Mật khẩu').fill(randomPassword());
  await page.getByRole('button', { name: 'Đặt mật khẩu' }).click();
  await expect(page).toHaveURL('/login?error=confirm');
  expect(await hasSession(page)).toBe(false);
});

test('mở liên kết đã dùng', async ({ page }) => {
  const account = newAccount();
  await register(page, account);
  const link = await confirmationLink(account.email);

  await confirmEmail(page, `${link}&next=//example.com`, account.password);
  await expect(page).toHaveURL('/patient');
  await page.getByRole('button', { name: 'Đăng xuất' }).click();
  await expect(page).toHaveURL('/login');

  await confirmEmail(page, link, randomPassword());
  await expect(page).toHaveURL('/login?error=confirm');
  await expect(alert(page)).toHaveText(CONFIRM_FAILED);
  expect(await hasSession(page)).toBe(false);

  await login(page, account);
  await expect(page).toHaveURL('/patient');
  await expect(page.getByRole('banner').getByText(FULL_NAME, { exact: true })).toBeVisible();
});

test('tài khoản bị khóa trước khi xác nhận', async ({ page }) => {
  const account = newAccount();
  await register(page, account);
  const { users } = await findAccount(account.email);
  await setActive(users[0].id, false);

  await confirmEmail(page, await confirmationLink(account.email), account.password);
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
  await expect(policy.getByText('Phiên bản 2026-12.6')).toBeVisible();
});

async function submitWithKeyboard(page: Page, buttonName: string) {
  const button = page.getByRole('button', { name: buttonName });
  await button.focus();
  await page.keyboard.press('Enter');
}

test('lỗi khi gửi bằng bàn phím thì tiêu điểm về ô sai đầu tiên hoặc thông báo', async ({ page }) => {
  await page.goto('/register');
  await submitWithKeyboard(page, 'Đăng ký');
  await expect(page.getByLabel('Họ và tên')).toBeFocused();

  await page.goto('/auth/confirm?token_hash=abc&type=email');
  await page.getByLabel('Mật khẩu').fill('ngan');
  await submitWithKeyboard(page, 'Xác nhận và đăng nhập');
  await expect(page.getByLabel('Mật khẩu')).toBeFocused();

  await page.goto('/login');
  await page.getByLabel('Email').fill(randomEmail());
  await page.getByLabel('Mật khẩu').fill(randomPassword());
  await submitWithKeyboard(page, 'Đăng nhập');
  await expect(alert(page)).toHaveText(WRONG_LOGIN);
  await expect(alert(page)).toBeFocused();

  await page.goto('/forgot-password');
  await page.getByLabel('Email').fill('khong-phai-email');
  await submitWithKeyboard(page, 'Gửi thư đặt lại mật khẩu');
  await expect(page.getByRole('alert').filter({ hasText: /\S/ })).toBeFocused();
});

test('đăng ký rồi sang đăng nhập và quay lại thì biểu mẫu trống', async ({ page }) => {
  await register(page, newAccount());
  await page.getByRole('link', { name: 'Đăng nhập' }).click();
  await expect(page).toHaveURL('/login');
  await page.getByRole('link', { name: 'Đăng ký' }).click();
  await expect(page).toHaveURL('/register');
  await expect(page.getByRole('status')).toHaveText('');
  await expect(page.getByLabel('Họ và tên').filter({ visible: true })).toHaveValue('');
  await expect(page.getByLabel('Email').filter({ visible: true })).toHaveValue('');
  await expect(page.getByRole('button', { name: 'Đăng ký' })).toBeVisible();
});

test('đăng nhập sai rồi đi chỗ khác và quay lại thì không còn thông báo cũ', async ({ page }) => {
  await login(page, newAccount());
  await expect(alert(page)).toHaveText(WRONG_LOGIN);
  await page.getByRole('link', { name: 'Đăng ký' }).click();
  await expect(page).toHaveURL('/register');
  await page.getByRole('link', { name: 'Đăng nhập' }).click();
  await expect(page).toHaveURL('/login');
  await expect(alert(page)).toHaveText('');
  await expect(page.getByLabel('Email').filter({ visible: true })).toHaveValue('');
});

test('quên mật khẩu rồi đi chỗ khác và quay lại thì không còn thông báo đã gửi', async ({ page }) => {
  expect((await requestReset(page, newAccount().email)).text).toContain(RESET_SENT);
  await page.getByRole('link', { name: 'Đăng nhập' }).click();
  await expect(page).toHaveURL('/login');
  await page.getByRole('link', { name: 'Quên mật khẩu?' }).click();
  await expect(page).toHaveURL('/forgot-password');
  await expect(page.getByRole('status')).toHaveText('');
  await expect(page.getByLabel('Email').filter({ visible: true })).toHaveValue('');
});
