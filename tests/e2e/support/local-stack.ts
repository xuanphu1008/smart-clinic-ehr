import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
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
  const { API_URL, PUBLISHABLE_KEY, SECRET_KEY } = values;
  if (!API_URL || !PUBLISHABLE_KEY || !SECRET_KEY) {
    throw new Error('Supabase cục bộ chưa chạy. Chạy "npm run db:start" trước.');
  }
  if (!['127.0.0.1', 'localhost'].includes(new URL(API_URL).hostname)) {
    throw new Error('Kiểm thử đầu-cuối chỉ chạy trên Supabase cục bộ.');
  }
  return { apiUrl: API_URL, publishableKey: PUBLISHABLE_KEY, secretKey: SECRET_KEY };
}

let stack: ReturnType<typeof readStack> | undefined;

export function localStack() {
  return (stack ??= readStack());
}

async function adminRequest(method: string, pathname: string, body: object) {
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

function randomPassword() {
  return randomBytes(18).toString('base64url');
}

export async function createPatient(): Promise<Account & { id: string }> {
  const email = `patient-${randomBytes(8).toString('hex')}@test.local`;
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
      policy_version: '2026-12',
    },
  });
  return { email, password, id };
}

let staffLoaded = false;

export async function staff(role: StaffRole): Promise<Account> {
  if (!staffLoaded) {
    localStack();
    supabase('db', 'query', '--file', path.join(REPO_ROOT, 'tests/e2e/fixtures/staff.sql'));
    staffLoaded = true;
  }
  const password = randomPassword();
  await adminRequest('PUT', `/auth/v1/admin/users/${STAFF[role].id}`, { password });
  return { email: STAFF[role].email, password };
}

export async function setActive(id: string, isActive: boolean) {
  const rows = await adminRequest('PATCH', `/rest/v1/users?id=eq.${id}`, { is_active: isActive });
  if (rows.length !== 1) {
    throw new Error(`setActive: ${rows.length} dòng thay đổi`);
  }
}
