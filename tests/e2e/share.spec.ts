import { createHmac, randomBytes } from 'node:crypto';
import { expect, test, type APIRequestContext } from '@playwright/test';
import { createPatient, localStack, PATIENT_NAME, readDatabase } from './support/local-stack';

const INVALID = { error: 'SHARE_LINK_INVALID' };
const RATE_LIMITED = { error: 'SHARE_RATE_LIMITED' };
const INVALID_REQUEST = { error: 'INVALID_REQUEST' };

const functionUrl = () => `${localStack().apiUrl}/functions/v1/view-shared-profile`;
const randomToken = () => randomBytes(32).toString('base64url');
const randomAddress = () => `2001:db8:${randomBytes(12).toString('hex').match(/.{4}/g)!.join(':')}`;

async function view(
  request: APIRequestContext,
  data: string | Buffer | object,
  { address = randomAddress(), headers = {} }: { address?: string; headers?: Record<string, string> } = {},
) {
  const response = await request.post(functionUrl(), {
    headers: {
      apikey: localStack().publishableKey,
      'content-type': 'application/json',
      origin: 'https://example.com',
      'x-forwarded-for': address,
      ...headers,
    },
    data,
  });
  expect(response.headers()['cache-control']).toBe('no-store');
  expect(response.headers()['access-control-allow-origin']).toBe('*');
  expect(response.headers()['access-control-allow-credentials']).toBeUndefined();
  return response;
}

async function signIn(request: APIRequestContext) {
  const { apiUrl, publishableKey } = localStack();
  const { email, password } = await createPatient();
  const session = await request.post(`${apiUrl}/auth/v1/token?grant_type=password`, {
    headers: { apikey: publishableKey },
    data: { email, password },
  });
  expect(session.status()).toBe(200);
  const headers = { apikey: publishableKey, authorization: `Bearer ${(await session.json()).access_token}` };

  const rpc = async (name: string, data: object) => {
    const response = await request.post(`${apiUrl}/rest/v1/rpc/${name}`, { headers, data });
    expect(response.ok(), name).toBe(true);
    return response.status() === 204 ? null : response.json();
  };
  const select = async (query: string) => {
    const response = await request.get(`${apiUrl}/rest/v1/${query}`, { headers });
    expect(response.ok()).toBe(true);
    return response.json();
  };
  const [profile] = await select('family_profiles?select=id');
  return { rpc, select, profileId: profile.id as string };
}

async function shareProfile(request: APIRequestContext) {
  const patient = await signIn(request);
  await patient.rpc('save_profile_allergy', {
    p_profile_id: patient.profileId,
    p_allergen_text: 'Tôm thử nghiệm',
    p_reaction: 'Nổi mề đay',
    p_severity: 'MILD',
  });
  const [link] = await patient.rpc('create_share_link', { p_profile_id: patient.profileId, p_duration_minutes: 30 });
  return { ...patient, link: link as { id: string; token: string; expires_at: string } };
}

function countViews(filter = 'true'): number {
  return readDatabase(`select count(*)::int as n from public.audit_logs where action = 'SHARE_VIEW' and ${filter}`)[0].n;
}

function countViewsFrom(address: string, result: 'OK' | 'DENIED') {
  const ipHash = createHmac('sha256', localStack().secretKey).update(address).digest('hex');
  return countViews(`metadata = '${JSON.stringify({ result, ip_hash: ipHash })}'::jsonb`);
}

test('mã đúng trả bản tóm tắt, thu hồi thì hết hiệu lực', async ({ request }) => {
  const { rpc, select, link } = await shareProfile(request);
  const address = randomAddress();

  const response = await view(request, { token: link.token }, { address });
  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body).toEqual({
    expires_at: expect.any(String),
    profile: {
      full_name: PATIENT_NAME,
      birth_year: 1990,
      blood_type: 'UNKNOWN',
      allergies: [
        { allergen_text: 'Tôm thử nghiệm', reaction: 'Nổi mề đay', severity: 'MILD', source: 'SELF_REPORTED' },
      ],
      conditions: [],
    },
  });
  expect(Date.parse(body.expires_at)).toBe(Date.parse(link.expires_at));
  expect(countViewsFrom(address, 'OK')).toBe(1);

  await rpc('revoke_share_link', { p_link_id: link.id });
  const revoked = await view(request, { token: link.token }, { address });
  expect(revoked.status()).toBe(404);
  expect(await revoked.json()).toEqual(INVALID);
  expect(countViewsFrom(address, 'DENIED')).toBe(1);
  expect(await select(`profile_share_links?select=view_count&id=eq.${link.id}`)).toEqual([{ view_count: 1 }]);
});

test('mã ngẫu nhiên bị từ chối', async ({ request }) => {
  const response = await view(request, { token: randomToken() });
  expect(response.status()).toBe(404);
  expect(await response.json()).toEqual(INVALID);
});

test('body sai dạng bị từ chối và không chạm cơ sở dữ liệu', async ({ request }) => {
  const before = countViews();
  const token = randomToken();
  for (const body of [
    '',
    'không phải JSON',
    'null',
    '[]',
    '{}',
    JSON.stringify(token),
    JSON.stringify([token]),
    JSON.stringify({ token: [token] }),
    JSON.stringify({ token: 1 }),
    JSON.stringify({ token: token.slice(1) }),
    JSON.stringify({ token: `${token}A` }),
    JSON.stringify({ token: `${token}\n` }),
    JSON.stringify({ token: `${token.slice(1)}=` }),
    JSON.stringify({ token, padding: 'x'.repeat(2000) }),
  ]) {
    const response = await view(request, Buffer.from(body));
    expect(response.status(), body.slice(0, 60)).toBe(400);
    expect(await response.json()).toEqual(INVALID_REQUEST);
  }
  expect(countViews()).toBe(before);
});

test('thiếu hoặc sai khóa publishable thì không xét body', async ({ request }) => {
  const before = countViews();
  for (const apikey of ['', 'sb_publishable_sai']) {
    for (const data of [{ token: randomToken() }, {}]) {
      const response = await view(request, data, { headers: { apikey } });
      expect(response.status()).toBe(401);
      expect(await response.json()).toEqual({ error: 'UNAUTHORIZED' });
    }
  }
  expect(countViews()).toBe(before);
});

test('phương thức khác POST bị từ chối trước khi xét khóa', async ({ request }) => {
  for (const method of ['GET', 'PUT', 'DELETE']) {
    const response = await request.fetch(functionUrl(), { method });
    expect(response.status()).toBe(405);
    expect(await response.json()).toEqual({ error: 'METHOD_NOT_ALLOWED' });
    expect(response.headers()['allow']).toBe('POST, OPTIONS');
    expect(response.headers()['cache-control']).toBe('no-store');
    expect(response.headers()['access-control-allow-origin']).toBe('*');
  }
});

test('trình duyệt được phép gọi POST kèm apikey và content-type', async ({ request }) => {
  const response = await request.fetch(functionUrl(), {
    method: 'OPTIONS',
    headers: {
      origin: 'https://example.com',
      'access-control-request-method': 'POST',
      'access-control-request-headers': 'apikey,content-type',
    },
  });
  expect(response.ok()).toBe(true);
  const headers = response.headers();
  expect(headers['access-control-allow-origin']).toBe('*');
  expect(headers['access-control-allow-methods']).toContain('POST');
  const allowed = headers['access-control-allow-headers']?.toLowerCase().split(/,\s*/);
  expect(allowed).toEqual(expect.arrayContaining(['apikey', 'content-type']));
});

test('quá 10 lần sai từ một địa chỉ thì bị chặn, địa chỉ khác vẫn xem được', async ({ request }) => {
  const { link } = await shareProfile(request);
  const address = randomAddress();
  for (let attempt = 1; attempt <= 10; attempt++) {
    const response = await view(request, { token: randomToken() }, { address });
    expect(response.status(), `lần ${attempt}`).toBe(404);
  }
  for (const token of [randomToken(), link.token]) {
    const response = await view(request, { token }, { address });
    expect(response.status()).toBe(429);
    expect(await response.json()).toEqual(RATE_LIMITED);
  }
  expect(countViewsFrom(address, 'DENIED')).toBe(10);

  expect((await view(request, { token: link.token })).status()).toBe(200);
});
