import { expect, test, type Page } from '@playwright/test';
import { exportPrescription, fetchMedicalTimeline, fetchVisitResult, openLabFile } from '@smart-clinic/shared';
import jsQR from 'jsqr';
import { extractImages, extractText, getDocumentProxy } from 'unpdf';
import { login } from './support/doctor';
import { createPatient, PATIENT_NAME, readDatabase, staff } from './support/local-stack';
import { apiClient, signedVisit } from './support/visit';

test('ký xong bệnh nhân đọc được kết quả, đơn thuốc và mở được tệp xét nghiệm', async () => {
  const { doctor, patient, profileId, appointmentId, attachment } = await signedVisit();
  const owner = await apiClient(patient);

  const visit = await fetchVisitResult(owner, appointmentId);
  expect(visit?.record.icd10_code).toBe('I10');
  expect(visit?.lab_orders).toHaveLength(1);
  const prescription = visit!.prescription!;
  const timeline = await fetchMedicalTimeline(owner, profileId);
  expect(timeline?.visits.map(({ appointment_id }) => appointment_id)).toEqual([appointmentId]);
  expect(timeline?.current_medications).toHaveLength(1);
  const document = await exportPrescription(owner, prescription.id);
  expect(document.prescription).toEqual(prescription);
  expect(await exportPrescription(doctor, prescription.id)).toEqual(document);

  const files = owner.storage.from('medical-files');
  expect((await files.createSignedUrl(attachment, 60)).data).toBeNull();
  const url = await openLabFile(owner, visit!.lab_orders[0]!.id);
  expect(await (await fetch(url!)).text()).toBe('%PDF-1.4 ket qua');
});

test('người ngoài, lễ tân, quản trị viên không đọc được kết quả và tệp', async () => {
  const { profileId, appointmentId, attachment } = await signedVisit();
  for (const account of [await createPatient(), await staff('receptionist'), await staff('admin')]) {
    const client = await apiClient(account);
    expect(await fetchVisitResult(client, appointmentId)).toBeNull();
    expect(await fetchMedicalTimeline(client, profileId)).toBeNull();
    expect(await openLabFile(client, attachment.split('/')[2]!)).toBeNull();
    expect((await client.storage.from('medical-files').createSignedUrl(attachment, 60)).data).toBeNull();
  }
});

const region = (page: Page, name: string) => page.getByRole('region', { name, exact: true }).filter({ visible: true });
const expectNoSideScroll = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
const exportsOf = (prescriptionId: string): number =>
  readDatabase(
    `select count(*)::int as n from public.audit_logs where action = 'EXPORT' and entity_id = '${prescriptionId}'`,
  )[0].n;
const readPdf = async (body: Buffer) => {
  const pdf = await getDocumentProxy(new Uint8Array(body));
  const { text } = await extractText(pdf, { mergePages: true });
  const [image] = await extractImages(pdf, 1);
  const qr = jsQR(new Uint8ClampedArray(image!.data), image!.width, image!.height);
  return { text: text.normalize('NFC').replace(/\s+/g, ' '), qr: qr?.data };
};
const pdfPath = (id: string) => `/patient/prescriptions/${id}`;

test('bệnh nhân đi từ phiếu khám tới kết quả, mở tệp xét nghiệm và đơn PDF', async ({ page }) => {
  const { patient, appointmentId, prescription, doctorName } = await signedVisit();
  await login(page, patient, '/patient');
  await page.goto(`/patient/appointments/${appointmentId}`);
  await page.getByRole('link', { name: 'Xem kết quả khám' }).click();
  await expect(page.getByRole('heading', { name: 'Kết quả khám' })).toBeVisible();
  await expect(page.getByText(doctorName).filter({ visible: true })).toBeVisible();
  await expect(region(page, 'Chẩn đoán và lời dặn')).toContainText('I10');
  await expect(region(page, 'Đơn thuốc')).toContainText(prescription.items[0]!.drug_name);
  await expect(region(page, 'Đơn thuốc')).toContainText('Mỗi lần 1 μg, lúc 08:00');
  await expect(region(page, 'Xét nghiệm')).toContainText('7,2 mmol/L');
  await expect(region(page, 'Xét nghiệm')).toContainText('Cao');
  await expect(region(page, 'Xét nghiệm')).toContainText('Tham chiếu 3,9–6,1');

  const labLink = region(page, 'Xét nghiệm').getByRole('link', { name: /Mở tệp kết quả/ });
  const file = await page.request.get((await labLink.getAttribute('href'))!);
  expect(await file.text()).toBe('%PDF-1.4 ket qua');

  const pdfLink = page.getByRole('link', { name: /dạng PDF/ });
  await expect(pdfLink).toHaveAttribute('href', pdfPath(prescription.id));
  const pdf = await page.request.get(pdfPath(prescription.id));
  expect(pdf.status()).toBe(200);
  expect(pdf.headers()['content-type']).toBe('application/pdf');
  expect(pdf.headers()['cache-control']).toBe('private, no-store');
  const { text, qr } = await readPdf(await pdf.body());
  for (const line of [
    PATIENT_NAME,
    'Năm sinh 1990',
    'I10 – ',
    `Mã đơn: ${prescription.prescription_code}`,
    prescription.items[0]!.drug_name,
    'Mỗi lần 1 μg, lúc 08:00 · Không liên quan bữa ăn · 5 ngày',
    'Giảm 2 → 1 khi hết đau, chẹn β',
    '5 μg',
    doctorName,
  ])
    expect(text).toContain(line);
  expect(qr).toBe(`http://localhost:3000/verify#${prescription.prescription_code}.${prescription.verify_token}`);
  expect(exportsOf(prescription.id)).toBe(1);
});

test('từ hồ sơ mở được thuốc đang dùng và các lần khám, vừa màn hình điện thoại', async ({ page }) => {
  const { patient, profileId, appointmentId, prescription } = await signedVisit();
  await page.setViewportSize({ width: 375, height: 812 });
  await login(page, patient, '/patient');
  await page.goto(`/patient/profiles/${profileId}`);
  await page.getByRole('link', { name: 'Kết quả khám và thuốc' }).click();
  await expect(region(page, 'Thuốc đang dùng')).toContainText(prescription.items[0]!.drug_name);
  await expectNoSideScroll(page);
  await page.getByRole('link', { name: /Tăng huyết áp/ }).click();
  await expect(page).toHaveURL(`/patient/appointments/${appointmentId}/result`);
  await expect(page.getByRole('heading', { name: 'Kết quả khám', exact: true })).toBeVisible();
  await expectNoSideScroll(page);
});

test('liên kết chia sẻ hiện thuốc trong đơn và nói rõ có thể chưa đủ', async ({ page }) => {
  const { patient, profileId, prescription } = await signedVisit();
  const client = await apiClient(patient);
  const { data, error } = await client.rpc('create_share_link', { p_profile_id: profileId, p_duration_minutes: 30 });
  expect(error).toBeNull();
  await page.goto(`/share#${data![0]!.token}`);
  await page.getByRole('button', { name: 'Xem hồ sơ', exact: true }).click();
  await expect(page.getByText(prescription.items[0]!.drug_name, { exact: true })).toBeVisible();
  await expect(page.getByText('Chỉ gồm thuốc trong đơn của phòng khám, có thể chưa đủ.')).toBeVisible();
});

test('đơn bị hủy: bệnh nhân thấy lý do, không mở được PDF, trang tra cứu báo đã hủy', async ({ page }) => {
  const { doctor, patient, appointmentId, prescription } = await signedVisit();
  const lookupPath = `/verify#${prescription.prescription_code}.${prescription.verify_token}`;
  const webRequests: string[] = [];
  page.on('request', (request) => webRequests.push(`${request.url()} ${request.postData() ?? ''}`));

  await page.goto(lookupPath);
  await page.getByRole('button', { name: 'Kiểm tra đơn' }).click();
  await expect(region(page, 'Tình trạng đơn')).toContainText('Còn hiệu lực');
  await expect(region(page, 'Tình trạng đơn')).toContainText('N.T.N. · sinh năm 1990');
  await expect(region(page, 'Thuốc trong đơn')).toContainText('5 μg');
  await expect(page.getByText('I10')).toHaveCount(0);
  const carriers = webRequests.filter((request) => request.includes(prescription.verify_token));
  expect(carriers.map((request) => new URL(request.split(' ')[0]!).pathname)).toEqual([
    '/functions/v1/verify-prescription',
  ]);

  const { error } = await doctor.rpc('cancel_prescription', {
    p_prescription_id: prescription.id,
    p_reason: 'Kê nhầm liều',
  });
  expect(error).toBeNull();
  await page.reload();
  await page.getByRole('button', { name: 'Kiểm tra đơn' }).click();
  await expect(region(page, 'Tình trạng đơn')).toContainText('Đã hủy');
  await expect(page.getByText('Kê nhầm liều')).toHaveCount(0);

  await login(page, patient, '/patient');
  await page.goto(`/patient/appointments/${appointmentId}/result`);
  await expect(region(page, 'Đơn thuốc')).toContainText('Lý do hủy: Kê nhầm liều');
  await expect(page.getByRole('link', { name: /dạng PDF/ })).toHaveCount(0);
  const pdf = await page.request.get(pdfPath(prescription.id));
  expect(pdf.status()).toBe(409);
  expect(await pdf.text()).toBe('Đơn thuốc này đã bị hủy nên không mở được.');
});

test('người khác gõ thẳng đường dẫn thì không xem được kết quả và đơn', async ({ page }) => {
  const { appointmentId, prescription, profileId } = await signedVisit();
  await login(page, await createPatient(), '/patient');
  for (const path of [`/patient/appointments/${appointmentId}/result`, `/patient/profiles/${profileId}/history`]) {
    await page.goto(path);
    await expect(page.getByText('Không tìm thấy').filter({ visible: true }).first()).toBeVisible();
  }
  expect((await page.request.get(pdfPath(prescription.id))).status()).toBe(404);
  expect((await page.request.get(pdfPath('khong-phai-ma'))).status()).toBe(404);
  await page.context().clearCookies();
  const anonymous = await page.request.get(pdfPath(prescription.id), { maxRedirects: 0 });
  expect(anonymous.status()).toBe(307);
  expect(anonymous.headers()['location']).toBe('/auth/end');
  await login(page, await staff('receptionist'), '/reception');
  const receptionist = await page.request.get(pdfPath(prescription.id), { maxRedirects: 0 });
  expect(receptionist.status()).toBe(307);
  expect(receptionist.headers()['location']).toBe('/reception');
  expect(exportsOf(prescription.id)).toBe(0);
});

test('bác sĩ đã ký mở được đơn PDF từ ca khám', async ({ page }) => {
  const { doctorAccount, appointmentId, prescription } = await signedVisit();
  await login(page, doctorAccount, '/doctor');
  await page.goto(`/doctor/encounters/${appointmentId}`);
  const href = await region(page, 'Đơn thuốc').getByRole('link', { name: /dạng PDF/ }).getAttribute('href');
  expect(href).toBe(`/doctor/prescriptions/${prescription.id}`);
  const pdf = await page.request.get(href!);
  expect(pdf.headers()['content-type']).toBe('application/pdf');
});

test('mã tra cứu sai dạng thì báo ngay, không gọi function', async ({ page }) => {
  let calls = 0;
  page.on('request', (request) => {
    if (request.url().includes('/functions/v1/')) calls += 1;
  });
  for (const hash of ['', 'RX0123456789', 'RX0123456789.ngan']) {
    await page.goto('about:blank');
    await page.goto(`/verify#${hash}`);
    await expect(page.getByRole('alert').filter({ hasText: 'Không tra cứu được đơn này' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Kiểm tra đơn' })).toHaveCount(0);
  }
  expect(calls).toBe(0);
});
