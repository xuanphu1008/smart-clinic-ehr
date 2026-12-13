import { expect, test, type Page } from '@playwright/test';
import { configuredDelay, delayActions } from './support/actions';
import { type Account, adminRequest, createPatient, PATIENT_NAME, readDatabase, setActive, staff } from './support/local-stack';

const NOT_FOUND = 'Không tìm thấy trang';
const LOCKED = 'Tài khoản đã bị khóa. Vui lòng liên hệ phòng khám.';
const FUTURE_DATE = 'Ngày sinh phải từ 01/01/1900 đến hôm nay.';
const BAD_INSURANCE = 'Số thẻ BHYT gồm 10 đến 15 chữ và số.';
const BAD_PHONE = 'Số điện thoại không hợp lệ.';

const markDocument = (page: Page) => page.evaluate(() => Object.assign(window, { documentMarker: 1 }));
const documentMarker = (page: Page) => page.evaluate(() => (window as unknown as { documentMarker?: number }).documentMarker);

test.beforeEach(({ page }) => delayActions(page, configuredDelay()));

const field = (page: Page, label: string) => page.getByLabel(label).filter({ visible: true });

async function signIn(page: Page, { email, password }: Account) {
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Mật khẩu').fill(password);
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
}

async function login(page: Page, account: Account, home = '/patient') {
  await page.goto('/login');
  await signIn(page, account);
  await expect(page).toHaveURL(home);
}

const duplicateIds = (page: Page) =>
  page.evaluate(() => {
    const seen = new Set<string>();
    const duplicates: string[] = [];
    for (const { id } of document.querySelectorAll('[id]')) {
      if (id && seen.has(id)) duplicates.push(id);
      seen.add(id);
    }
    return duplicates;
  });

async function fillProfile(page: Page, values: { name: string; dateOfBirth: string; gender?: string; relationship?: string }) {
  await field(page, 'Họ và tên').fill(values.name);
  await field(page, 'Ngày sinh').fill(values.dateOfBirth);
  await field(page, 'Giới tính').selectOption(values.gender ?? 'FEMALE');
  if (values.relationship) await field(page, 'Quan hệ').selectOption(values.relationship);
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
  await expect(field(page, 'Họ và tên')).toHaveValue('Bé Thử');
  await field(page, 'Họ và tên').fill('Bé Thử Hai');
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
  await expect(field(page, 'Quan hệ')).toHaveCount(0);
  await field(page, 'Họ và tên').fill('Nguyễn Tự Sửa');
  await page.getByRole('button', { name: 'Lưu' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Nguyễn Tự Sửa' })).toBeVisible();
  await expect(page.getByRole('banner').getByText('Nguyễn Tự Sửa')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Xóa hồ sơ' })).toHaveCount(0);
});

test('dữ liệu sai', async ({ page }) => {
  await login(page, await createPatient());
  await page.goto('/patient/profiles/new');
  await fillProfile(page, { name: 'Bé Sai', dateOfBirth: '2999-01-01', gender: 'MALE', relationship: 'parent' });
  await field(page, 'Số thẻ BHYT').fill('12');
  await field(page, 'Số điện thoại').fill('123');
  await page.getByRole('button', { name: 'Lưu' }).click();

  await expect(page.getByText(FUTURE_DATE)).toBeVisible();
  await expect(page.getByText(BAD_INSURANCE)).toBeVisible();
  await expect(page.getByText(BAD_PHONE)).toBeVisible();
  await expect(field(page, 'Ngày sinh')).toHaveAttribute('aria-invalid', 'true');
  await expect(field(page, 'Họ và tên')).toHaveAttribute('aria-invalid', 'false');
  await expect(field(page, 'Họ và tên')).toHaveValue('Bé Sai');
  await expect(field(page, 'Ngày sinh')).toHaveValue('2999-01-01');
  await expect(field(page, 'Giới tính')).toHaveValue('MALE');
  await expect(field(page, 'Quan hệ')).toHaveValue('parent');
  await expect(field(page, 'Số thẻ BHYT')).toHaveValue('12');
  await expect(field(page, 'Số điện thoại')).toHaveValue('123');
});

test('ngày sinh biên', async ({ page }) => {
  await login(page, await createPatient());
  await page.goto('/patient/profiles/new');
  await fillProfile(page, { name: 'Cụ Biên', dateOfBirth: '1899-12-31', relationship: 'parent' });
  await page.getByRole('button', { name: 'Lưu' }).click();
  await expect(page.getByText(FUTURE_DATE)).toBeVisible();

  await field(page, 'Ngày sinh').fill('1900-01-01');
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
      await field(page, 'Họ và tên').fill('Bị Sửa Trộm');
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
  const profileLink = page.getByRole('link', { name: new RegExp(PATIENT_NAME) });
  await page.getByRole('link', { name: 'Thêm hồ sơ' }).click();
  await field(page, 'Họ và tên').fill('Nháp Của Người Một');
  await page.getByRole('link', { name: 'Hủy' }).click();
  await profileLink.click();
  await expect(page.getByRole('heading', { level: 1, name: PATIENT_NAME })).toBeVisible();
  await page.getByRole('link', { name: 'Hồ sơ gia đình' }).click();
  await expect(profileLink).toBeVisible();
  await page.waitForLoadState('networkidle');
  await setActive(patient.id, false);
  await markDocument(page);

  await profileLink.click();
  await expect(page).toHaveURL('/login?error=locked');
  expect(await documentMarker(page)).toBeUndefined();
  await expect(page.locator('form').getByRole('alert')).toHaveText(LOCKED);
  const names = (await page.context().cookies()).map(({ name }) => name).filter((name) => name.startsWith('sb-'));
  expect(names).toEqual([]);

  await page.goBack();
  await expect(page).toHaveURL(/\/login/);
  await expect(page.getByText(PATIENT_NAME)).toHaveCount(0);
  await expect(page.getByText('Nháp Của Người Một')).toHaveCount(0);
  await expect(page.locator('input[value="Nháp Của Người Một"]')).toHaveCount(0);

  await signIn(page, await createPatient());
  await expect(page).toHaveURL('/patient');
  await page.getByRole('link', { name: 'Thêm hồ sơ' }).click();
  await expect(field(page, 'Họ và tên')).toHaveValue('');
});

test('bị khóa giữa phiên khi gửi biểu mẫu', async ({ page }) => {
  const patient = await createPatient();
  await login(page, patient);
  await page.getByRole('link', { name: 'Thêm hồ sơ' }).click();
  await fillProfile(page, { name: 'Bé Khóa', dateOfBirth: '2020-05-05', relationship: 'child' });
  await page.waitForLoadState('networkidle');
  await setActive(patient.id, false);
  await markDocument(page);
  await page.getByRole('button', { name: 'Lưu' }).click();
  await expect(page).toHaveURL('/login?error=locked');
  expect(await documentMarker(page)).toBeUndefined();
  await expect(page.getByText('Bé Khóa')).toHaveCount(0);
  const names = (await page.context().cookies()).map(({ name }) => name).filter((name) => name.startsWith('sb-'));
  expect(names).toEqual([]);
});

test('phiên hết hạn khi bấm liên kết', async ({ page }) => {
  await login(page, await createPatient());
  await page.getByRole('link', { name: 'Thêm hồ sơ' }).click();
  await page.getByRole('link', { name: 'Hủy' }).click();
  await page.waitForLoadState('networkidle');
  await page.context().clearCookies();
  await markDocument(page);
  await page.getByRole('link', { name: new RegExp(PATIENT_NAME) }).click();
  await expect(page).toHaveURL('/login');
  expect(await documentMarker(page)).toBeUndefined();
  await page.goBack();
  await expect(page).toHaveURL(/\/login/);
  await expect(page.getByText(PATIENT_NAME)).toHaveCount(0);
});

test.describe('địa chỉ kết thúc phiên', () => {
  const html = { accept: 'text/html' };

  for (const [query, location] of [['', '/login'], ['?error=locked', '/login?error=locked'], ['?error=khac', '/login']]) {
    test(`chuyển tiếp tương đối ${query || 'không lỗi'}`, async ({ request }) => {
      for (const extra of [{}, { host: 'example.invalid:9' }] as Record<string, string>[]) {
        const response = await request.get(`/auth/end${query}`, { maxRedirects: 0, headers: { ...html, ...extra } });
        expect(response.status()).toBe(307);
        expect(response.headers().location).toBe(location);
      }
    });
  }

  test('yêu cầu nạp ngầm nhận phản hồi rỗng', async ({ request }) => {
    const response = await request.get('/auth/end?error=locked', { maxRedirects: 0, headers: { accept: '*/*' } });
    expect(response.status()).toBe(200);
    expect(await response.text()).toBe('');
  });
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

test.describe('biểu mẫu bắt đầu mới ở mỗi lần mở', () => {
  const dbName = (table: string, id: string) =>
    readDatabase(`select full_name from public.${table} where id = '${id}'`)[0].full_name;

  test('sửa hồ sơ con rồi mở lại', async ({ page }) => {
    await login(page, await createPatient());
    await addProfile(page, { name: 'Bé Một', dateOfBirth: '2020-05-05' });
    await expect(page).toHaveURL(/\/patient\/profiles\/[0-9a-f-]{36}$/);
    const profileId = page.url().split('/').pop()!;
    await page.getByRole('link', { name: 'Sửa thông tin hành chính' }).click();
    await field(page, 'Họ và tên').fill('Bé Hai');
    await page.getByRole('button', { name: 'Lưu' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Bé Hai' })).toBeVisible();

    await page.getByRole('link', { name: 'Sửa thông tin hành chính' }).click();
    await expect(field(page, 'Họ và tên')).toHaveValue('Bé Hai');
    await page.getByRole('button', { name: 'Lưu' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Bé Hai' })).toBeVisible();
    expect(dbName('family_profiles', profileId)).toBe('Bé Hai');

    await page.getByRole('link', { name: 'Sửa thông tin hành chính' }).click();
    await field(page, 'Họ và tên').fill('Bản Nháp Bỏ Đi');
    await page.getByRole('link', { name: 'Hủy' }).click();
    await page.getByRole('link', { name: 'Sửa thông tin hành chính' }).click();
    await expect(field(page, 'Họ và tên')).toHaveValue('Bé Hai');
    expect(await duplicateIds(page)).toEqual([]);
  });

  test('chỉ đổi số điện thoại của mình không hoàn lại tên cũ', async ({ page }) => {
    const patient = await createPatient();
    await login(page, patient);
    await page.getByRole('link', { name: new RegExp(PATIENT_NAME) }).click();
    await expect(page).toHaveURL(/\/patient\/profiles\/[0-9a-f-]{36}$/);
    const profileId = page.url().split('/').pop()!;
    await page.getByRole('link', { name: 'Sửa thông tin hành chính' }).click();
    await field(page, 'Họ và tên').fill('Tên Mới Một');
    await page.getByRole('button', { name: 'Lưu' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Tên Mới Một' })).toBeVisible();

    await page.getByRole('link', { name: 'Sửa thông tin hành chính' }).click();
    await field(page, 'Số điện thoại').fill('0912345678');
    await page.getByRole('button', { name: 'Lưu' }).click();
    await expect(page.getByText('0912345678')).toBeVisible();
    expect(dbName('family_profiles', profileId)).toBe('Tên Mới Một');
    expect(dbName('users', patient.id)).toBe('Tên Mới Một');
  });

  test('biểu mẫu thêm hồ sơ không giữ bản nháp cũ', async ({ page }) => {
    await login(page, await createPatient());
    await page.getByRole('link', { name: 'Thêm hồ sơ' }).click();
    await field(page, 'Họ và tên').fill('Bản Nháp');
    await page.getByRole('link', { name: 'Hủy' }).click();
    await page.getByRole('link', { name: 'Thêm hồ sơ' }).click();
    await expect(field(page, 'Họ và tên')).toHaveValue('');
    expect(await duplicateIds(page)).toEqual([]);
  });

  test('lỗi cũ không còn khi mở lại', async ({ page }) => {
    await login(page, await createPatient());
    await page.getByRole('link', { name: 'Thêm hồ sơ' }).click();
    await page.getByRole('button', { name: 'Lưu' }).click();
    await expect(page.getByText('Vui lòng nhập họ và tên.')).toBeVisible();
    await page.getByRole('link', { name: 'Hủy' }).click();
    await page.getByRole('link', { name: 'Thêm hồ sơ' }).click();
    await expect(page.getByText('Vui lòng nhập họ và tên.')).toHaveCount(0);
  });
});

test('hồ sơ được liên kết xếp sau hồ sơ của mình, theo tên', async ({ page }) => {
  const owner = await createPatient();
  const viewer = await createPatient();
  const selfId = await selfProfileId(owner.id);
  await adminRequest('PATCH', `/rest/v1/family_profiles?id=eq.${selfId}`, { full_name: 'Zed Chủ Hồ Sơ' });
  await adminRequest('POST', '/rest/v1/family_profiles', {
    owner_user_id: owner.id,
    full_name: 'Ân Con',
    date_of_birth: '2020-01-01',
    gender: 'MALE',
    relationship: 'child',
  }).then(async ([child]) => {
    for (const profile_id of [selfId, child.id]) {
      await adminRequest('POST', '/rest/v1/profile_members', { profile_id, user_id: viewer.id, status: 'ACTIVE' });
    }
  });
  await login(page, viewer);
  const shared = page.getByRole('heading', { name: 'Được chia sẻ với bạn' }).locator('xpath=following-sibling::ul//a');
  await expect(shared).toHaveCount(2);
  const texts = await shared.allTextContents();
  expect(texts.map((text) => text.split('chỉ xem')[0])).toEqual(['Ân Con', 'Zed Chủ Hồ Sơ']);
});

test.describe('người được liên kết', () => {
  test('chỉ xem, không sửa được', async ({ page }) => {
    const owner = await createPatient();
    const viewer = await createPatient();
    const selfId = await selfProfileId(owner.id);
    await adminRequest('POST', '/rest/v1/profile_members', { profile_id: selfId, user_id: viewer.id, status: 'ACTIVE' });
    await login(page, viewer);

    await page.goto(`/patient/profiles/${selfId}`);
    await expect(page.getByRole('heading', { level: 1, name: PATIENT_NAME })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Sửa thông tin hành chính' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Xóa hồ sơ' })).toHaveCount(0);

    await page.goto(`/patient/profiles/${selfId}/edit`);
    await expect(notFoundHeading(page)).toBeVisible();
  });
});

test('nhân viên mở trang hồ sơ bệnh nhân thì về cổng của mình', async ({ page }) => {
  const owner = await createPatient();
  const selfId = await selfProfileId(owner.id);
  await login(page, await staff('receptionist'), '/reception');
  for (const path of ['/patient/profiles/new', `/patient/profiles/${selfId}`, `/patient/profiles/${selfId}/edit`]) {
    await page.goto(path);
    await expect(page, path).toHaveURL('/reception');
  }
});

test('tên rất dài không làm tràn màn hình điện thoại', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  const longName = 'N'.repeat(60);
  await login(page, await createPatient());
  await addProfile(page, { name: longName, dateOfBirth: '2020-05-05' });
  await page.getByRole('link', { name: 'Sửa thông tin hành chính' }).click();
  await page.getByRole('link', { name: 'Hủy' }).click();

  await page.getByRole('button', { name: 'Xóa hồ sơ' }).click();
  const dialog = page.getByRole('alertdialog');
  await expect(dialog.getByRole('button', { name: 'Giữ lại' })).toBeInViewport({ ratio: 1 });
  await expect(dialog.getByRole('button', { name: 'Xóa hồ sơ' })).toBeInViewport({ ratio: 1 });
  const overflow = await dialog.evaluate((element) => element.scrollWidth - element.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  await dialog.getByRole('button', { name: 'Giữ lại' }).click();

  await page.getByRole('link', { name: 'Sửa thông tin hành chính' }).click();
  await field(page, 'Họ và tên').fill(longName);
  await page.getByRole('button', { name: 'Lưu' }).click();
  await page.getByRole('link', { name: 'Hồ sơ gia đình' }).click();
  await page.getByRole('link', { name: new RegExp(longName) }).click();
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
});
