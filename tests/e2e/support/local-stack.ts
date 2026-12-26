import { execFileSync } from 'node:child_process';
import { randomBytes, randomUUID } from 'node:crypto';
import path from 'node:path';

export type StaffRole = 'receptionist' | 'doctor' | 'admin';
export type Account = { email: string; password: string };

export const REPO_ROOT = path.resolve(__dirname, '../../..');
export const PATIENT_NAME = 'Nguyễn Thử Nghiệm';
export const STAFF: Record<StaffRole, { id: string; email: string; fullName: string }> = {
  receptionist: {
    id: 'e2e00000-0000-4000-8000-000000000001',
    email: 'e2e-receptionist@test.local',
    fullName: 'Lễ Tân Thử Nghiệm',
  },
  doctor: {
    id: 'e2e00000-0000-4000-8000-000000000002',
    email: 'e2e-doctor@test.local',
    fullName: 'Bác Sĩ Thử Nghiệm',
  },
  admin: {
    id: 'e2e00000-0000-4000-8000-000000000003',
    email: 'e2e-admin@test.local',
    fullName: 'Quản Trị Thử Nghiệm',
  },
};

function supabase(...args: string[]): string {
  return execFileSync(
    process.execPath,
    [path.join(REPO_ROOT, 'node_modules/supabase/dist/supabase.js'), ...args],
    { cwd: REPO_ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
  );
}

function readStack() {
  const values = Object.fromEntries(
    [...supabase('status', '-o', 'env').matchAll(/^(\w+)="?(.*?)"?\r?$/gm)].map(([, key, value]) => [key, value]),
  );
  const { API_URL, PUBLISHABLE_KEY, SECRET_KEY, MAILPIT_URL } = values;
  if (!API_URL || !PUBLISHABLE_KEY || !SECRET_KEY || !MAILPIT_URL) {
    throw new Error('Supabase cục bộ chưa chạy. Chạy "npm run db:start" trước.');
  }
  if (!['127.0.0.1', 'localhost'].includes(new URL(API_URL).hostname)) {
    throw new Error('Kiểm thử đầu-cuối chỉ chạy trên Supabase cục bộ.');
  }
  return { apiUrl: API_URL, publishableKey: PUBLISHABLE_KEY, secretKey: SECRET_KEY, mailpitUrl: MAILPIT_URL };
}

let stack: ReturnType<typeof readStack> | undefined;

export function localStack() {
  return (stack ??= readStack());
}

export async function adminRequest(method: string, pathname: string, body?: object) {
  const { apiUrl, secretKey } = localStack();
  const response = await fetch(`${apiUrl}${pathname}`, {
    method,
    headers: { apikey: secretKey, 'content-type': 'application/json', prefer: 'return=representation' },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    throw new Error(`${method} ${pathname}: HTTP ${response.status}`);
  }
  return response.json();
}

export function randomEmail() {
  return `patient-${randomBytes(8).toString('hex')}@test.local`;
}

export function randomPassword() {
  return randomBytes(18).toString('base64url');
}

export async function createPatient(
  details: { full_name?: string; date_of_birth?: string } = {},
): Promise<Account & { id: string }> {
  const email = randomEmail();
  const password = randomPassword();
  const { id } = await adminRequest('POST', '/auth/v1/admin/users', {
    email,
    password,
    email_confirm: true,
    user_metadata: {
      full_name: PATIENT_NAME,
      date_of_birth: '1990-01-01',
      gender: 'MALE',
      consent_health_data: true,
      policy_version: '2026-12.6',
      ...details,
    },
  });
  return { email, password, id };
}

export async function createDoctorAccount(fullName: string): Promise<Account & { id: string }> {
  localStack();
  const id = randomUUID();
  const email = randomEmail();
  const password = randomPassword();
  supabase(
    'db',
    'query',
    `insert into auth.users (
       instance_id, id, aud, role, email, email_confirmed_at,
       raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
       confirmation_token, recovery_token, email_change, email_change_token_new
     )
     values (
       '00000000-0000-0000-0000-000000000000', '${id}', 'authenticated', 'authenticated', '${email}', now(),
       jsonb_build_object('provider', 'email', 'providers', jsonb_build_array('email'), 'app_role', 'doctor', 'full_name', '${fullName}'),
       '{}', now(), now(), '', '', '', ''
     )`,
  );
  await adminRequest('PUT', `/auth/v1/admin/users/${id}`, { password });
  return { email, password, id };
}

function runFixture(name: string) {
  localStack();
  supabase('db', 'query', '--file', path.join(REPO_ROOT, 'tests/e2e/fixtures', name));
}

export function expireShareDenials() {
  runFixture('expire-share-denials.sql');
}

export function writeDatabase(sql: string) {
  localStack();
  supabase('db', 'query', sql);
}

export function readDatabase(sql: string) {
  localStack();
  const output = JSON.parse(supabase('db', 'query', '--read-only', '-o', 'json', sql));
  return output.rows ?? output;
}

let staffLoaded = false;
const staffWithPassword = new Set<StaffRole>();

export async function staff(role: StaffRole): Promise<Account> {
  if (!staffLoaded) {
    runFixture('staff.sql');
    staffLoaded = true;
  }
  const password = process.env.STAFF_TEST_PASSWORD!;
  if (!staffWithPassword.has(role)) {
    await adminRequest('PUT', `/auth/v1/admin/users/${STAFF[role].id}`, { password });
    staffWithPassword.add(role);
  }
  return { email: STAFF[role].email, password };
}

export async function setActive(id: string, isActive: boolean) {
  const rows = await adminRequest('PATCH', `/rest/v1/users?id=eq.${id}`, { is_active: isActive });
  if (rows.length !== 1) {
    throw new Error(`setActive: ${rows.length} dòng thay đổi`);
  }
}

export async function findAccount(email: string) {
  const users = await adminRequest('GET', `/rest/v1/users?select=id,phone&email=eq.${email}`);
  const ids = users.map(({ id }: { id: string }) => id).join(',');
  return {
    users,
    profiles: await adminRequest(
      'GET',
      `/rest/v1/family_profiles?select=full_name,date_of_birth,gender,relationship,phone&owner_user_id=in.(${ids})`,
    ),
    consents: await adminRequest('GET', `/rest/v1/user_consents?select=purpose,policy_version&user_id=in.(${ids})`),
  };
}

async function mailpit(pathname: string) {
  const response = await fetch(`${localStack().mailpitUrl}${pathname}`);
  if (!response.ok) {
    throw new Error(`Mailpit: HTTP ${response.status}`);
  }
  return response.json();
}

export async function emailsTo(email: string): Promise<{ ID: string; Subject: string }[]> {
  return (await mailpit(`/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`)).messages;
}

export async function emailHtml(id: string): Promise<string> {
  return (await mailpit(`/api/v1/message/${id}`)).HTML;
}

async function authRequest(pathname: string, body: object) {
  const { apiUrl, publishableKey } = localStack();
  return fetch(`${apiUrl}/auth/v1${pathname}`, {
    method: 'POST',
    headers: { apikey: publishableKey, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
}

export async function signUpDirect({ email, password }: Account) {
  const response = await authRequest('/signup', {
    email,
    password,
    data: {
      full_name: 'Người Đăng Ký Trước',
      date_of_birth: '1990-01-01',
      gender: 'MALE',
      consent_health_data: true,
      policy_version: '2026-12.6',
    },
  });
  if (!response.ok) {
    throw new Error(`signup: HTTP ${response.status}`);
  }
}

export async function refreshTokenOf({ email, password }: Account): Promise<string> {
  const response = await authRequest('/token?grant_type=password', { email, password });
  if (!response.ok) {
    throw new Error(`token: HTTP ${response.status}`);
  }
  return (await response.json()).refresh_token;
}

export async function refreshStatus(refreshToken: string): Promise<number> {
  return (await authRequest('/token?grant_type=refresh_token', { refresh_token: refreshToken })).status;
}

export async function linkInEmail(email: string, subject: string): Promise<string> {
  let id: string | undefined;
  await waitUntil(async () => {
    id = (await emailsTo(email)).find((message) => message.Subject === subject)?.ID;
    return id !== undefined;
  });
  const href = (await emailHtml(id!)).match(/href="([^"]+)"/)?.[1]?.replaceAll('&amp;', '&');
  if (!href?.startsWith('http://localhost:3000/auth/confirm?token_hash=')) {
    throw new Error('Thư không có liên kết xác nhận');
  }
  return href;
}

async function waitUntil(check: () => Promise<boolean>) {
  for (let attempt = 0; attempt < 50; attempt++) {
    if (await check()) return;
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error('Không thấy thư trong Mailpit');
}
