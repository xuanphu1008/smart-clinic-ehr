import { expect, test, type Page } from '@playwright/test';
import { type Account, createPatient, staff, STAFF } from './support/local-stack';

const field = (page: Page, label: string) => page.getByLabel(label).filter({ visible: true });
const nav = (page: Page) => page.getByRole('navigation', { name: 'Điều hướng' });
const navLink = (page: Page, name: string) => nav(page).getByRole('link', { name, exact: true });

test.describe.configure({ mode: 'serial' });

async function login(page: Page, { email, password }: Account, home: string) {
  await page.goto('/login');
  await field(page, 'Email').fill(email);
  await field(page, 'Mật khẩu').fill(password);
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await expect(page).toHaveURL(home);
}

async function visit(page: Page, name: string, url: string) {
  await navLink(page, name).click();
  await expect(page).toHaveURL(url);
  await expect(navLink(page, name)).toHaveAttribute('aria-current', 'page');
  await expect(nav(page).locator('[aria-current="page"]')).toHaveCount(1);
}

test('benh nhan di giua Gia dinh va Lich kham', async ({ page }) => {
  await login(page, await createPatient(), '/patient');
  await expect(navLink(page, 'Gia đình')).toHaveAttribute('aria-current', 'page');
  await visit(page, 'Lịch khám', '/patient/appointments');
  await visit(page, 'Gia đình', '/patient');
});

test('le tan di qua ba man, phong cho khong co phan dau', async ({ page }) => {
  await login(page, await staff('receptionist'), '/reception');
  await expect(navLink(page, 'Điều phối')).toHaveAttribute('aria-current', 'page');
  await visit(page, 'Đặt lịch hộ', '/reception/book');

  await navLink(page, 'Phòng chờ').click();
  await expect(page).toHaveURL('/reception/waiting-room');
  await expect(page.getByRole('heading', { name: 'Màn hình phòng chờ' })).toBeVisible();
  await expect(page.getByText(STAFF.receptionist.fullName)).not.toBeVisible();
  await expect(page.getByRole('button', { name: 'Đăng xuất' })).not.toBeVisible();

  await page.getByRole('link', { name: 'Điều phối', exact: true }).filter({ visible: true }).click();
  await expect(page).toHaveURL('/reception');
  await expect(navLink(page, 'Điều phối')).toHaveAttribute('aria-current', 'page');
});

test('quan tri di qua ba muc roi ve trang chinh', async ({ page }) => {
  await login(page, await staff('admin'), '/admin');
  await visit(page, 'Nhân viên', '/admin/staff');
  await visit(page, 'Bác sĩ', '/admin/doctors');
  await visit(page, 'Yêu cầu xóa', '/admin/account-requests');
  await page.getByRole('banner').getByRole('link', { name: 'Smart Clinic' }).click();
  await expect(page).toHaveURL('/admin');
});

test('nen doi theo che do sang toi cua may', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/login');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(244, 247, 246)');
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(15, 22, 21)');
});
