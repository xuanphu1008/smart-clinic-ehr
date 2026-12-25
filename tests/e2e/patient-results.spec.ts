import { expect, test } from '@playwright/test';
import { exportPrescription, fetchMedicalTimeline, fetchVisitResult, signLabFileUrl } from '@smart-clinic/shared';
import { createPatient, staff } from './support/local-stack';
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

  const url = await signLabFileUrl(owner, attachment);
  expect(await (await fetch(url!)).text()).toBe('%PDF-1.4 ket qua');
});

test('người ngoài, lễ tân, quản trị viên không đọc được kết quả và tệp', async () => {
  const { profileId, appointmentId, attachment } = await signedVisit();
  for (const account of [await createPatient(), await staff('receptionist'), await staff('admin')]) {
    const client = await apiClient(account);
    expect(await fetchVisitResult(client, appointmentId)).toBeNull();
    expect(await fetchMedicalTimeline(client, profileId)).toBeNull();
    expect(await signLabFileUrl(client, attachment)).toBeNull();
  }
});
