import { expect, test, type Page } from '@playwright/test';
import {
  createDoctorProfile,
  createWalkInProfile,
  doctorIdFor,
  field,
  insertTodayAppointment,
  login,
  randomCode,
} from './support/doctor';
import { createDoctorAccount, readDatabase, writeDatabase } from './support/local-stack';

async function setUp(status = 'CHECKED_IN') {
  const account = await createDoctorAccount(`Bac Si Kham ${randomCode()}`);
  createDoctorProfile(account.email);
  const doctorId = doctorIdFor(account.email);
  const patientName = `Nguoi Kham ${randomCode()}`;
  const profileId = createWalkInProfile(patientName, '0933333401');
  const bookingCode = insertTodayAppointment(profileId, doctorId, status);
  return { account, doctorId, patientName, profileId, bookingCode };
}

const appointmentIdOf = (bookingCode: string): string =>
  readDatabase(`select id from public.appointments where booking_code = '${bookingCode}'`)[0].id;

const recordOf = (bookingCode: string) =>
  readDatabase(
    `select m.vital_signs, m.icd10_code, m.secondary_icd10_codes, m.subjective_symptoms, m.diagnosis_text, m.re_exam_date::text
     from public.medical_records m join public.appointments a on a.id = m.appointment_id
     where a.booking_code = '${bookingCode}'`,
  )[0];

const readsOf = (profileId: string): number =>
  Number(
    readDatabase(
      `select count(*)::int as n from public.audit_logs where profile_id = '${profileId}' and action = 'READ'`,
    )[0].n,
  );

function declareAllergies(profileId: string) {
  writeDatabase(
    `insert into public.profile_allergies (profile_id, ingredient_id, allergen_text, reaction, severity, source, recorded_by)
     select '${profileId}'::uuid, i.id, v.allergen, v.reaction, v.severity::public.allergy_severity, 'SELF_REPORTED',
       (select id from public.users where role = 'admin' limit 1)
     from (values ('Tom cua', null, 'MILD', null), ('Thuoc khang sinh', 'Kho tho', 'SEVERE', 'amoxicillin')) as v(allergen, reaction, severity, ingredient)
     left join public.active_ingredients i on i.name = v.ingredient`,
  );
}

async function openVisit(page: Page, account: Parameters<typeof login>[1]) {
  await login(page, account, '/doctor');
  await page.getByRole('button', { name: 'Gọi vào khám' }).click();
  await expect(page).toHaveURL(/\/doctor\/encounters\/[0-9a-f-]{36}$/);
  await expect(page.getByRole('heading', { name: 'Sinh hiệu' })).toBeVisible();
}

const region = (page: Page, name: string) => page.getByRole('region', { name, exact: true }).filter({ visible: true });

test('goi vao kham mo trang kham, di ung nang dung dau, moi lan mo ghi hai dong nhat ky', async ({ page }) => {
  const { account, patientName, profileId } = await setUp();
  declareAllergies(profileId);

  await openVisit(page, account);
  await expect(page.getByRole('heading', { level: 1, name: patientName })).toBeVisible();
  const items = region(page, 'Dị ứng').getByRole('listitem');
  await expect(items).toHaveCount(2);
  await expect(items.first()).toContainText('Thuoc khang sinh');
  await expect(items.first()).toContainText('Nặng');
  await expect(items.first()).toContainText('amoxicillin');
  await expect(items.first()).toContainText('Kho tho');
  await expect(items.last()).toContainText('Chưa đối chiếu được');
  await expect(region(page, 'Dị ứng').getByRole('button', { name: /Xóa/ })).toHaveCount(0);
  expect(readsOf(profileId)).toBe(2);

  await page.waitForTimeout(6000);
  expect(readsOf(profileId)).toBe(2);
});

test('chua khai di ung thi noi ro khong co nghia la khong di ung', async ({ page }) => {
  const { account } = await setUp();
  await openVisit(page, account);
  await expect(region(page, 'Dị ứng')).toContainText('Chưa khai báo. Không có nghĩa là không dị ứng.');
});

test('sinh hieu: sai nguong thi giu chu da go, luu xong khong tai lai trang, mo lai van con', async ({ page }) => {
  const { account, profileId, bookingCode } = await setUp();
  await openVisit(page, account);
  const vitals = region(page, 'Sinh hiệu');

  await field(page, 'Mạch').fill('500');
  await field(page, 'Huyết áp tâm thu').fill('80');
  await field(page, 'Huyết áp tâm trương').fill('120');
  await vitals.getByRole('button', { name: 'Lưu sinh hiệu' }).click();
  await expect(vitals).toContainText('Mạch từ 20 đến 250');
  await expect(field(page, 'Mạch')).toHaveValue('500');
  await expect(field(page, 'Mạch')).toBeFocused();

  await field(page, 'Mạch').fill('82');
  await vitals.getByRole('button', { name: 'Lưu sinh hiệu' }).click();
  await expect(vitals).toContainText('Huyết áp tâm thu phải lớn hơn tâm trương');

  await field(page, 'Huyết áp tâm thu').fill('120');
  await field(page, 'Huyết áp tâm trương').fill('80');
  await field(page, 'Nhiệt độ').fill('37,5');
  await field(page, 'Cân nặng').fill('60');
  await field(page, 'Chiều cao').fill('160');
  await expect(vitals).toContainText('Có thay đổi chưa lưu');
  await vitals.getByRole('button', { name: 'Lưu sinh hiệu' }).click();
  await expect(vitals).toContainText('Đã lưu');
  await expect(vitals).toContainText('23,4');
  await expect(field(page, 'Nhiệt độ')).toHaveValue('37,5');
  expect(recordOf(bookingCode).vital_signs).toEqual({
    pulse: 82, systolic: 120, diastolic: 80, temperature: 37.5, weight_kg: 60, height_cm: 160,
  });
  expect(readsOf(profileId)).toBe(2);

  await page.reload();
  await expect(field(page, 'Nhiệt độ')).toHaveValue('37,5');
  await expect(field(page, 'Nhịp thở')).toHaveValue('');
});

test('chan doan: tim ma bang ban phim, ma cam khong chon duoc lam benh chinh, van lam benh kem duoc', async ({ page }) => {
  const { account, bookingCode } = await setUp();
  await openVisit(page, account);
  const form = region(page, 'Khám và chẩn đoán');
  const primary = page.getByRole('combobox', { name: 'Chẩn đoán chính' });
  const secondary = page.getByRole('combobox', { name: 'Bệnh kèm theo' });

  await primary.fill('z88');
  const banned = form.getByRole('option', { name: /Z88\.0/ });
  await expect(banned).toHaveAttribute('aria-disabled', 'true');
  await expect(banned).toContainText('Không dùng làm bệnh chính');
  await primary.press('ArrowDown');
  await primary.press('Enter');
  await expect(form.getByRole('button', { name: /Bỏ Z88\.0/ })).toHaveCount(0);

  await primary.fill('viem hong cap');
  await expect(form.getByRole('option', { name: /J02\.9/ })).toBeVisible();
  await primary.press('ArrowDown');
  await primary.press('Enter');
  await expect(form.getByRole('button', { name: /Bỏ J02\.9/ })).toBeVisible();
  await expect(form.getByRole('listbox')).toHaveCount(0);

  await secondary.fill('J02.9');
  await expect(form.getByRole('option', { name: /J02\.9/ })).toHaveAttribute('aria-disabled', 'true');
  await secondary.press('Escape');
  await expect(form.getByRole('listbox')).toHaveCount(0);
  await secondary.fill('Z88');
  await form.getByRole('option', { name: /Z88\.0/ }).click();
  await expect(form.getByRole('button', { name: /Bỏ Z88\.0/ })).toBeVisible();

  await field(page, 'Triệu chứng cơ năng').fill('Dau hong 3 ngay');
  await field(page, 'Ngày tái khám').fill('2020-01-01');
  await form.getByRole('button', { name: 'Lưu chẩn đoán' }).click();
  await expect(form).toContainText('Ngày tái khám không được trước ngày khám');
  await expect(field(page, 'Triệu chứng cơ năng')).toHaveValue('Dau hong 3 ngay');
  await expect(form.getByRole('button', { name: /Bỏ J02\.9/ })).toBeVisible();

  await field(page, 'Ngày tái khám').fill('');
  await form.getByRole('button', { name: 'Lưu chẩn đoán' }).click();
  await expect(form).toContainText('Đã lưu');
  expect(recordOf(bookingCode)).toMatchObject({
    icd10_code: 'J02.9', secondary_icd10_codes: ['Z88.0'], subjective_symptoms: 'Dau hong 3 ngay', re_exam_date: null,
  });

  await page.reload();
  await expect(form.getByRole('button', { name: /Bỏ J02\.9/ })).toBeVisible();
  await form.getByRole('button', { name: /Bỏ J02\.9/ }).click();
  await form.getByRole('button', { name: 'Lưu chẩn đoán' }).click();
  await expect(form).toContainText('Đã lưu');
  expect(recordOf(bookingCode).icd10_code).toBeNull();
});

test('bac si ghi them di ung, benh nen; khong mat chu dang go; xoa duoc muc minh ghi', async ({ page }) => {
  const { account, profileId } = await setUp();
  declareAllergies(profileId);
  await openVisit(page, account);
  await field(page, 'Lời dặn').fill('Chua luu');
  await field(page, 'Mạch').fill('77');

  const allergies = region(page, 'Dị ứng');
  await allergies.getByRole('button', { name: 'Thêm dị ứng' }).click();
  await allergies.getByRole('button', { name: 'Lưu dị ứng' }).click();
  await expect(allergies).toContainText('Chọn hoạt chất hoặc nhập mô tả.');
  await field(page, 'Hoạt chất').selectOption({ label: 'ibuprofen' });
  await field(page, 'Mức độ').selectOption('MODERATE');
  await allergies.getByRole('button', { name: 'Lưu dị ứng' }).click();
  await expect(allergies.getByRole('listitem')).toHaveCount(3);
  await expect(allergies.getByRole('button', { name: 'Lưu dị ứng' })).toHaveCount(0);

  const conditions = region(page, 'Bệnh nền');
  await conditions.getByRole('button', { name: 'Thêm bệnh nền' }).click();
  await page.getByRole('combobox', { name: 'Mã bệnh' }).fill('K25');
  await conditions.getByRole('option', { name: /K25\.9/ }).click();
  await conditions.getByRole('button', { name: 'Lưu bệnh nền' }).click();
  await expect(conditions.getByRole('listitem')).toHaveCount(1);
  await expect(conditions).toContainText('K25.9');
  expect(
    readDatabase(`select icd10_code, source from public.profile_conditions where profile_id = '${profileId}'`),
  ).toEqual([{ icd10_code: 'K25.9', source: 'DOCTOR' }]);

  await expect(field(page, 'Lời dặn')).toHaveValue('Chua luu');
  await expect(field(page, 'Mạch')).toHaveValue('77');

  await expect(allergies.getByRole('button', { name: /^Xóa/ })).toHaveCount(1);
  await allergies.getByRole('button', { name: 'Xóa dị ứng ibuprofen' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Xóa' }).click();
  await expect(allergies.getByRole('listitem')).toHaveCount(2);
  await expect(page.getByRole('alertdialog')).toHaveCount(0);
});

test('ca chua ky cua ngay truoc van mo lai duoc tu hang doi', async ({ page }) => {
  const { account, patientName, profileId, bookingCode } = await setUp('IN_CONSULTATION');
  writeDatabase(
    `insert into public.medical_records (appointment_id, profile_id, doctor_id)
     select id, profile_id, doctor_id from public.appointments where booking_code = '${bookingCode}'`,
  );
  writeDatabase(
    `update public.appointments set appointment_date = appointment_date - 2 where booking_code = '${bookingCode}'`,
  );

  await login(page, account, '/doctor');
  const unsigned = region(page, 'Ca chưa ký của ngày trước');
  await expect(unsigned).toContainText(patientName);
  await page.waitForTimeout(6000);
  expect(readsOf(profileId)).toBe(0);
  await unsigned.getByRole('link', { name: /Mở ca khám/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: patientName })).toBeVisible();
});

test('bac si khac go thang duong dan thi khong thay, ca da dong thi khong con bieu mau', async ({ page }) => {
  const { account, patientName, profileId, bookingCode } = await setUp();
  const appointmentId = appointmentIdOf(bookingCode);
  const other = await createDoctorAccount(`Bac Si Khac ${randomCode()}`);
  createDoctorProfile(other.email);

  await openVisit(page, account);
  await page.goto('/doctor');
  await page.getByRole('button', { name: 'Hoàn tất' }).click();
  await expect(page.getByRole('heading', { name: 'Đã xong' })).toBeVisible();
  const reads = readsOf(profileId);
  await page.goto(`/doctor/encounters/${appointmentId}`);
  await expect(page.getByText('Ca khám này đã đóng')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Lưu sinh hiệu' })).toHaveCount(0);
  expect(readsOf(profileId)).toBe(reads + 1);

  await page.getByRole('button', { name: 'Đăng xuất' }).click();
  await expect(page).toHaveURL(/\/login/);
  await login(page, other, '/doctor');
  await page.goto(`/doctor/encounters/${appointmentId}`);
  await expect(page.getByText('Không tìm thấy trang')).toBeVisible();
  await expect(page.getByText(patientName)).toHaveCount(0);
  await page.goto('/doctor/encounters/khong-phai-ma');
  await expect(page.getByText('Không tìm thấy trang')).toBeVisible();
  expect(readsOf(profileId)).toBe(reads + 1);
});
