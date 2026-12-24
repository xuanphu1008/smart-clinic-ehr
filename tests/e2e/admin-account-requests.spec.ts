import { expect, test, type Page } from '@playwright/test';
import {
  type Account,
  createDoctorAccount,
  createPatient,
  readDatabase,
  staff,
  writeDatabase,
} from './support/local-stack';

const LOCKED = 'Tài khoản đã bị khóa. Vui lòng liên hệ phòng khám.';

test.describe.configure({ mode: 'serial' });

async function login(page: Page, { email, password }: Account, home: string) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Mật khẩu').fill(password);
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await expect(page).toHaveURL(home);
}

async function patientWithRequest() {
  const patient = await createPatient();
  writeDatabase(`insert into public.account_deletion_requests (user_id) values ('${patient.id}')`);
  return patient;
}

async function openCompleteDialog(page: Page, email: string) {
  await login(page, await staff('admin'), '/admin');
  await page.getByRole('link', { name: 'Yêu cầu xóa tài khoản' }).click();
  const row = page.getByRole('listitem').filter({ hasText: email });
  await row.getByRole('button', { name: /^Hoàn tất yêu cầu của/ }).click();
  return { row, dialog: page.getByRole('alertdialog') };
}

function stateOf(userId: string): { is_active: boolean; status: string } {
  return readDatabase(
    `select u.is_active, r.status from public.users u
     join public.account_deletion_requests r on r.user_id = u.id
     where u.id = '${userId}'`,
  )[0];
}

test('quản trị viên hoàn tất yêu cầu thì tài khoản bị khóa', async ({ page, browser }) => {
  const patient = await patientWithRequest();
  const { row, dialog } = await openCompleteDialog(page, patient.email);
  await dialog.getByRole('button', { name: 'Khóa tài khoản' }).click();

  await expect(row).toHaveCount(0);
  await expect(dialog).toHaveCount(0);
  expect(stateOf(patient.id)).toEqual({ is_active: false, status: 'COMPLETED' });

  const context = await browser.newContext();
  const patientPage = await context.newPage();
  await patientPage.goto('/login');
  await patientPage.getByLabel('Email').fill(patient.email);
  await patientPage.getByLabel('Mật khẩu').fill(patient.password);
  await patientPage.getByRole('button', { name: 'Đăng nhập' }).click();
  await expect(patientPage.getByText(LOCKED)).toBeVisible();
  await context.close();
});

test('đang có lần khám chưa xong thì báo lỗi và tài khoản vẫn hoạt động', async ({ page }) => {
  const patient = await patientWithRequest();
  const doctor = await createDoctorAccount('Bác Sĩ Xóa Tài Khoản');
  writeDatabase(
    `insert into public.doctors (user_id, specialty_id) values ('${doctor.id}', (select id from public.specialties order by code limit 1))`,
  );
  writeDatabase(
    `insert into public.appointments (booking_code, profile_id, doctor_id, appointment_date, slot_start_time, slot_end_time, status)
     values (
       '${patient.id.slice(0, 8).toUpperCase()}',
       (select id from public.family_profiles where owner_user_id = '${patient.id}' and relationship = 'self'),
       (select id from public.doctors where user_id = '${doctor.id}'),
       (now() at time zone 'Asia/Ho_Chi_Minh')::date - 1, '09:00', '09:30', 'CHECKED_IN'
     )`,
  );

  const { dialog } = await openCompleteDialog(page, patient.email);
  await dialog.getByRole('button', { name: 'Khóa tài khoản' }).click();

  await expect(dialog.getByRole('alert')).toHaveText(
    'Người này đang có lần khám chưa xong. Hoàn tất hoặc hủy lần khám đó rồi thử lại.',
  );
  expect(stateOf(patient.id)).toEqual({ is_active: true, status: 'PENDING' });
});

test('yêu cầu được rút trong lúc trang đang mở thì không khóa tài khoản', async ({ page }) => {
  const patient = await patientWithRequest();
  const { dialog } = await openCompleteDialog(page, patient.email);
  writeDatabase(
    `update public.account_deletion_requests
     set status = 'CANCELLED', resolved_at = now(), resolved_by = user_id
     where user_id = '${patient.id}'`,
  );
  await dialog.getByRole('button', { name: 'Khóa tài khoản' }).click();

  await expect(dialog.getByRole('alert')).toHaveText('Yêu cầu này không còn chờ xử lý.');
  expect(stateOf(patient.id)).toEqual({ is_active: true, status: 'CANCELLED' });
});

test('lễ tân gõ thẳng đường dẫn thì về cổng của mình', async ({ page }) => {
  await login(page, await staff('receptionist'), '/reception');
  await page.goto('/admin/account-requests');
  await expect(page).toHaveURL('/reception');
});
