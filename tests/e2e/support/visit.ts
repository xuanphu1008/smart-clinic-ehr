import { expect } from '@playwright/test';
import { type Database, fetchVisitResult, uploadLabFile } from '@smart-clinic/shared';
import { createClient } from '@supabase/supabase-js';
import { createDoctorProfile, doctorIdFor, insertTodayAppointment, randomCode } from './doctor';
import { type Account, createDoctorAccount, createPatient, localStack, readDatabase } from './local-stack';

export async function apiClient(account: Account) {
  const { apiUrl, publishableKey } = localStack();
  const client = createClient<Database>(apiUrl, publishableKey, { auth: { persistSession: false } });
  const { error } = await client.auth.signInWithPassword(account);
  expect(error).toBeNull();
  return client;
}

export async function signedVisit() {
  const doctorName = `Bac Si Don ${randomCode()}`;
  const doctorAccount = await createDoctorAccount(doctorName);
  createDoctorProfile(doctorAccount.email);
  const patient = await createPatient();
  const profileId: string = readDatabase(
    `select id from public.family_profiles where owner_user_id = '${patient.id}'`,
  )[0].id;
  const bookingCode = insertTodayAppointment(profileId, doctorIdFor(doctorAccount.email), 'CHECKED_IN');
  const appointmentId: string = readDatabase(
    `select id from public.appointments where booking_code = '${bookingCode}'`,
  )[0].id;

  const doctor = await apiClient(doctorAccount);
  const run = async (call: PromiseLike<{ data: unknown; error: { message: string } | null }>) => {
    const { data, error } = await call;
    expect(error).toBeNull();
    return data;
  };
  await run(doctor.rpc('call_patient', { p_id: appointmentId }));
  await run(doctor.rpc('save_diagnosis', { p_appointment_id: appointmentId, p_icd10_code: 'I10' }));
  const { data: tests } = await doctor.from('lab_test_catalog').select('id, metrics_template').eq('code', 'GLU');
  const orderId = String(
    await run(
      doctor.rpc('order_lab_tests', { p_appointment_id: appointmentId, p_lab_test_ids: tests!.map(({ id }) => id) }),
    ),
  );
  const file = new Blob(['%PDF-1.4 ket qua'], { type: 'application/pdf' });
  const attachment = await uploadLabFile(doctor, profileId, orderId, file);
  const metrics = (tests![0]!.metrics_template as { code: string }[]).map((metric) => ({ ...metric, value: 7.2 }));
  await run(doctor.rpc('record_lab_result', { p_order_id: orderId, p_metrics: metrics, p_attachment_path: attachment }));
  await run(doctor.rpc('call_patient', { p_id: appointmentId }));
  const { data: drug } = await doctor.from('drugs').select('id').eq('brand_name', 'Norvasc').single();
  await run(
    doctor.rpc('save_prescription_draft', {
      p_appointment_id: appointmentId,
      p_items: [
        {
          drug_id: drug!.id,
          dose_quantity: 1,
          dose_unit: 'μg',
          time_slots: ['08:00'],
          duration_days: 5,
          notes: 'Giảm 2 → 1 khi hết đau, chẹn β',
        },
      ],
    }),
  );
  await run(doctor.rpc('sign_encounter', { p_appointment_id: appointmentId }));
  const visit = await fetchVisitResult(await apiClient(patient), appointmentId);
  return {
    doctor,
    doctorAccount,
    doctorName,
    patient,
    profileId,
    appointmentId,
    attachment,
    prescription: visit!.prescription!,
  };
}
