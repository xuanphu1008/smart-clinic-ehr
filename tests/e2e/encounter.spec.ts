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
import { createDoctorAccount, readDatabase, staff, writeDatabase } from './support/local-stack';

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

const visitOf = (bookingCode: string) =>
  readDatabase(
    `select a.status, a.cancel_reason as reason, coalesce(m.signed_at is not null, false) as signed
     from public.appointments a left join public.medical_records m on m.appointment_id = a.id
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
       (select id from public.users limit 1)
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
  await page.getByRole('button', { name: 'Bệnh nhân bỏ về' }).click();
  const dialog = page.getByRole('alertdialog');
  await dialog.getByRole('button', { name: 'Kết thúc ca' }).click();
  await expect(dialog).toContainText('Vui lòng nhập lý do hủy.');
  await dialog.getByLabel('Lý do').fill('Nguoi benh ve giua chung');
  await dialog.getByRole('button', { name: 'Kết thúc ca' }).click();
  await expect(page).toHaveURL('/doctor');
  expect(visitOf(bookingCode)).toEqual({ status: 'CANCELLED', reason: 'Nguoi benh ve giua chung', signed: false });
  const reads = readsOf(profileId);
  await page.goto(`/doctor/encounters/${appointmentId}`);
  await expect(page.getByText('Ca khám này đã đóng khi chưa ký')).toBeVisible();
  await expect(page.getByRole('button', { name: /Ký|Kê đơn|Thay đơn|Thêm chỉ định/ })).toHaveCount(0);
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

const labOrdersOf = (profileId: string) =>
  readDatabase(
    `select id, test_name, status, metrics, attachment_path, cancelled_reason
     from public.lab_orders_and_results where profile_id = '${profileId}' order by test_name`,
  );

async function orderTests(page: Page, names: string[]) {
  const labs = region(page, 'Xét nghiệm');
  await labs.getByRole('button', { name: 'Thêm chỉ định' }).click();
  for (const name of names) await labs.getByRole('checkbox', { name: new RegExp(name) }).check();
  await labs.getByRole('button', { name: 'Gửi chỉ định' }).click();
  await expect(labs.getByRole('button', { name: 'Gửi chỉ định' })).toHaveCount(0);
  return labs;
}

const pdf = (size: number) => ({
  name: 'Ket qua Nguyen Van A.pdf',
  mimeType: 'application/pdf',
  buffer: Buffer.alloc(size, '%PDF-1.4\n'),
});
const TEN_MB = 10 * 1024 * 1024;

test('chi dinh xet nghiem mot lan bam la chuyen xet nghiem, nhap ket qua co co cao thap', async ({ page }) => {
  const { account, profileId, bookingCode } = await setUp();
  await openVisit(page, account);
  await field(page, 'Lời dặn').fill('Chua luu');

  const labs = region(page, 'Xét nghiệm');
  await labs.getByRole('button', { name: 'Thêm chỉ định' }).click();
  await labs.getByRole('button', { name: 'Gửi chỉ định' }).click();
  await expect(labs).toContainText('Chọn ít nhất một dịch vụ.');
  await labs.getByRole('button', { name: 'Hủy', exact: true }).click();

  await orderTests(page, ['Glucose máu', 'Điện giải đồ']);
  await expect(labs.getByText('Chờ kết quả')).toHaveCount(2);
  await expect(page.getByText('Đang xét nghiệm').filter({ visible: true })).toBeVisible();
  expect(readDatabase(`select status from public.appointments where booking_code = '${bookingCode}'`)[0].status).toBe('TESTING');
  expect(labOrdersOf(profileId).map(({ status }: { status: string }) => status)).toEqual(['ORDERED', 'ORDERED']);

  await labs.getByRole('button', { name: 'Thêm chỉ định' }).click();
  await expect(labs.getByRole('checkbox', { name: /Glucose máu/ })).toBeDisabled();
  await labs.getByRole('button', { name: 'Hủy', exact: true }).click();

  await labs.getByRole('button', { name: 'Nhập kết quả Glucose máu lúc đói' }).click();
  await labs.getByRole('button', { name: 'Lưu kết quả' }).click();
  await expect(labs).toContainText('Nhập ít nhất một chỉ số hoặc chọn tệp kết quả.');
  await field(page, 'Glucose (mmol/L)').fill('7,2');
  await field(page, 'Cận trên của Glucose').fill('abc');
  await labs.getByRole('button', { name: 'Lưu kết quả' }).click();
  await expect(labs).toContainText('Phải là số.');
  await expect(field(page, 'Glucose (mmol/L)')).toHaveValue('7,2');
  await field(page, 'Cận trên của Glucose').fill('6,1');
  await labs.getByRole('button', { name: 'Lưu kết quả' }).click();
  await expect(labs.getByRole('button', { name: 'Lưu kết quả' })).toHaveCount(0);
  await expect(labs.getByText('Cao', { exact: true })).toBeVisible();
  expect(labOrdersOf(profileId)[1].metrics).toMatchObject([{ code: 'GLU', value: 7.2, ref_low: 3.9, ref_high: 6.1, flag: 'HIGH' }]);

  await labs.getByRole('button', { name: 'Sửa kết quả Glucose máu lúc đói' }).click();
  await expect(field(page, 'Glucose (mmol/L)')).toHaveValue('7,2');
  await field(page, 'Cận trên của Glucose').fill('8');
  await labs.getByRole('button', { name: 'Lưu kết quả' }).click();
  await expect(labs.getByText('Cao', { exact: true })).toHaveCount(0);
  expect(labOrdersOf(profileId)[1].metrics).toMatchObject([{ ref_high: 8, flag: 'NORMAL' }]);
  await expect(field(page, 'Lời dặn')).toHaveValue('Chua luu');
});

test('tep ket qua: dung 10 MB van tai len tron ven, qua co va sai loai bi chan, bac si khac khong mo duoc', async ({ page }) => {
  test.slow();
  const { account, profileId } = await setUp();
  await openVisit(page, account);
  const encounterUrl = page.url();
  const labs = await orderTests(page, ['X-quang ngực']);
  await labs.getByRole('button', { name: 'Nhập kết quả X-quang ngực thẳng' }).click();
  await field(page, 'Kết luận').fill('Khong thay ton thuong');

  const file = field(page, 'Tệp kết quả');
  await file.setInputFiles(pdf(TEN_MB + 1));
  await labs.getByRole('button', { name: 'Lưu kết quả' }).click();
  await expect(labs).toContainText('Tệp tối đa 10 MB.');
  await file.setInputFiles({ name: 'a.txt', mimeType: 'text/plain', buffer: Buffer.from('abc') });
  await labs.getByRole('button', { name: 'Lưu kết quả' }).click();
  await expect(labs).toContainText('Chỉ nhận tệp PDF, JPG hoặc PNG.');
  await expect(field(page, 'Kết luận')).toHaveValue('Khong thay ton thuong');

  await file.setInputFiles(pdf(TEN_MB));
  await labs.getByRole('button', { name: 'Lưu kết quả' }).click();
  const link = labs.getByRole('link', { name: 'Mở tệp kết quả X-quang ngực thẳng' });
  await expect(link).toBeVisible({ timeout: 20_000 });
  const [order] = labOrdersOf(profileId);
  expect(order.attachment_path).toMatch(new RegExp(`^${profileId}/labs/${order.id}/[0-9a-f-]{36}\\.pdf$`));

  const fileUrl = new URL((await link.getAttribute('href'))!, encounterUrl).href;
  const reads = readsOf(profileId);
  const opened = await page.request.get(fileUrl, { maxRedirects: 0 });
  expect(opened.status()).toBe(307);
  const signed = await page.request.get(opened.headers().location!);
  expect(signed.status()).toBe(200);
  expect(signed.headers()['content-type']).toContain('application/pdf');
  expect((await signed.body()).length).toBe(TEN_MB);
  expect(readsOf(profileId)).toBe(reads + 1);

  await labs.getByRole('button', { name: /Sửa kết quả/ }).click();
  await field(page, 'Kết luận').fill('Tim phoi binh thuong');
  await labs.getByRole('button', { name: 'Lưu kết quả' }).click();
  await expect(labs).toContainText('Tim phoi binh thuong');
  expect(labOrdersOf(profileId)[0].attachment_path).toBe(order.attachment_path);

  await labs.getByRole('button', { name: /Sửa kết quả/ }).click();
  await labs.getByRole('checkbox', { name: 'Gỡ tệp đang có' }).check();
  await labs.getByRole('button', { name: 'Lưu kết quả' }).click();
  await expect(link).toHaveCount(0);
  expect(labOrdersOf(profileId)[0].attachment_path).toBeNull();
  expect((await page.request.get(fileUrl, { maxRedirects: 0 })).status()).toBe(404);

  writeDatabase(`update public.lab_orders_and_results set attachment_path = '${order.attachment_path}' where id = '${order.id}'`);
  const other = await createDoctorAccount(`Bac Si Khac ${randomCode()}`);
  createDoctorProfile(other.email);
  await page.context().clearCookies();
  await login(page, other, '/doctor');
  expect((await page.request.get(fileUrl, { maxRedirects: 0 })).status()).toBe(404);
});

test('huy chi dinh bat buoc co ly do, huy roi thi chi dinh lai duoc', async ({ page }) => {
  const { account, profileId } = await setUp();
  await openVisit(page, account);
  const labs = await orderTests(page, ['HbA1c']);

  await labs.getByRole('button', { name: 'Hủy chỉ định HbA1c' }).click();
  const dialog = page.getByRole('alertdialog');
  await dialog.getByRole('button', { name: 'Hủy chỉ định' }).click();
  await expect(dialog).toContainText('Vui lòng nhập lý do hủy.');
  await dialog.getByLabel('Lý do hủy').fill('Nguoi benh lam noi khac');
  await dialog.getByRole('button', { name: 'Hủy chỉ định' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(labs).toContainText('Nguoi benh lam noi khac');
  await expect(labs.getByRole('button', { name: /Nhập kết quả/ })).toHaveCount(0);
  expect(labOrdersOf(profileId)).toMatchObject([{ status: 'CANCELLED', cancelled_reason: 'Nguoi benh lam noi khac' }]);

  await orderTests(page, ['HbA1c']);
  await expect(labs.getByText('Chờ kết quả')).toHaveCount(1);
});

const draftOf = (profileId: string) =>
  readDatabase(
    `select i.drug_name_raw as drug, i.dose_quantity::float8 as dose, i.dose_unit as unit, i.time_slots::text as slots,
       i.meal_relation as meal, i.duration_days as days, i.total_quantity::float8 as total, i.notes, p.status
     from public.prescriptions p join public.prescription_items i on i.prescription_id = p.id
     where p.profile_id = '${profileId}' order by i.position`,
  );

async function addDrug(page: Page, query: string, name: RegExp) {
  const panel = region(page, 'Đơn thuốc');
  await page.getByRole('combobox', { name: 'Thêm thuốc' }).fill(query);
  await panel.getByRole('option', { name }).click();
  return panel;
}

const drugRow = (page: Page, name: string) => page.getByRole('group', { name, exact: true }).filter({ visible: true });

async function fillDrug(page: Page, name: string, dose: string, times: string, days: string) {
  const row = drugRow(page, name);
  await row.getByLabel('Liều mỗi lần').fill(dose);
  await row.getByLabel('Số lần mỗi ngày').selectOption(times);
  await row.getByLabel('Số ngày dùng').fill(days);
  return row;
}

const warningsIn = (page: Page) => region(page, 'Cảnh báo an toàn thuốc').getByRole('listitem');

test('ke don: goi y gio uong, tong so luong tinh san va sua duoc, sai thi giu chu, luu nhap roi mo lai van con', async ({ page }) => {
  const { account, profileId } = await setUp();
  await openVisit(page, account);

  const panel = await addDrug(page, 'loratadine', /Clarityne 10 mg/);
  const row = drugRow(page, 'Clarityne 10 mg');
  await expect(row.getByLabel('Liều mỗi lần')).toBeFocused();
  await expect(row.getByLabel('Đơn vị')).toHaveValue('viên');
  await panel.getByRole('button', { name: 'Lưu đơn nháp' }).click();
  await expect(row).toContainText('Liều là số lớn hơn 0');
  await expect(row).toContainText('Chọn số lần mỗi ngày.');
  await expect(row).toContainText('Số ngày từ 1 đến 180');
  expect(draftOf(profileId)).toEqual([]);

  await fillDrug(page, 'Clarityne 10 mg', '0,1', '3', '10');
  await expect(row.getByLabel('Giờ dùng lần 1')).toHaveValue('08:00');
  await expect(row.getByLabel('Giờ dùng lần 2')).toHaveValue('13:00');
  await expect(row.getByLabel('Giờ dùng lần 3')).toHaveValue('20:00');
  await expect(row.getByLabel('Tổng số lượng')).toHaveValue('3');
  await row.getByLabel('Liều mỗi lần').fill('1,5');
  await expect(row.getByLabel('Tổng số lượng')).toHaveValue('45');

  await row.getByLabel('Giờ dùng lần 2').fill('08:00');
  await panel.getByRole('button', { name: 'Lưu đơn nháp' }).click();
  await expect(row).toContainText('Các giờ dùng phải khác nhau.');
  await expect(row.getByLabel('Liều mỗi lần')).toHaveValue('1,5');
  await expect(row.getByLabel('Số lần mỗi ngày')).toHaveValue('3');
  await row.getByLabel('Giờ dùng lần 2').fill('14:30');
  await row.getByLabel('Tổng số lượng').fill('50');
  await expect(row).toContainText('Tính sẵn: 45');
  await row.getByLabel('Bữa ăn').selectOption('AFTER_MEAL');
  await row.getByLabel('Ghi chú').fill('Uong nhieu nuoc');
  await expect(panel).toContainText('Có thay đổi chưa lưu.');
  await panel.getByRole('button', { name: 'Lưu đơn nháp' }).click();
  await expect(panel).toContainText('Đã lưu.');
  expect(draftOf(profileId)).toEqual([
    {
      drug: 'Clarityne 10 mg', dose: 1.5, unit: 'viên', slots: '{08:00:00,14:30:00,20:00:00}', meal: 'AFTER_MEAL',
      days: 10, total: 50, notes: 'Uong nhieu nuoc', status: 'DRAFT',
    },
  ]);

  await page.reload();
  await expect(row.getByLabel('Liều mỗi lần')).toHaveValue('1,5');
  await expect(row.getByLabel('Giờ dùng lần 2')).toHaveValue('14:30');
  await expect(row.getByLabel('Tổng số lượng')).toHaveValue('50');
  await expect(row.getByLabel('Bữa ăn')).toHaveValue('AFTER_MEAL');
  await row.getByRole('button', { name: 'Dùng số tính sẵn' }).click();
  await expect(row.getByLabel('Tổng số lượng')).toHaveValue('45');

  await page.getByRole('combobox', { name: 'Thêm thuốc' }).fill('Clarityne');
  await expect(panel.getByRole('option', { name: /Clarityne/ })).toHaveAttribute('aria-disabled', 'true');
  await page.getByRole('combobox', { name: 'Thêm thuốc' }).fill('');
  await row.getByRole('button', { name: 'Bỏ Clarityne 10 mg' }).click();
  await expect(row).toHaveCount(0);
  await panel.getByRole('button', { name: 'Lưu đơn nháp' }).click();
  await expect(panel).toContainText('Đã lưu.');
  expect(readDatabase(`select id from public.prescriptions where profile_id = '${profileId}'`)).toEqual([]);
});

test('canh bao hien lai sau moi thay doi: di ung, tuong tac, chan doan vua luu, va khong bao gio noi don la an toan', async ({ page }) => {
  test.slow();
  const { account, profileId } = await setUp();
  declareAllergies(profileId);
  await openVisit(page, account);
  const safety = region(page, 'Cảnh báo an toàn thuốc');

  await addDrug(page, 'loratadine', /Clarityne 10 mg/);
  await expect(safety).toContainText('Không thấy cảnh báo nào trong dữ liệu hiện có');
  await expect(safety).toContainText('Chưa đối chiếu được dị ứng "Tom cua"');

  await addDrug(page, 'augmentin', /Augmentin/);
  await expect(warningsIn(page).filter({ hasText: 'Dị ứng' }).filter({ hasText: 'Mức cao' })).toContainText('amoxicillin');
  await expect(safety).not.toContainText('Không thấy cảnh báo nào');
  await expect(safety).toContainText('Chưa có dữ liệu tương tác');

  await drugRow(page, 'Augmentin 500 mg/125 mg').getByRole('button', { name: /^Bỏ/ }).click();
  await expect(safety).toContainText('Không thấy cảnh báo nào trong dữ liệu hiện có');

  await addDrug(page, 'aspirin', /Aspirin 81 mg/);
  await addDrug(page, 'mobic', /Mobic/);
  await expect(warningsIn(page).filter({ hasText: 'Tương tác' }).filter({ hasText: 'Mức vừa' })).toContainText('Mobic 7,5 mg');
  await expect(warningsIn(page).filter({ hasText: 'Mức cao' })).toHaveCount(0);

  const diagnosis = region(page, 'Khám và chẩn đoán');
  await page.getByRole('combobox', { name: 'Chẩn đoán chính' }).fill('K25.9');
  await diagnosis.getByRole('option', { name: /K25\.9/ }).click();
  await diagnosis.getByRole('button', { name: 'Lưu chẩn đoán' }).click();
  await expect(warningsIn(page).filter({ hasText: 'Loét dạ dày' }).filter({ hasText: 'Mức cao' })).toHaveCount(2);
  await expect(drugRow(page, 'Mobic 7,5 mg')).toBeVisible();

  await page.context().setOffline(true);
  await drugRow(page, 'Mobic 7,5 mg').getByRole('button', { name: /^Bỏ/ }).click();
  await expect(safety).toContainText('Chưa kiểm tra được');
  await expect(safety).not.toContainText('Không thấy cảnh báo nào');
  await page.context().setOffline(false);
  await safety.getByRole('button', { name: 'Kiểm tra lại' }).click();
  await expect(warningsIn(page).filter({ hasText: 'Loét dạ dày' })).toHaveCount(1);

  const allergies = region(page, 'Dị ứng');
  await allergies.getByRole('button', { name: 'Thêm dị ứng' }).click();
  await allergies.getByRole('combobox', { name: 'Hoạt chất' }).selectOption({ label: 'acetylsalicylic acid' });
  await allergies.getByRole('button', { name: 'Lưu dị ứng' }).click();
  await expect(warningsIn(page).filter({ hasText: 'Người bệnh dị ứng "acetylsalicylic acid"' })).toContainText('Mức cao');
  await expect(drugRow(page, 'Aspirin 81 mg')).toBeVisible();
});

test('thuoc cua don khac con hieu luc duoc doi chieu, thuoc da ngung dung phai bo moi luu duoc', async ({ page }) => {
  const { account, profileId, bookingCode } = await setUp();
  writeDatabase(
    `with p as (
       insert into public.prescriptions (profile_id, source_type, status, start_date, end_date)
       select '${profileId}', 'OCR_EXTERNAL', 'ACTIVE', current_date - 1, current_date + 10 returning id
     )
     insert into public.prescription_items (prescription_id, position, drug_id, drug_name_raw, dose_quantity, dose_unit, frequency_per_day, time_slots, duration_days, total_quantity)
     select p.id, 1, d.id, 'Panadol 500 mg', 1, 'viên', 1, '{08:00}', 11, 11 from p, public.drugs d where d.brand_name = 'Panadol'`,
  );
  await openVisit(page, account);
  const panel = await addDrug(page, 'efferalgan', /Efferalgan/);
  await expect(warningsIn(page).filter({ hasText: 'Trùng hoạt chất' })).toContainText('Panadol 500 mg (đang dùng theo đơn khác)');
  await fillDrug(page, 'Efferalgan 500 mg', '1', '2', '3');
  await panel.getByRole('button', { name: 'Lưu đơn nháp' }).click();
  await expect(panel).toContainText('Đã lưu.');

  const brand = `Thuoc Cu ${randomCode()}`;
  writeDatabase(
    `with d as (
       insert into public.drugs (brand_name, strength, unit, dosage_form, route, is_active)
       values ('${brand}', '1 mg', 'viên', 'viên nén', 'uống', false) returning id
     )
     insert into public.prescription_items (prescription_id, position, drug_id, drug_name_raw, dose_quantity, dose_unit, frequency_per_day, time_slots, duration_days, total_quantity)
     select p.id, 2, d.id, '${brand} 1 mg', 1, 'viên', 1, '{08:00}', 3, 3
     from d, public.prescriptions p join public.medical_records m on m.id = p.medical_record_id
     where m.appointment_id = '${appointmentIdOf(bookingCode)}'`,
  );
  await page.reload();
  const old = drugRow(page, `${brand} 1 mg`);
  await expect(old).toContainText('Thuốc này đã ngừng dùng');
  await expect(warningsIn(page).filter({ hasText: 'Trùng hoạt chất' })).toBeVisible();
  await panel.getByRole('button', { name: 'Lưu đơn nháp' }).click();
  await expect(panel).toContainText('Có thuốc không còn trong danh mục');
  await old.getByRole('button', { name: /^Bỏ/ }).click();
  await panel.getByRole('button', { name: 'Lưu đơn nháp' }).click();
  await expect(panel).toContainText('Đã lưu.');
  expect(draftOf(profileId).filter(({ status }: { status: string }) => status === 'DRAFT')).toHaveLength(1);
});

async function diagnose(page: Page, code: string) {
  const diagnosis = region(page, 'Khám và chẩn đoán');
  await page.getByRole('combobox', { name: 'Chẩn đoán chính' }).fill(code);
  await diagnosis.getByRole('option', { name: new RegExp(code.replace('.', '\\.')) }).click();
  await diagnosis.getByRole('button', { name: 'Lưu chẩn đoán' }).click();
  await expect(diagnosis).toContainText('Đã lưu.');
}

const prescriptionsOf = (profileId: string) =>
  readDatabase(
    `select p.status, p.cancelled_reason as cancelled, p.override_warning_reason as override,
       (select string_agg(i.drug_name_raw, ', ' order by i.position) from public.prescription_items i where i.prescription_id = p.id) as drugs
     from public.prescriptions p where p.profile_id = '${profileId}' order by p.created_at`,
  );

test('ky benh an: thieu chan doan va phan chua luu thi chua ky duoc, canh bao muc cao phai co ly do, canh bao doi thi hien lai', async ({ page }) => {
  test.slow();
  const { account, profileId, bookingCode } = await setUp();
  declareAllergies(profileId);
  await openVisit(page, account);
  const finish = region(page, 'Kết thúc ca khám');
  const sign = finish.getByRole('button', { name: 'Ký bệnh án' });
  const dialog = page.getByRole('alertdialog');

  await sign.click();
  await expect(dialog).toContainText('Chưa có chẩn đoán chính.');
  await expect(dialog.getByRole('button', { name: 'Ký bệnh án' })).toHaveCount(0);
  await dialog.getByRole('button', { name: 'Chưa ký' }).click();

  await addDrug(page, 'augmentin', /Augmentin/);
  await fillDrug(page, 'Augmentin 500 mg/125 mg', '1', '2', '5');
  await field(page, 'Mạch').fill('80');
  await expect(finish).toContainText('Còn phần chưa lưu. Bấm "Lưu đơn nháp", "Lưu sinh hiệu"');
  await expect(sign).toBeDisabled();
  await field(page, 'Mạch').fill('');
  await region(page, 'Sinh hiệu').getByRole('button', { name: 'Lưu sinh hiệu' }).click();
  await region(page, 'Đơn thuốc').getByRole('button', { name: 'Lưu đơn nháp' }).click();
  await expect(sign).toBeEnabled();
  await region(page, 'Dị ứng').getByRole('button', { name: 'Thêm dị ứng' }).click();
  await expect(finish).toContainText('"Lưu dị ứng"');
  await region(page, 'Dị ứng').getByRole('button', { name: 'Hủy' }).click();
  await diagnose(page, 'J06.9');

  await sign.click();
  await expect(dialog).toContainText('J06.9');
  await expect(dialog).toContainText('Đơn 1 thuốc:');
  await expect(dialog.getByRole('listitem').filter({ hasText: 'Mỗi lần 1 viên' })).toContainText(
    /Augmentin 500 mg\/125 mg.*lúc 08:00, 20:00.*5 ngày/,
  );
  await expect(dialog).toContainText('Chưa nhập sinh hiệu.');
  await expect(dialog.getByRole('listitem').filter({ hasText: 'Mức cao' })).toContainText('amoxicillin');
  await dialog.getByRole('button', { name: 'Ký bệnh án' }).click();
  await expect(dialog).toContainText('Nhập lý do vẫn kê rồi ký.');

  await dialog.getByLabel('Lý do vẫn kê').fill('Da test lay da am tinh');
  writeDatabase(
    `insert into public.profile_allergies (profile_id, ingredient_id, allergen_text, source, recorded_by)
     select '${profileId}', i.id, 'clavulanic acid', 'SELF_REPORTED', (select id from public.users limit 1)
     from public.active_ingredients i where i.name = 'clavulanic acid'`,
  );
  await dialog.getByRole('button', { name: 'Ký bệnh án' }).click();
  await expect(dialog).toContainText('Cảnh báo an toàn thuốc vừa thay đổi');
  await expect(dialog.getByRole('listitem').filter({ hasText: 'Mức cao' }).filter({ hasText: '"clavulanic acid"' })).toBeVisible();
  await expect(dialog.getByLabel('Lý do vẫn kê')).toHaveValue('Da test lay da am tinh');
  expect(visitOf(bookingCode)).toEqual({ status: 'IN_CONSULTATION', reason: null, signed: false });
  await dialog.getByRole('button', { name: 'Ký bệnh án' }).click();

  await expect(page.getByText('Bệnh án đã ký lúc')).toBeFocused();
  await expect(page.getByRole('button', { name: /Lưu|Thêm|Ký/ }).filter({ visible: true })).toHaveText(['Thêm dị ứng']);
  await expect(region(page, 'Khám và chẩn đoán')).toContainText('J06.9');
  await expect(region(page, 'Đơn thuốc')).toContainText('Lý do: Da test lay da am tinh');
  expect(visitOf(bookingCode)).toEqual({ status: 'COMPLETED', reason: null, signed: true });
  expect(prescriptionsOf(profileId)).toEqual([
    { status: 'ACTIVE', cancelled: null, override: 'Da test lay da am tinh', drugs: 'Augmentin 500 mg/125 mg' },
  ]);
  await page.getByRole('link', { name: 'Hàng đợi' }).click();
  await expect(page.getByRole('heading', { name: 'Đã xong' })).toBeVisible();
});

test('con chi dinh cho ket qua thi chua ky; quen ke don thi ke sau khi ky, thay don, huy don, ke lai', async ({ page }) => {
  test.slow();
  const { account, profileId, bookingCode } = await setUp();
  await openVisit(page, account);
  await diagnose(page, 'J06.9');
  const finish = region(page, 'Kết thúc ca khám');
  const dialog = page.getByRole('alertdialog');
  const labs = await orderTests(page, ['HbA1c']);

  await expect(finish.getByRole('button', { name: 'Ký bệnh án' })).toHaveCount(0);
  await finish.getByRole('button', { name: 'Gọi lại vào khám' }).click();
  await finish.getByRole('button', { name: 'Ký bệnh án' }).click();
  await expect(dialog).toContainText('Chưa có kết quả: HbA1c');
  await dialog.getByRole('button', { name: 'Chưa ký' }).click();
  await labs.getByRole('button', { name: /Hủy chỉ định/ }).click();
  await dialog.getByLabel('Lý do hủy').fill('Khong can nua');
  await dialog.getByRole('button', { name: 'Hủy chỉ định' }).click();
  await expect(labs).toContainText('Khong can nua');

  await finish.getByRole('button', { name: 'Ký bệnh án' }).click();
  await expect(dialog).toContainText('Không kê đơn thuốc.');
  await dialog.getByRole('button', { name: 'Ký bệnh án' }).click();
  await expect(page.getByText('Bệnh án đã ký lúc')).toBeVisible();
  expect(visitOf(bookingCode).status).toBe('COMPLETED');

  const panel = region(page, 'Đơn thuốc');
  await panel.getByRole('button', { name: 'Kê đơn' }).click();
  await expect(panel.getByRole('button', { name: 'Ký đơn mới' })).toBeDisabled();
  await addDrug(page, 'loratadine', /Clarityne 10 mg/);
  await fillDrug(page, 'Clarityne 10 mg', '1', '1', '5');
  await panel.getByRole('button', { name: 'Ký đơn mới' }).click();
  await expect(panel.getByRole('button', { name: 'Thay đơn' })).toBeVisible();

  await panel.getByRole('button', { name: 'Thay đơn' }).click();
  await expect(drugRow(page, 'Clarityne 10 mg').getByLabel('Liều mỗi lần')).toHaveValue('1');
  await addDrug(page, 'aspirin', /Aspirin 81 mg/);
  await fillDrug(page, 'Aspirin 81 mg', '1', '1', '3');
  await addDrug(page, 'coumadin', /Coumadin/);
  await fillDrug(page, 'Coumadin 5 mg', '1', '1', '3');
  await expect(warningsIn(page).filter({ hasText: 'Mức cao' })).toHaveCount(1);
  await panel.getByRole('button', { name: 'Ký đơn mới' }).click();
  await expect(panel).toContainText('Nhập lý do thay đơn.');
  await expect(panel).toContainText('Nhập lý do vẫn kê.');
  await panel.getByLabel('Lý do vẫn kê').fill('Theo doi INR');
  await panel.getByLabel('Lý do thay đơn').fill('Them thuoc chong dong');
  await panel.getByRole('button', { name: 'Ký đơn mới' }).click();
  await expect(panel).toContainText('Lý do hủy: Them thuoc chong dong');
  await expect(panel.getByRole('button', { name: 'Ký đơn mới' })).toHaveCount(0);

  await panel.getByRole('button', { name: 'Hủy đơn' }).click();
  await dialog.getByRole('button', { name: 'Hủy đơn' }).click();
  await expect(dialog).toContainText('Vui lòng nhập lý do hủy.');
  await dialog.getByLabel('Lý do hủy').fill('Nguoi benh doi y');
  await dialog.getByRole('button', { name: 'Hủy đơn' }).click();
  await expect(panel).toContainText('Không còn đơn nào có hiệu lực.');
  await panel.getByRole('button', { name: 'Kê đơn' }).click();
  await addDrug(page, 'efferalgan', /Efferalgan/);
  await fillDrug(page, 'Efferalgan 500 mg', '1', '2', '3');
  await panel.getByRole('button', { name: 'Ký đơn mới' }).click();
  await expect(panel.getByRole('button', { name: 'Thay đơn' })).toBeVisible();
  expect(prescriptionsOf(profileId)).toEqual([
    { status: 'CANCELLED', cancelled: 'Them thuoc chong dong', override: null, drugs: 'Clarityne 10 mg' },
    { status: 'CANCELLED', cancelled: 'Nguoi benh doi y', override: 'Theo doi INR', drugs: 'Clarityne 10 mg, Aspirin 81 mg, Coumadin 5 mg' },
    { status: 'ACTIVE', cancelled: null, override: null, drugs: 'Efferalgan 500 mg' },
  ]);
});

test('qua 24 gio sau khi ky thi chi xem, khong ke hay doi don duoc', async ({ page }) => {
  const { account, bookingCode } = await setUp('COMPLETED');
  writeDatabase(
    `insert into public.medical_records (appointment_id, profile_id, doctor_id, icd10_code, signed_at)
     select id, profile_id, doctor_id, 'J06.9', now() - interval '25 hours' from public.appointments where booking_code = '${bookingCode}'`,
  );
  await login(page, account, '/doctor');
  await page.goto(`/doctor/encounters/${appointmentIdOf(bookingCode)}`);
  await expect(page.getByText('Bệnh án đã ký lúc')).toBeVisible();
  await expect(region(page, 'Đơn thuốc')).toContainText('Không kê đơn thuốc.');
  await expect(region(page, 'Đơn thuốc').getByRole('button')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Thêm dị ứng' })).toHaveCount(0);
});

test('bac si bi khoa thi quan tri vien huy duoc ca kham do, bat buoc co ly do', async ({ page }) => {
  const { account, patientName, bookingCode } = await setUp('IN_CONSULTATION');
  await login(page, await staff('admin'), '/admin');
  await page.goto('/admin/doctors');
  await expect(page.getByRole('heading', { level: 1, name: 'Bác sĩ' })).toBeVisible();
  await expect(page.getByText(patientName)).toHaveCount(0);

  writeDatabase(`update public.users set is_active = false where email = '${account.email}'`);
  await page.reload();
  await page.getByRole('button', { name: `Hủy ca khám của ${patientName}` }).click();
  const dialog = page.getByRole('alertdialog');
  await dialog.getByRole('button', { name: 'Hủy ca' }).click();
  await expect(dialog).toContainText('Người bệnh và lễ tân xem được lý do này.');
  await expect(dialog).toContainText('Vui lòng nhập lý do hủy.');
  await dialog.getByLabel('Lý do hủy').fill('Bac si nghi viec');
  await dialog.getByRole('button', { name: 'Hủy ca' }).click();
  await expect(page.getByText(patientName)).toHaveCount(0);
  expect(visitOf(bookingCode)).toEqual({ status: 'CANCELLED', reason: 'Bac si nghi viec', signed: false });
});

function signedVisit(bookingCode: string, hoursAgo: number) {
  writeDatabase(
    `update public.appointments set completed_at = now() - interval '${hoursAgo} hours' where booking_code = '${bookingCode}'`,
  );
  writeDatabase(
    `insert into public.medical_records (appointment_id, profile_id, doctor_id, icd10_code, signed_at)
     select id, profile_id, doctor_id, 'J06.9', completed_at from public.appointments where booking_code = '${bookingCode}'`,
  );
}

test('ke don sau khi ky: van thay di ung, benh nen, thuoc dang dung; ly do van ke khong mat khi gui loi hay doi thuoc', async ({ page }) => {
  test.slow();
  const { account, profileId, bookingCode } = await setUp('COMPLETED');
  declareAllergies(profileId);
  signedVisit(bookingCode, 1);
  await login(page, account, '/doctor');
  await page.goto(`/doctor/encounters/${appointmentIdOf(bookingCode)}`);

  const allergies = region(page, 'Dị ứng');
  await expect(allergies.getByRole('listitem').first()).toContainText('Thuoc khang sinh');
  await expect(allergies.getByRole('listitem').first()).toContainText('Nặng');
  await expect(allergies.getByRole('button')).toHaveText(['Thêm dị ứng']);
  await expect(region(page, 'Bệnh nền')).toContainText('Chưa khai báo.');
  await expect(region(page, 'Bệnh nền').getByRole('button')).toHaveCount(0);
  await expect(region(page, 'Thuốc đang dùng')).toContainText('Không có đơn nào còn hiệu lực');
  expect(readsOf(profileId)).toBe(2);

  const panel = region(page, 'Đơn thuốc');
  await panel.getByRole('button', { name: 'Kê đơn' }).click();
  await addDrug(page, 'augmentin', /Augmentin/);
  const override = panel.getByLabel('Lý do vẫn kê');
  await override.fill('Da test lay da am tinh');
  await panel.getByRole('button', { name: 'Ký đơn mới' }).click();
  await expect(panel).toContainText('Vui lòng kiểm tra lại các ô được báo lỗi.');
  await expect(override).toHaveValue('Da test lay da am tinh');
  await addDrug(page, 'efferalgan', /Efferalgan/);
  await expect(override).toHaveValue('Da test lay da am tinh');
  await fillDrug(page, 'Augmentin 500 mg/125 mg', '1', '2', '5');
  await fillDrug(page, 'Efferalgan 500 mg', '1', '2', '3');
  await panel.getByRole('button', { name: 'Ký đơn mới' }).click();
  await expect(panel.getByRole('button', { name: 'Thay đơn' })).toBeVisible();
  await expect(region(page, 'Thuốc đang dùng')).toContainText('Augmentin');
  expect(prescriptionsOf(profileId)).toEqual([
    { status: 'ACTIVE', cancelled: null, override: 'Da test lay da am tinh', drugs: 'Augmentin 500 mg/125 mg, Efferalgan 500 mg' },
  ]);
});

test('ky xong ghi them di ung: don dang ke lai duoc kiem tra lai ngay, ghi nham thi xoa duoc', async ({ page }) => {
  const { account, profileId, bookingCode } = await setUp('COMPLETED');
  signedVisit(bookingCode, 1);
  await login(page, account, '/doctor');
  await page.goto(`/doctor/encounters/${appointmentIdOf(bookingCode)}`);

  const allergies = region(page, 'Dị ứng');
  const panel = region(page, 'Đơn thuốc');
  await panel.getByRole('button', { name: 'Kê đơn' }).click();
  await addDrug(page, 'augmentin', /Augmentin/);
  await fillDrug(page, 'Augmentin 500 mg/125 mg', '1', '2', '5');
  await expect(panel.getByRole('button', { name: 'Ký đơn mới' })).toBeEnabled();
  await expect(panel.getByLabel('Lý do vẫn kê')).toHaveCount(0);

  await allergies.getByRole('button', { name: 'Thêm dị ứng' }).click();
  await field(page, 'Hoạt chất').selectOption({ label: 'amoxicillin' });
  await field(page, 'Mức độ').selectOption('SEVERE');
  await allergies.getByRole('button', { name: 'Lưu dị ứng' }).click();
  await expect(allergies.getByRole('listitem')).toContainText('Bác sĩ ghi');
  await expect(warningsIn(page).filter({ hasText: 'Người bệnh dị ứng "amoxicillin"' })).toContainText('Mức cao');
  await expect(drugRow(page, 'Augmentin 500 mg/125 mg').getByLabel('Số ngày dùng')).toHaveValue('5');
  await panel.getByRole('button', { name: 'Ký đơn mới' }).click();
  await expect(panel).toContainText('Nhập lý do vẫn kê.');
  expect(prescriptionsOf(profileId)).toEqual([]);

  await allergies.getByRole('button', { name: 'Xóa dị ứng amoxicillin' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Xóa' }).click();
  await expect(allergies).toContainText('Chưa khai báo.');
  await expect(panel.getByLabel('Lý do vẫn kê')).toHaveCount(0);
  await panel.getByRole('button', { name: 'Ký đơn mới' }).click();
  await expect(panel.getByRole('button', { name: 'Thay đơn' })).toBeVisible();
  expect(prescriptionsOf(profileId)).toEqual([
    { status: 'ACTIVE', cancelled: null, override: null, drugs: 'Augmentin 500 mg/125 mg' },
  ]);
});

test('bac si tat nhan lich van goi kham va ky duoc ca dang co', async ({ page }) => {
  const { account, doctorId, bookingCode } = await setUp();
  writeDatabase(`update public.doctors set is_active = false where id = '${doctorId}'`);
  await openVisit(page, account);
  await diagnose(page, 'J06.9');
  await region(page, 'Kết thúc ca khám').getByRole('button', { name: 'Ký bệnh án' }).click();
  await page.getByRole('alertdialog').getByRole('button', { name: 'Ký bệnh án' }).click();
  await expect(page.getByText('Bệnh án đã ký lúc')).toBeVisible();
  expect(visitOf(bookingCode)).toEqual({ status: 'COMPLETED', reason: null, signed: true });
});

const NOT_SENT = 'Không nhận được phản hồi từ máy chủ.';

test('mat ket noi luc luu: bao loi tai cho, khong mat chu o bieu mau nao, co mang lai thi luu duoc', async ({ page }) => {
  test.slow();
  const { account, bookingCode } = await setUp();
  await openVisit(page, account);
  const vitals = region(page, 'Sinh hiệu');
  const diagnosis = region(page, 'Khám và chẩn đoán');
  const allergies = region(page, 'Dị ứng');
  const panel = region(page, 'Đơn thuốc');
  const finish = region(page, 'Kết thúc ca khám');
  const dialog = page.getByRole('alertdialog');

  await addDrug(page, 'efferalgan', /Efferalgan/);
  await fillDrug(page, 'Efferalgan 500 mg', '1', '2', '3');
  await field(page, 'Triệu chứng cơ năng').fill('Ghi chu dai');
  await field(page, 'Mạch').fill('80');
  await allergies.getByRole('button', { name: 'Thêm dị ứng' }).click();
  await field(page, 'Mô tả').fill('Phan hoa');
  await field(page, 'Mức độ').selectOption('MILD');

  await page.context().setOffline(true);
  await vitals.getByRole('button', { name: 'Lưu sinh hiệu' }).click();
  await expect(vitals.getByRole('alert')).toContainText(NOT_SENT);
  await diagnosis.getByRole('button', { name: 'Lưu chẩn đoán' }).click();
  await expect(diagnosis.getByRole('alert')).toContainText(NOT_SENT);
  await panel.getByRole('button', { name: 'Lưu đơn nháp' }).click();
  await expect(panel.getByRole('alert')).toContainText(NOT_SENT);
  await allergies.getByRole('button', { name: 'Lưu dị ứng' }).click();
  await expect(allergies.getByRole('alert')).toContainText(NOT_SENT);
  await finish.getByRole('button', { name: 'Bệnh nhân bỏ về' }).click();
  await expect(dialog).toContainText('Người bệnh và lễ tân xem được lý do này.');
  await dialog.getByLabel('Lý do').fill('Co viec gap');
  await dialog.getByRole('button', { name: 'Kết thúc ca' }).click();
  await expect(dialog.getByRole('alert')).toContainText(NOT_SENT);
  await expect(dialog.getByLabel('Lý do')).toHaveValue('Co viec gap');
  await dialog.getByRole('button', { name: 'Giữ lại' }).click();

  await expect(field(page, 'Triệu chứng cơ năng')).toHaveValue('Ghi chu dai');
  await expect(field(page, 'Mạch')).toHaveValue('80');
  await expect(field(page, 'Mô tả')).toHaveValue('Phan hoa');
  await expect(field(page, 'Mức độ')).toHaveValue('MILD');
  await expect(drugRow(page, 'Efferalgan 500 mg').getByLabel('Liều mỗi lần')).toHaveValue('1');
  await expect(finish.getByRole('button', { name: 'Ký bệnh án' })).toBeDisabled();

  await page.context().setOffline(false);
  await vitals.getByRole('button', { name: 'Lưu sinh hiệu' }).click();
  await expect(vitals).toContainText('Đã lưu.');
  await diagnosis.getByRole('button', { name: 'Lưu chẩn đoán' }).click();
  await expect(diagnosis).toContainText('Đã lưu.');
  await panel.getByRole('button', { name: 'Lưu đơn nháp' }).click();
  await expect(panel).toContainText('Đã lưu.');
  await allergies.getByRole('button', { name: 'Lưu dị ứng' }).click();
  await expect(allergies.getByRole('listitem')).toContainText('Phan hoa');
  expect(recordOf(bookingCode)).toMatchObject({ vital_signs: { pulse: 80 }, subjective_symptoms: 'Ghi chu dai' });
});

test('mat ket noi luc ky: hop thoai bao loi, ly do van con, co mang lai thi ky duoc', async ({ page }) => {
  const { account, profileId, bookingCode } = await setUp();
  declareAllergies(profileId);
  await openVisit(page, account);
  await addDrug(page, 'augmentin', /Augmentin/);
  await fillDrug(page, 'Augmentin 500 mg/125 mg', '1', '2', '5');
  await region(page, 'Đơn thuốc').getByRole('button', { name: 'Lưu đơn nháp' }).click();
  await diagnose(page, 'J06.9');
  await region(page, 'Kết thúc ca khám').getByRole('button', { name: 'Ký bệnh án' }).click();
  const dialog = page.getByRole('alertdialog');
  await dialog.getByLabel('Lý do vẫn kê').fill('Da test lay da');

  await page.context().setOffline(true);
  await dialog.getByRole('button', { name: 'Ký bệnh án' }).click();
  await expect(dialog.getByRole('alert')).toContainText(NOT_SENT);
  await expect(dialog.getByLabel('Lý do vẫn kê')).toHaveValue('Da test lay da');
  expect(visitOf(bookingCode).signed).toBe(false);
  await page.context().setOffline(false);
  await dialog.getByRole('button', { name: 'Ký bệnh án' }).click();
  await expect(page.getByText('Bệnh án đã ký lúc')).toBeVisible();
  expect(prescriptionsOf(profileId)).toMatchObject([{ status: 'ACTIVE', override: 'Da test lay da' }]);
});

test('roi trang khi con phan chua luu thi hoi truoc: lien ket, ten phong kham, dang xuat, tai lai', async ({ page }) => {
  test.slow();
  const { account } = await setUp();
  await openVisit(page, account);
  const dialog = page.getByRole('alertdialog');
  const queue = page.getByRole('link', { name: 'Hàng đợi' }).filter({ visible: true });
  const notes = field(page, 'Triệu chứng cơ năng');
  await notes.fill('Ghi chu dai');

  for (const leave of [
    queue,
    page.getByRole('link', { name: 'Smart Clinic' }).filter({ visible: true }),
    page.getByRole('button', { name: 'Đăng xuất' }).filter({ visible: true }),
  ]) {
    await leave.click();
    await expect(dialog).toContainText('Còn phần chưa lưu');
    await dialog.getByRole('button', { name: 'Ở lại' }).click();
    await expect(dialog).toHaveCount(0);
    await expect(page).toHaveURL(/\/doctor\/encounters\//);
    await expect(notes).toHaveValue('Ghi chu dai');
  }

  const asked: string[] = [];
  page.on('dialog', async (native) => {
    asked.push(native.type());
    await native.accept();
  });
  await page.reload();
  expect(asked).toEqual(['beforeunload']);
  await expect(notes).toHaveValue('');

  await notes.fill('Da luu');
  await region(page, 'Khám và chẩn đoán').getByRole('button', { name: 'Lưu chẩn đoán' }).click();
  await expect(region(page, 'Khám và chẩn đoán')).toContainText('Đã lưu.');
  await queue.click();
  await expect(page).toHaveURL(/\/doctor$/);
  await page.getByRole('link', { name: /Mở ca khám/ }).filter({ visible: true }).first().click();
  await expect(notes).toHaveValue('Da luu');

  await notes.fill('Bo di');
  await queue.click();
  await dialog.getByRole('button', { name: 'Rời trang' }).click();
  await expect(page).toHaveURL(/\/doctor$/);
  await page.getByRole('link', { name: /Mở ca khám/ }).filter({ visible: true }).first().click();
  await expect(notes).toHaveValue('Da luu');

  await notes.fill('Bo di');
  await page.getByRole('button', { name: 'Đăng xuất' }).filter({ visible: true }).click();
  await dialog.getByRole('button', { name: 'Rời trang' }).click();
  await expect(page).toHaveURL(/\/login/);
  expect(asked).toEqual(['beforeunload']);
});
