import { expect, test, type Page } from '@playwright/test';
import { configuredDelay, delayActions, submitExpectingErrors } from './support/actions';
import { adminRequest, createPatient, PATIENT_NAME, readDatabase, writeDatabase, type Account } from './support/local-stack';

test.beforeEach(({ page }) => delayActions(page, configuredDelay()));

const field = (page: Page, label: string) => page.getByLabel(label).filter({ visible: true });
const notFoundHeading = (page: Page) => page.getByRole('heading', { level: 1, name: 'Không tìm thấy trang' });
const MEASURE_HEIGHT = 'Chiều cao từ 30 đến 250 cm, tối đa một chữ số thập phân.';
const MEASURE_WEIGHT = 'Cân nặng từ 0,5 đến 300 kg, tối đa một chữ số thập phân.';
const EMPTY_ALLERGIES = 'Chưa khai báo. Không có nghĩa là không dị ứng.';

async function login(page: Page, { email, password }: Account) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Mật khẩu').fill(password);
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await expect(page).toHaveURL('/patient');
}

async function selfProfileId(id: string): Promise<string> {
  return readDatabase(`select id from public.family_profiles where owner_user_id = '${id}' and relationship = 'self'`)[0].id;
}

const readCount = (profileId: string): number =>
  readDatabase(`select count(*)::int as n from public.audit_logs where action = 'READ' and profile_id = '${profileId}'`)[0].n;

async function openOwn() {
  const patient = await createPatient();
  const profileId = await selfProfileId(patient.id);
  return { patient, profileId, url: `/patient/profiles/${profileId}` };
}

function insertDoctorRow(table: 'profile_allergies' | 'profile_conditions', profileId: string, userId: string) {
  const columns =
    table === 'profile_allergies'
      ? "(profile_id, allergen_text, source, recorded_by) values ('" + profileId + "', 'Penicillin do bác sĩ', 'DOCTOR', '" + userId + "')"
      : "(profile_id, condition_text, source, recorded_by) values ('" + profileId + "', 'Tăng huyết áp do bác sĩ', 'DOCTOR', '" + userId + "')";
  writeDatabase(`insert into public.${table} ${columns}`);
  return readDatabase(`select id from public.${table} where profile_id = '${profileId}' and source = 'DOCTOR'`)[0].id as string;
}

test('khai chỉ số', async ({ page }) => {
  const { patient, profileId, url } = await openOwn();
  await login(page, patient);
  await page.goto(url);
  await page.getByRole('link', { name: 'Sửa chỉ số' }).click();
  await field(page, 'Nhóm máu').selectOption('O_POS');
  await field(page, 'Chiều cao').fill('165');
  await field(page, 'Cân nặng').fill('55,5');
  await page.getByRole('button', { name: 'Lưu' }).click();

  await expect(page).toHaveURL(url);
  await expect(page.getByRole('region', { name: 'Chỉ số' }).getByText('O+', { exact: true })).toBeVisible();
  await expect(page.getByText('165 cm')).toBeVisible();
  await expect(page.getByText('55,5 kg')).toBeVisible();
  const [row] = readDatabase(`select blood_type, height_cm::float8 as h, weight_kg::float8 as w from public.profile_health_info where profile_id = '${profileId}'`);
  expect(row).toEqual({ blood_type: 'O_POS', h: 165, w: 55.5 });

  await page.getByRole('link', { name: 'Sửa chỉ số' }).click();
  await expect(field(page, 'Cân nặng')).toHaveValue('55,5');
  await field(page, 'Chiều cao').fill('');
  await field(page, 'Cân nặng').fill('56.2');
  await page.getByRole('button', { name: 'Lưu' }).click();
  await expect(page.getByText('56,2 kg')).toBeVisible();
  const [after] = readDatabase(`select blood_type, height_cm, weight_kg::float8 as w from public.profile_health_info where profile_id = '${profileId}'`);
  expect(after).toEqual({ blood_type: 'O_POS', height_cm: null, w: 56.2 });
});

test('chỉ số sai', async ({ page }) => {
  const { patient, profileId, url } = await openOwn();
  await login(page, patient);
  await page.goto(`${url}/health`);

  for (const [height, weight, heightError, weightError] of [
    ['1.65', '55', true, false],
    ['165', 'abc', false, true],
    ['165', '55,55', false, true],
    ['29,9', '300,1', true, true],
    ['', '0', false, true],
  ] as const) {
    await field(page, 'Chiều cao').fill(height);
    await field(page, 'Cân nặng').fill(weight);
    await submitExpectingErrors(page);
    await expect(page.getByText(MEASURE_HEIGHT)).toHaveCount(heightError ? 1 : 0);
    await expect(page.getByText(MEASURE_WEIGHT)).toHaveCount(weightError ? 1 : 0);
    await expect(field(page, 'Chiều cao')).toHaveAttribute('aria-invalid', String(heightError));
    await expect(field(page, 'Cân nặng')).toHaveAttribute('aria-invalid', String(weightError));
    await expect(field(page, 'Chiều cao')).toHaveValue(height);
    await expect(field(page, 'Cân nặng')).toHaveValue(weight);
  }
  expect(readDatabase(`select 1 from public.profile_health_info where profile_id = '${profileId}'`)).toEqual([]);
});

test('dị ứng', async ({ page }) => {
  const { patient, profileId, url } = await openOwn();
  await login(page, patient);
  await page.goto(url);
  await page.getByRole('link', { name: 'Thêm dị ứng' }).click();

  await page.getByRole('button', { name: 'Lưu' }).click();
  await expect(page.getByText('Chọn hoạt chất hoặc nhập mô tả.')).toBeVisible();
  await expect(field(page, 'Mô tả')).toHaveAttribute('aria-invalid', 'true');

  await field(page, 'Hoạt chất').selectOption({ label: 'amoxicillin' });
  await field(page, 'Mức độ').selectOption('MODERATE');
  await field(page, 'Phản ứng').fill('Nổi mẩn');
  await page.getByRole('button', { name: 'Lưu' }).click();
  await expect(page).toHaveURL(url);
  const list = page.getByRole('region', { name: 'Dị ứng' });
  await expect(list.getByText('amoxicillin')).toBeVisible();
  await expect(list.getByText('Vừa')).toBeVisible();
  await expect(list.getByText('Nổi mẩn')).toBeVisible();
  await expect(list.getByText('Chưa đối chiếu được')).toHaveCount(0);

  await page.getByRole('link', { name: 'Thêm dị ứng' }).click();
  await field(page, 'Mô tả').fill('Tôm');
  await page.getByRole('button', { name: 'Lưu' }).click();
  await expect(list.getByText('Tôm')).toBeVisible();
  await expect(list.getByText('Chưa đối chiếu được')).toHaveCount(1);

  await page.getByRole('link', { name: 'Sửa dị ứng Tôm' }).click();
  await expect(field(page, 'Mô tả')).toHaveValue('Tôm');
  await field(page, 'Mô tả').fill('Tôm hùm');
  await field(page, 'Mức độ').selectOption('SEVERE');
  await page.getByRole('button', { name: 'Lưu' }).click();
  await expect(list.getByText('Tôm hùm')).toBeVisible();
  await expect(list.getByText('Nặng')).toBeVisible();

  await page.getByRole('link', { name: 'Sửa dị ứng Tôm hùm' }).click();
  await page.getByRole('button', { name: 'Xóa dị ứng' }).click();
  const dialog = page.getByRole('alertdialog');
  await dialog.getByRole('button', { name: 'Giữ lại' }).click();
  await expect(dialog).toHaveCount(0);
  await page.getByRole('button', { name: 'Xóa dị ứng' }).click();
  await dialog.getByRole('button', { name: 'Xóa dị ứng' }).click();
  await expect(page).toHaveURL(url);
  await expect(list.getByText('Tôm hùm')).toHaveCount(0);
  await expect(list.getByText('amoxicillin')).toBeVisible();
  expect(readDatabase(`select count(*)::int as n from public.profile_allergies where profile_id = '${profileId}' and deleted_at is null`)).toEqual([{ n: 1 }]);
});

test('bệnh nền', async ({ page }) => {
  const { patient, profileId, url } = await openOwn();
  await login(page, patient);
  await page.goto(url);
  await page.getByRole('link', { name: 'Thêm bệnh nền' }).click();
  await field(page, 'Tên bệnh').fill('Hen phế quản');
  await field(page, 'Ngày khởi phát').fill('2020-01-01');
  await page.getByRole('button', { name: 'Lưu' }).click();
  await expect(page).toHaveURL(url);
  const list = page.getByRole('region', { name: 'Bệnh nền' });
  await expect(list.getByText('Hen phế quản')).toBeVisible();
  await expect(list.getByText('Khởi phát 01/01/2020')).toBeVisible();

  await page.getByRole('link', { name: 'Sửa bệnh nền Hen phế quản' }).click();
  await field(page, 'Tên bệnh').fill('Hen phế quản nhẹ');
  await field(page, 'Ngày khởi phát').fill('2999-01-01');
  await submitExpectingErrors(page);
  await expect(page.getByText('Ngày khởi phát phải từ 01/01/1900 đến hôm nay.')).toBeVisible();
  await expect(field(page, 'Ngày khởi phát')).toHaveAttribute('aria-invalid', 'true');
  await expect(field(page, 'Tên bệnh')).toHaveValue('Hen phế quản nhẹ');
  await field(page, 'Ngày khởi phát').fill('1899-12-31');
  await submitExpectingErrors(page);
  await expect(page.getByText('Ngày khởi phát phải từ 01/01/1900 đến hôm nay.')).toBeVisible();
  await expect(field(page, 'Ngày khởi phát')).toHaveValue('1899-12-31');
  await field(page, 'Ngày khởi phát').fill('');
  await page.getByRole('button', { name: 'Lưu' }).click();
  await expect(list.getByText('Hen phế quản nhẹ')).toBeVisible();
  await expect(list.getByText('Khởi phát 01/01/2020')).toHaveCount(0);

  await page.getByRole('link', { name: 'Sửa bệnh nền Hen phế quản nhẹ' }).click();
  await page.getByRole('button', { name: 'Xóa bệnh nền' }).click();
  const dialog = page.getByRole('alertdialog');
  await dialog.getByRole('button', { name: 'Giữ lại' }).click();
  await expect(dialog).toHaveCount(0);
  await page.getByRole('button', { name: 'Xóa bệnh nền' }).click();
  await dialog.getByRole('button', { name: 'Xóa bệnh nền' }).click();
  await expect(page).toHaveURL(url);
  await expect(list.getByText('Hen phế quản nhẹ')).toHaveCount(0);
  expect(readDatabase(`select count(*)::int as n from public.profile_conditions where profile_id = '${profileId}' and deleted_at is null`)).toEqual([{ n: 0 }]);
});

test('hộp thoại xóa không còn mở sau khi lùi rồi mở lại bản ghi', async ({ page }) => {
  const { patient, url } = await openOwn();
  await login(page, patient);
  await page.goto(url);
  await page.getByRole('link', { name: 'Thêm bệnh nền' }).click();
  await field(page, 'Tên bệnh').fill('Hen');
  await page.getByRole('button', { name: 'Lưu' }).click();
  await expect(page).toHaveURL(url);

  await page.getByRole('link', { name: 'Sửa bệnh nền Hen' }).click();
  await page.getByRole('button', { name: 'Xóa bệnh nền' }).click();
  await expect(page.getByRole('alertdialog')).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(url);
  await page.getByRole('link', { name: 'Sửa bệnh nền Hen' }).click();
  await expect(page.getByRole('button', { name: 'Xóa bệnh nền' })).toBeVisible();
  await expect(page.getByRole('alertdialog')).toHaveCount(0);

  const trigger = page.getByRole('button', { name: 'Xóa bệnh nền' });
  await trigger.click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Giữ lại' }).click();
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

test('sửa bệnh nền giữ mã ICD-10', async ({ page }) => {
  const { patient, profileId, url } = await openOwn();
  writeDatabase(`insert into public.icd10_codes (code, name_vi) values ('J45', 'Hen') on conflict do nothing`);
  await login(page, patient);
  await page.goto(url);
  await page.getByRole('link', { name: 'Thêm bệnh nền' }).click();
  await field(page, 'Tên bệnh').fill('Hen');
  await page.getByRole('button', { name: 'Lưu' }).click();
  await expect(page).toHaveURL(url);
  writeDatabase(`update public.profile_conditions set icd10_code = 'J45' where profile_id = '${profileId}'`);

  await page.getByRole('link', { name: 'Sửa bệnh nền Hen' }).click();
  await field(page, 'Ngày khởi phát').fill('2020-02-02');
  await page.getByRole('button', { name: 'Lưu' }).click();
  await expect(page.getByText('Khởi phát 02/02/2020')).toBeVisible();
  expect(readDatabase(`select condition_text, icd10_code from public.profile_conditions where profile_id = '${profileId}'`)).toEqual([
    { condition_text: 'Hen', icd10_code: 'J45' },
  ]);

  await page.getByRole('link', { name: 'Sửa bệnh nền Hen' }).click();
  await field(page, 'Tên bệnh').fill('Hen phế quản');
  await page.getByRole('button', { name: 'Lưu' }).click();
  await expect(page.getByText('Hen phế quản')).toBeVisible();
  expect(readDatabase(`select condition_text, icd10_code from public.profile_conditions where profile_id = '${profileId}'`)).toEqual([
    { condition_text: 'Hen phế quản', icd10_code: null },
  ]);
});

test('mục của bác sĩ', async ({ page }) => {
  const { patient, profileId, url } = await openOwn();
  const allergyId = insertDoctorRow('profile_allergies', profileId, patient.id);
  const conditionId = insertDoctorRow('profile_conditions', profileId, patient.id);
  await login(page, patient);
  await page.goto(url);

  await expect(page.getByText('Penicillin do bác sĩ')).toBeVisible();
  await expect(page.getByText('Tăng huyết áp do bác sĩ')).toBeVisible();
  await expect(page.getByText('Bác sĩ ghi')).toHaveCount(2);
  await expect(page.getByRole('link', { name: /^Sửa (dị ứng|bệnh nền)/ })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^Xóa/ })).toHaveCount(0);

  for (const path of [`${url}/allergies/${allergyId}`, `${url}/conditions/${conditionId}`]) {
    await page.goto(path);
    await expect(notFoundHeading(page), path).toBeVisible();
  }
});

test('mục vừa bị xóa ở tab khác', async ({ page }) => {
  const { patient, profileId, url } = await openOwn();
  await login(page, patient);
  await page.goto(url);
  await page.getByRole('link', { name: 'Thêm dị ứng' }).click();
  await field(page, 'Mô tả').fill('Phấn hoa');
  await page.getByRole('button', { name: 'Lưu' }).click();
  await page.getByRole('link', { name: 'Sửa dị ứng Phấn hoa' }).click();
  await field(page, 'Mô tả').fill('Phấn hoa cỏ');
  writeDatabase(`update public.profile_allergies set deleted_at = now() where profile_id = '${profileId}'`);
  await submitExpectingErrors(page);
  await expect(page.getByText('Mục này không còn. Vui lòng tải lại trang.')).toBeVisible();
  await expect(field(page, 'Mô tả')).toHaveValue('Phấn hoa cỏ');
});

test('chưa khai báo', async ({ page }) => {
  const { patient, url } = await openOwn();
  await login(page, patient);
  await page.goto(url);
  await expect(page.getByText(EMPTY_ALLERGIES)).toBeVisible();
  await expect(page.getByRole('region', { name: 'Bệnh nền' }).getByText('Chưa khai báo.', { exact: true })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Chỉ số' }).getByText('Chưa khai báo')).toHaveCount(2);
});

test('chỉ mở hồ sơ mới ghi nhật ký đọc', async ({ page }) => {
  const { patient, profileId, url } = await openOwn();
  await login(page, patient);
  await page.waitForLoadState('networkidle');
  const link = page.getByRole('link', { name: new RegExp(PATIENT_NAME) });
  await expect(link).toBeVisible();
  await page.waitForLoadState('networkidle');
  const before = readCount(profileId);
  await page.waitForTimeout(1500);
  expect(readCount(profileId)).toBe(before);

  await link.click();
  await expect(page).toHaveURL(url);
  await expect(page.getByRole('region', { name: 'Dị ứng' })).toBeVisible();
  await page.waitForLoadState('networkidle');
  expect(readCount(profileId)).toBe(before + 1);

  const afterOpen = readCount(profileId);
  for (const path of [`${url}/health`, `${url}/allergies/new`, `${url}/conditions/new`]) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.waitForLoadState('networkidle');
  }
  expect(readCount(profileId)).toBe(afterOpen + 1);
});

test('biểu mẫu không lẫn hồ sơ và không nhận mã sai', async ({ page }) => {
  const { patient, profileId, url } = await openOwn();
  const other = await adminRequest('POST', '/rest/v1/family_profiles', {
    owner_user_id: patient.id,
    full_name: 'Bé Khác',
    date_of_birth: '2020-01-01',
    gender: 'MALE',
    relationship: 'child',
  });
  const otherUrl = `/patient/profiles/${other[0].id}`;
  await login(page, patient);
  await page.goto(url);
  await page.getByRole('link', { name: 'Thêm dị ứng' }).click();
  await field(page, 'Mô tả').fill('Bụi');
  await page.getByRole('button', { name: 'Lưu' }).click();
  await expect(page).toHaveURL(url);
  const allergyId = readDatabase(`select id from public.profile_allergies where profile_id = '${profileId}'`)[0].id;

  for (const path of [
    `${otherUrl}/allergies/${allergyId}`,
    `${url}/allergies/abc`,
    `${url}/conditions/${allergyId}`,
    `/patient/profiles/abc/health`,
    `/patient/profiles/abc/allergies/new`,
    `${url}/allergies/00000000-0000-4000-8000-000000000000`,
  ]) {
    await page.goto(path);
    await expect(notFoundHeading(page), path).toBeVisible();
  }

  await page.goto(`${url}/allergies/${allergyId}`);
  await field(page, 'Mô tả').fill('Bụi nhà');
  await page.waitForLoadState('networkidle');
  await page.locator('input[name="profileId"]').evaluate((input, value) => ((input as HTMLInputElement).value = value), other[0].id);
  await page.getByRole('button', { name: 'Lưu' }).click();
  await expect(page.getByText('Mục này không còn. Vui lòng tải lại trang.')).toBeVisible();
  expect(readDatabase(`select allergen_text from public.profile_allergies where id = '${allergyId}'`)).toEqual([{ allergen_text: 'Bụi' }]);
});

test.describe('người được liên kết', () => {
  test('thấy dữ liệu nhưng không có nút và đường dẫn sửa', async ({ page }) => {
    const { patient: owner, profileId, url } = await openOwn();
    const viewer = await createPatient();
    writeDatabase(
      `insert into public.profile_allergies (profile_id, allergen_text, source, recorded_by) values ('${profileId}', 'Sữa bò', 'SELF_REPORTED', '${owner.id}')`,
    );
    const allergyId = readDatabase(`select id from public.profile_allergies where profile_id = '${profileId}'`)[0].id;
    await adminRequest('POST', '/rest/v1/profile_members', { profile_id: profileId, user_id: viewer.id, status: 'ACTIVE' });
    await login(page, viewer);
    await page.goto(url);

    await expect(page.getByText('Sữa bò')).toBeVisible();
    await expect(page.getByRole('link', { name: /^(Sửa|Thêm)/ })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /^Xóa/ })).toHaveCount(0);

    const before = readCount(profileId);
    for (const path of [`${url}/health`, `${url}/allergies/new`, `${url}/allergies/${allergyId}`, `${url}/conditions/new`]) {
      await page.goto(path);
      await expect(notFoundHeading(page), path).toBeVisible();
    }
    expect(readCount(profileId)).toBe(before);
  });
});


function allergyRows(profileId: string) {
  return readDatabase(
    `select a.allergen_text, i.name as ingredient from public.profile_allergies a left join public.active_ingredients i on i.id = a.ingredient_id where a.profile_id = '${profileId}' and a.deleted_at is null order by a.created_at`,
  );
}

test.describe('đổi hoạt chất của dị ứng', () => {
  async function addWithIngredient(page: Page, url: string, ingredient: string) {
    await page.goto(url);
    await page.getByRole('link', { name: 'Thêm dị ứng' }).click();
    await field(page, 'Hoạt chất').selectOption({ label: ingredient });
    await page.getByRole('button', { name: 'Lưu' }).click();
    await expect(page).toHaveURL(url);
  }

  test('từ hoạt chất này sang hoạt chất khác', async ({ page }) => {
    const { patient, profileId, url } = await openOwn();
    await login(page, patient);
    await addWithIngredient(page, url, 'amoxicillin');
    await page.getByRole('link', { name: 'Sửa dị ứng amoxicillin' }).click();
    await expect(field(page, 'Mô tả')).toHaveValue('');
    await field(page, 'Hoạt chất').selectOption({ label: 'ciprofloxacin' });
    await page.getByRole('button', { name: 'Lưu' }).click();
    const list = page.getByRole('region', { name: 'Dị ứng' });
    await expect(list.getByText('ciprofloxacin')).toBeVisible();
    await expect(list.getByText('amoxicillin')).toHaveCount(0);
    expect(allergyRows(profileId)).toEqual([{ allergen_text: 'ciprofloxacin', ingredient: 'ciprofloxacin' }]);
  });

  for (const typed of ['Amoxicillin', ' AMOXICILLIN ']) {
    test(`mô tả ${JSON.stringify(typed)} trùng tên hoạt chất thì coi như để trống`, async ({ page }) => {
      const { patient, profileId, url } = await openOwn();
      await login(page, patient);
      await page.goto(url);
      await page.getByRole('link', { name: 'Thêm dị ứng' }).click();
      await field(page, 'Hoạt chất').selectOption({ label: 'amoxicillin' });
      await field(page, 'Mô tả').fill(typed);
      await page.getByRole('button', { name: 'Lưu' }).click();
      const list = page.getByRole('region', { name: 'Dị ứng' });
      await expect(list.getByText(typed.trim())).toBeVisible();
      await expect(list.getByText('Hoạt chất:')).toHaveCount(0);

      await page.getByRole('link', { name: `Sửa dị ứng ${typed.trim()}` }).click();
      await expect(field(page, 'Mô tả')).toHaveValue('');
      await field(page, 'Hoạt chất').selectOption({ label: 'ciprofloxacin' });
      await page.getByRole('button', { name: 'Lưu' }).click();
      await expect(list.getByText('ciprofloxacin')).toBeVisible();
      await expect(list.getByText(typed.trim())).toHaveCount(0);
      expect(allergyRows(profileId)).toEqual([{ allergen_text: 'ciprofloxacin', ingredient: 'ciprofloxacin' }]);
    });
  }

  test('sang "Không có trong danh sách" thì phải nhập mô tả', async ({ page }) => {
    const { patient, profileId, url } = await openOwn();
    await login(page, patient);
    await addWithIngredient(page, url, 'amoxicillin');
    await page.getByRole('link', { name: 'Sửa dị ứng amoxicillin' }).click();
    await field(page, 'Hoạt chất').selectOption('');
    await submitExpectingErrors(page);
    await expect(page.getByText('Chọn hoạt chất hoặc nhập mô tả.')).toBeVisible();
    expect(allergyRows(profileId)).toEqual([{ allergen_text: 'amoxicillin', ingredient: 'amoxicillin' }]);

    await field(page, 'Mô tả').fill('Thuốc kháng sinh lạ');
    await page.getByRole('button', { name: 'Lưu' }).click();
    const list = page.getByRole('region', { name: 'Dị ứng' });
    await expect(list.getByText('Thuốc kháng sinh lạ')).toBeVisible();
    await expect(list.getByText('Chưa đối chiếu được')).toBeVisible();
    expect(allergyRows(profileId)).toEqual([{ allergen_text: 'Thuốc kháng sinh lạ', ingredient: null }]);
  });

  test('hoạt chất kèm mô tả khác thì hiện cả hai', async ({ page }) => {
    const { patient, profileId, url } = await openOwn();
    await login(page, patient);
    await page.goto(url);
    await page.getByRole('link', { name: 'Thêm dị ứng' }).click();
    await field(page, 'Hoạt chất').selectOption({ label: 'cefixime' });
    await field(page, 'Mô tả').fill('Thuốc kháng sinh nhóm cef');
    await page.getByRole('button', { name: 'Lưu' }).click();
    const list = page.getByRole('region', { name: 'Dị ứng' });
    await expect(list.getByText('Thuốc kháng sinh nhóm cef')).toBeVisible();
    await expect(list.getByText('cefixime')).toBeVisible();
    expect(allergyRows(profileId)).toEqual([{ allergen_text: 'Thuốc kháng sinh nhóm cef', ingredient: 'cefixime' }]);

    await page.getByRole('link', { name: 'Sửa dị ứng Thuốc kháng sinh nhóm cef' }).click();
    await expect(field(page, 'Mô tả')).toHaveValue('Thuốc kháng sinh nhóm cef');
    await expect(field(page, 'Hoạt chất')).toHaveValue(/.+/);
  });
});

test.describe('khóa biểu mẫu khi đang lưu', () => {
  test('gõ lại trong lúc lưu không bị hoàn lại, dữ liệu gửi đủ', async ({ page }) => {
    const { patient, profileId, url } = await openOwn();
    await login(page, patient);
    await page.goto(`${url}/health`);
    await field(page, 'Nhóm máu').selectOption('A_POS');
    await field(page, 'Chiều cao').fill('1.65');
    await field(page, 'Cân nặng').fill('55');
    await delayActions(page, 1500);
    const posted = page.waitForRequest((r) => r.method() === 'POST');
    await page.getByRole('button', { name: 'Lưu' }).click();
    const body = (await posted).postData() ?? '';
    for (const name of ['profileId', 'bloodType', 'heightCm', 'weightKg']) expect(body).toContain(name);
    expect(body).toContain('1.65');
    await expect(field(page, 'Chiều cao')).toBeDisabled();
    await field(page, 'Chiều cao').fill('165');
    await expect(field(page, 'Chiều cao')).toHaveValue('165');
    await page.waitForTimeout(500);
    await expect(field(page, 'Chiều cao')).toHaveValue('165');
    await expect(field(page, 'Nhóm máu')).toHaveValue('A_POS');
    await expect(field(page, 'Cân nặng')).toHaveValue('55');
    await delayActions(page, 0);
    await page.getByRole('button', { name: 'Lưu' }).click();
    await expect(page).toHaveURL(url);
    expect(readDatabase(`select height_cm::float8 as h from public.profile_health_info where profile_id = '${profileId}'`)).toEqual([{ h: 165 }]);
  });

  test('bấm đúp hay Enter hai lần chỉ tạo một dòng', async ({ page }) => {
    const { patient, profileId, url } = await openOwn();
    await login(page, patient);
    await page.goto(`${url}/allergies/new`);
    await field(page, 'Mô tả').fill('Lúa mì');
    await delayActions(page, 800);
    await field(page, 'Mô tả').press('Enter');
    await field(page, 'Mô tả').press('Enter', { noWaitAfter: true }).catch(() => undefined);
    await page.getByRole('button', { name: 'Lưu' }).dblclick({ force: true, noWaitAfter: true }).catch(() => undefined);
    await expect(page).toHaveURL(url);
    expect(allergyRows(profileId)).toEqual([{ allergen_text: 'Lúa mì', ingredient: null }]);
  });
});

test('ngày khởi phát nhập dở không bị bỏ qua', async ({ page }) => {
  const { patient, profileId, url } = await openOwn();
  await login(page, patient);
  await page.goto(url);
  await page.getByRole('link', { name: 'Thêm bệnh nền' }).click();
  await field(page, 'Tên bệnh').fill('Tiểu đường');
  await field(page, 'Ngày khởi phát').fill('2020-03-04');
  await page.getByRole('button', { name: 'Lưu' }).click();
  await page.getByRole('link', { name: 'Sửa bệnh nền Tiểu đường' }).click();
  await field(page, 'Ngày khởi phát').click();
  await page.keyboard.press('Backspace');
  await submitExpectingErrors(page);
  await expect(page.getByText('Ngày khởi phát không hợp lệ.')).toBeVisible();
  await expect(field(page, 'Ngày khởi phát')).toHaveAttribute('aria-invalid', 'true');
  expect(readDatabase(`select onset_date::text as d from public.profile_conditions where profile_id = '${profileId}'`)).toEqual([{ d: '2020-03-04' }]);
});

test('lưu và xóa mục vừa chuyển thành của bác sĩ', async ({ page }) => {
  const { patient, profileId, url } = await openOwn();
  await login(page, patient);
  await page.goto(url);
  await page.getByRole('link', { name: 'Thêm dị ứng' }).click();
  await field(page, 'Mô tả').fill('Nhộng');
  await page.getByRole('button', { name: 'Lưu' }).click();
  await page.getByRole('link', { name: 'Sửa dị ứng Nhộng' }).click();
  await field(page, 'Mô tả').fill('Nhộng tằm');
  writeDatabase(`update public.profile_allergies set source = 'DOCTOR' where profile_id = '${profileId}'`);
  await submitExpectingErrors(page);
  await expect(page.getByText('Mục do bác sĩ ghi, không sửa hay xóa được.')).toBeVisible();

  await page.getByRole('button', { name: 'Xóa dị ứng' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Xóa dị ứng' }).click();
  await expect(page.getByRole('alertdialog').getByText('Mục do bác sĩ ghi, không sửa hay xóa được.')).toBeVisible();
  expect(allergyRows(profileId)).toEqual([{ allergen_text: 'Nhộng', ingredient: null }]);
});
