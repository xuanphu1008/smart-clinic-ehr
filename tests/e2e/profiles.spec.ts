import { expect, test, type Page } from '@playwright/test';
import { type Account, createPatient, PATIENT_NAME, readDatabase, setActive } from './support/local-stack';

const NOT_FOUND = 'Không tìm thấy trang';
const LOCKED = 'Tài khoản đã bị khóa. Vui lòng liên hệ phòng khám.';
const FUTURE_DATE = 'Ngày sinh phải từ 01/01/1900 đến hôm nay.';
const BAD_INSURANCE = 'Số thẻ BHYT gồm 10 đến 15 chữ và số.';
const BAD_PHONE = 'Số điện thoại không hợp lệ.';

async function login(page: Page, { email, password }: Account) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Mật khẩu').fill(password);
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await expect(page).toHaveURL('/patient');
}

async function fillProfile(page: Page, values: { name: string; dateOfBirth: string; gender?: string; relationship?: string }) {
  await page.getByLabel('Họ và tên').fill(values.name);
  await page.getByLabel('Ngày sinh').fill(values.dateOfBirth);
  await page.getByLabel('Giới tính').selectOption(values.gender ?? 'FEMALE');
  if (values.relationship) await page.getByLabel('Quan hệ').selectOption(values.relationship);
}

async function addProfile(page: Page, values: Parameters<typeof fillProfile>[1]) {
  await page.getByRole('link', { name: 'Thêm hồ sơ' }).click();
  await expect(page).toHaveURL('/patient/profiles/new');
  await fillProfile(page, { relationship: 'child', ...values });
  await page.getByRole('button', { name: 'Lưu' }).click();
}

async function selfProfileId(id: string): Promise<string> {
  const rows = readDatabase(`select id from public.family_profiles where owner_user_id = '${id}' and relationship = 'self'`);
  return rows[0].id;
}

const notFoundHeading = (page: Page) => page.getByRole('heading', { level: 1, name: NOT_FOUND });

test('thêm, sửa, xóa hồ sơ', async ({ page }) => {
  await login(page, await createPatient());

  await addProfile(page, { name: 'Bé Thử', dateOfBirth: '2020-05-05' });
  await expect(page).toHaveURL(/\/patient\/profiles\/[0-9a-f-]{36}$/);
  const detailUrl = page.url();
  await expect(page.getByRole('heading', { level: 1, name: 'Bé Thử' })).toBeVisible();

  await page.getByRole('link', { name: 'Hồ sơ gia đình' }).click();
  await expect(page).toHaveURL('/patient');
  await expect(page.getByRole('link', { name: /Bé Thử/ })).toBeVisible();

  await page.getByRole('link', { name: /Bé Thử/ }).click();
  await page.getByRole('link', { name: 'Sửa thông tin hành chính' }).click();
  await expect(page.getByLabel('Họ và tên')).toHaveValue('Bé Thử');
  await page.getByLabel('Họ và tên').fill('Bé Thử Hai');
  await page.getByRole('button', { name: 'Lưu' }).click();
  await expect(page).toHaveURL(detailUrl);
  await expect(page.getByRole('heading', { level: 1, name: 'Bé Thử Hai' })).toBeVisible();

  await page.getByRole('button', { name: 'Xóa hồ sơ' }).click();
  const dialog = page.getByRole('alertdialog');
  await expect(dialog.getByText('Xóa hồ sơ Bé Thử Hai?')).toBeVisible();
  await dialog.getByRole('button', { name: 'Giữ lại' }).click();
  await expect(dialog).toHaveCount(0);
  await page.getByRole('button', { name: 'Xóa hồ sơ' }).click();
  await dialog.getByRole('button', { name: 'Xóa hồ sơ' }).click();
  await expect(page).toHaveURL('/patient');
  await expect(page.getByRole('link', { name: /Bé Thử/ })).toHaveCount(0);

  await page.goto(detailUrl);
  await expect(notFoundHeading(page)).toBeVisible();
});

test('sửa tên của mình', async ({ page }) => {
  await login(page, await createPatient());
  await page.getByRole('link', { name: new RegExp(PATIENT_NAME) }).click();
  await expect(page.getByRole('heading', { level: 1, name: PATIENT_NAME })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Xóa hồ sơ' })).toHaveCount(0);

  await page.getByRole('link', { name: 'Sửa thông tin hành chính' }).click();
  await expect(page.getByLabel('Quan hệ')).toHaveCount(0);
  await page.getByLabel('Họ và tên').fill('Nguyễn Tự Sửa');
  await page.getByRole('button', { name: 'Lưu' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Nguyễn Tự Sửa' })).toBeVisible();
  await expect(page.getByRole('banner').getByText('Nguyễn Tự Sửa')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Xóa hồ sơ' })).toHaveCount(0);
});

test('dữ liệu sai', async ({ page }) => {
  await login(page, await createPatient());
  await page.goto('/patient/profiles/new');
  await fillProfile(page, { name: 'Bé Sai', dateOfBirth: '2999-01-01', gender: 'MALE', relationship: 'parent' });
  await page.getByLabel('Số thẻ BHYT').fill('12');
  await page.getByLabel('Số điện thoại').fill('123');
  await page.getByRole('button', { name: 'Lưu' }).click();

  await expect(page.getByText(FUTURE_DATE)).toBeVisible();
  await expect(page.getByText(BAD_INSURANCE)).toBeVisible();
  await expect(page.getByText(BAD_PHONE)).toBeVisible();
  await expect(page.getByLabel('Ngày sinh')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByLabel('Họ và tên')).toHaveAttribute('aria-invalid', 'false');
  await expect(page.getByLabel('Họ và tên')).toHaveValue('Bé Sai');
  await expect(page.getByLabel('Ngày sinh')).toHaveValue('2999-01-01');
  await expect(page.getByLabel('Giới tính')).toHaveValue('MALE');
  await expect(page.getByLabel('Quan hệ')).toHaveValue('parent');
  await expect(page.getByLabel('Số thẻ BHYT')).toHaveValue('12');
  await expect(page.getByLabel('Số điện thoại')).toHaveValue('123');
});

test('ngày sinh biên', async ({ page }) => {
  await login(page, await createPatient());
  await page.goto('/patient/profiles/new');
  await fillProfile(page, { name: 'Cụ Biên', dateOfBirth: '1899-12-31', relationship: 'parent' });
  await page.getByRole('button', { name: 'Lưu' }).click();
  await expect(page.getByText(FUTURE_DATE)).toBeVisible();

  await page.getByLabel('Ngày sinh').fill('1900-01-01');
  await page.getByRole('button', { name: 'Lưu' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Cụ Biên' })).toBeVisible();
});

test.describe('hồ sơ của người khác', () => {
  test('mở đường dẫn xem và sửa', async ({ page }) => {
    const owner = await createPatient();
    const profileId = await selfProfileId(owner.id);
    await login(page, await createPatient());

    for (const path of [`/patient/profiles/${profileId}`, `/patient/profiles/${profileId}/edit`, '/patient/profiles/abc', '/patient/profiles/abc/edit']) {
      await page.goto(path);
      await expect(notFoundHeading(page), path).toBeVisible();
    }
  });

  for (const forged of ['owner', 'abc']) {
    test(`đổi mã hồ sơ trong biểu mẫu thành ${forged === 'owner' ? 'hồ sơ người khác' : 'mã sai'}`, async ({ page }) => {
      const owner = await createPatient();
      const ownerProfileId = await selfProfileId(owner.id);
      const intruder = await createPatient();
      await login(page, intruder);

      await page.getByRole('link', { name: new RegExp(PATIENT_NAME) }).click();
      await page.getByRole('link', { name: 'Sửa thông tin hành chính' }).click();
      await page.getByLabel('Họ và tên').fill('Bị Sửa Trộm');
      await page.locator('input[name="profileId"]').evaluate((input, value) => {
        (input as HTMLInputElement).value = value;
      }, forged === 'owner' ? ownerProfileId : 'abc');
      await page.getByRole('button', { name: 'Lưu' }).click();

      await expect(notFoundHeading(page)).toBeVisible();
      const rows = readDatabase(`select full_name from public.family_profiles where id = '${ownerProfileId}'`);
      expect(rows).toEqual([{ full_name: PATIENT_NAME }]);
    });
  }
});

test('bị khóa giữa phiên khi bấm liên kết', async ({ page }) => {
  const patient = await createPatient();
  await login(page, patient);
  await expect(page.getByRole('link', { name: new RegExp(PATIENT_NAME) })).toBeVisible();
  await setActive(patient.id, false);

  await page.getByRole('link', { name: new RegExp(PATIENT_NAME) }).click();
  await expect(page).toHaveURL('/login?error=locked');
  await expect(page.locator('form').getByRole('alert')).toHaveText(LOCKED);
  const names = (await page.context().cookies()).map(({ name }) => name).filter((name) => name.startsWith('sb-'));
  expect(names).toEqual([]);
});

test('điện thoại không có thanh cuộn ngang', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  const patient = await createPatient();
  await login(page, patient);
  const profileId = await selfProfileId(patient.id);
  for (const path of ['/patient', '/patient/profiles/new', `/patient/profiles/${profileId}`, `/patient/profiles/${profileId}/edit`]) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const { scrollWidth, clientWidth } = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
    }));
    expect(scrollWidth, path).toBeLessThanOrEqual(clientWidth);
  }
});
