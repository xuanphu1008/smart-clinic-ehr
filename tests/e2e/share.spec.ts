import { randomBytes } from 'node:crypto';
import { expect, test, type APIRequestContext, type Browser, type BrowserContext, type Page, type Request } from '@playwright/test';
import { createShareLink, fetchVisitResult, lookupPrescription, viewSharedProfile } from '@smart-clinic/shared';
import {
  adminRequest,
  createPatient,
  expireShareDenials,
  localStack,
  PATIENT_NAME,
  readDatabase,
  staff,
  writeDatabase,
} from './support/local-stack';
import { apiClient, signedVisit } from './support/visit';

const INVALID = { error: 'SHARE_LINK_INVALID' };
const RATE_LIMITED = { error: 'SHARE_RATE_LIMITED' };
const INVALID_REQUEST = { error: 'INVALID_REQUEST' };

const functionUrl = () => `${localStack().apiUrl}/functions/v1/view-shared-profile`;
const randomToken = () => randomBytes(32).toString('base64url');
const randomAddress = () => `2001:db8:${randomBytes(12).toString('hex').match(/.{4}/g)!.join(':')}`;

async function view(
  request: APIRequestContext,
  data: string | Buffer | object,
  headers: Record<string, string> = {},
) {
  const response = await request.post(functionUrl(), {
    headers: {
      apikey: localStack().publishableKey,
      'content-type': 'application/json',
      origin: 'https://example.com',
      'x-forwarded-for': randomAddress(),
      ...headers,
    },
    data,
  });
  expect(response.headers()['cache-control']).toBe('no-store');
  expect(response.headers()['access-control-allow-origin']).toBe('*');
  expect(response.headers()['access-control-allow-methods']).toBe('POST');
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

function viewsFrom(filter: string): { ip_hash: string }[] {
  return readDatabase(
    `select metadata ->> 'ip_hash' as ip_hash from public.audit_logs where action = 'SHARE_VIEW' and ${filter}`,
  );
}

const recentDenials = () =>
  viewsFrom(`metadata ->> 'result' = 'DENIED' and occurred_at > now() - interval '15 minutes'`);

test.describe.configure({ mode: 'default' });
test.beforeEach(expireShareDenials);

test('mã đúng trả bản tóm tắt, thu hồi thì hết hiệu lực', async ({ request }) => {
  const { rpc, select, link } = await shareProfile(request);

  const response = await view(request, { token: link.token });
  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body).toEqual({
    expires_at: expect.any(String),
    expires_in_seconds: expect.any(Number),
    profile: {
      full_name: PATIENT_NAME,
      birth_year: 1990,
      blood_type: 'UNKNOWN',
      allergies: [
        {
          allergen_text: 'Tôm thử nghiệm',
          reaction: 'Nổi mề đay',
          severity: 'MILD',
          source: 'SELF_REPORTED',
          ingredient_name: null,
        },
      ],
      conditions: [],
      medications: [],
    },
  });
  expect(Date.parse(body.expires_at)).toBe(Date.parse(link.expires_at));
  expect(Number.isInteger(body.expires_in_seconds)).toBe(true);
  expect(body.expires_in_seconds).toBeGreaterThan(1700);
  expect(body.expires_in_seconds).toBeLessThanOrEqual(1800);
  const views = viewsFrom(`metadata ->> 'result' = 'OK' and entity_id = '${link.id}'`);
  expect(views).toEqual([{ ip_hash: expect.stringMatching(/^[0-9a-f]{64}$/) }]);

  await rpc('revoke_share_link', { p_link_id: link.id });
  const revoked = await view(request, { token: link.token });
  expect(revoked.status()).toBe(404);
  expect(await revoked.json()).toEqual(INVALID);
  expect(recentDenials()).toEqual(views);
  expect(await select(`profile_share_links?select=view_count&id=eq.${link.id}`)).toEqual([{ view_count: 1 }]);
});

test('mã ngẫu nhiên bị từ chối', async ({ request }) => {
  const response = await view(request, { token: randomToken() });
  expect(response.status()).toBe(404);
  expect(await response.json()).toEqual(INVALID);
});

test('body sai dạng bị từ chối và không chạm cơ sở dữ liệu', async ({ request }) => {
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
  expect(recentDenials()).toEqual([]);
});

test('thiếu hoặc sai khóa publishable thì không xét body', async ({ request }) => {
  for (const apikey of ['', 'sb_publishable_sai']) {
    for (const data of [{ token: randomToken() }, {}]) {
      const response = await view(request, data, { apikey });
      expect(response.status()).toBe(401);
      expect(await response.json()).toEqual({ error: 'UNAUTHORIZED' });
    }
  }
  expect(recentDenials()).toEqual([]);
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

test('quá 10 lần sai thì bị chặn dù đổi địa chỉ giả, hết 15 phút thì xem được', async ({ request }) => {
  const { link } = await shareProfile(request);
  for (let attempt = 1; attempt <= 10; attempt++) {
    const response = await view(request, { token: randomToken() });
    expect(response.status(), `lần ${attempt}`).toBe(404);
  }
  for (const token of [randomToken(), link.token]) {
    const response = await view(request, { token });
    expect(response.status()).toBe(429);
    expect(await response.json()).toEqual(RATE_LIMITED);
  }
  const denials = recentDenials();
  expect(denials).toHaveLength(10);
  expect(new Set(denials.map(({ ip_hash }) => ip_hash)).size).toBe(1);

  expireShareDenials();
  expect((await view(request, { token: link.token })).status()).toBe(200);
});

const lookupUrl = () => `${localStack().apiUrl}/functions/v1/verify-prescription`;

function lookup(prescription: { prescription_code: string; verify_token: string }) {
  const { apiUrl, publishableKey } = localStack();
  return lookupPrescription({
    supabaseUrl: apiUrl,
    publishableKey,
    code: prescription.prescription_code,
    token: prescription.verify_token,
  });
}

async function postLookup(request: APIRequestContext, data: string | Buffer | object, apikey = localStack().publishableKey) {
  const response = await request.post(lookupUrl(), {
    headers: { apikey, 'content-type': 'application/json' },
    data,
  });
  expect(response.headers()['cache-control']).toBe('no-store');
  expect(response.headers()['access-control-allow-origin']).toBe('*');
  return response;
}

test('nhà thuốc tra được đơn, hủy đơn thì tra ra đã hủy, liên kết chia sẻ có thuốc đang dùng', async () => {
  const { doctor, patient, profileId, appointmentId } = await signedVisit();
  const owner = await apiClient(patient);
  const visit = await fetchVisitResult(owner, appointmentId);
  const prescription = visit!.prescription!;
  const [item] = prescription.items;
  const { token } = await createShareLink(owner, profileId, 30);
  const { apiUrl, publishableKey } = localStack();
  const shared = await viewSharedProfile({ supabaseUrl: apiUrl, publishableKey, token });
  expect(shared.status === 'OK' && shared.profile.medications.map(({ drug_name }) => drug_name)).toEqual([
    item?.drug_name,
  ]);

  expect(await lookup(prescription)).toEqual({
    status: 'OK',
    prescription: {
      status: 'VALID',
      issued_on: prescription.start_date,
      doctor_name: visit!.doctor.full_name,
      patient_initials: 'N.T.N.',
      birth_year: 1990,
      items: [{ drug_name: item?.drug_name, total_quantity: 5, unit: item?.dose_unit }],
    },
  });
  const { error } = await doctor.rpc('cancel_prescription', { p_prescription_id: prescription.id, p_reason: 'Thử hủy' });
  expect(error).toBeNull();
  expect(await lookup(prescription)).toMatchObject({ status: 'OK', prescription: { status: 'CANCELLED' } });
  expect(await lookup({ ...prescription, verify_token: randomToken() })).toEqual({ status: 'INVALID' });
});

test('yêu cầu tra cứu sai dạng, sai khóa bị từ chối mà không chạm cơ sở dữ liệu', async ({ request }) => {
  const code = 'RX0123456789';
  const token = randomToken();
  for (const body of [
    '',
    'null',
    '[]',
    JSON.stringify({ code }),
    JSON.stringify({ token }),
    JSON.stringify({ code: code.toLowerCase(), token }),
    JSON.stringify({ code: `${code}\n`, token }),
    JSON.stringify({ code, token: token.slice(1) }),
    JSON.stringify({ code, token, padding: 'x'.repeat(2000) }),
  ]) {
    const response = await postLookup(request, Buffer.from(body));
    expect(response.status(), body.slice(0, 60)).toBe(400);
    expect(await response.json()).toEqual({ error: 'INVALID_REQUEST' });
  }
  expect((await postLookup(request, { code, token }, 'sb_publishable_sai')).status()).toBe(401);
  expect((await request.get(lookupUrl())).status()).toBe(405);
  expect(recentDenials()).toEqual([]);
});

test('sai 10 lần thì địa chỉ bị chặn', async ({ request }) => {
  const wrong = () => ({ code: 'RX0123456789', token: randomToken() });
  for (let attempt = 1; attempt <= 10; attempt++) {
    const response = await postLookup(request, wrong());
    expect(response.status(), `lần ${attempt}`).toBe(404);
    expect(await response.json()).toEqual({ error: 'PRESCRIPTION_LOOKUP_INVALID' });
  }
  const blocked = await postLookup(request, wrong());
  expect(blocked.status()).toBe(429);
  expect(await blocked.json()).toEqual({ error: 'PRESCRIPTION_LOOKUP_RATE_LIMITED' });
});

const QR_TITLE = 'Mã QR của liên kết chia sẻ';
const INVALID_TEXT = 'Liên kết không hợp lệ, đã hết hạn hoặc đã bị thu hồi. Vui lòng xin người bệnh liên kết mới.';
const RATE_LIMITED_TEXT = 'Mạng của bạn đã thử sai quá nhiều lần. Vui lòng thử lại sau 15 phút.';
const UNAVAILABLE_TEXT = 'Chưa tải được lúc này. Vui lòng thử lại.';
const NO_ALLERGY_TEXT = 'Chưa khai báo. Không có nghĩa là không dị ứng.';
const SELF_REPORTED_TEXT = 'Thông tin do người bệnh tự khai, chưa được cơ sở y tế xác nhận.';
const VIEW_BUTTON = 'Xem hồ sơ';
const WEB = 'http://localhost:3000';

async function ownerSession(browser: Browser) {
  const { context, page, account } = await loginAs(browser, await createPatient());
  return { context, page, owner: account };
}

async function loginAs<A extends { email: string; password: string }>(browser: Browser, owner: A, home = '/patient') {
  const context = await browser.newContext({ baseURL: WEB, locale: 'vi-VN' });
  const page = await context.newPage();
  await page.goto('/login');
  await page.getByLabel('Email').fill(owner.email);
  await page.getByLabel('Mật khẩu').fill(owner.password);
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await expect(page).toHaveURL(home);
  return { context, page, account: owner };
}

function selfProfileId(ownerId: string): string {
  return readDatabase(
    `select id from public.family_profiles where owner_user_id = '${ownerId}' and relationship = 'self'`,
  )[0].id;
}

async function openSharing(page: Page, profileId: string) {
  await page.goto(`/patient/profiles/${profileId}/sharing`);
  await expect(page.getByRole('heading', { level: 1, name: 'Thành viên và chia sẻ' })).toBeVisible();
}

async function createLink(page: Page, duration: '30 phút' | '24 giờ' = '30 phút') {
  await page.getByRole('radio', { name: duration }).check();
  await page.getByRole('button', { name: 'Tạo liên kết' }).click();
  const address = page.getByLabel('Địa chỉ liên kết');
  await expect(address).toBeVisible();
  return address.inputValue();
}

const viewCount = (profileId: string): number =>
  readDatabase(`select coalesce(sum(view_count), 0)::int as n from public.profile_share_links where profile_id = '${profileId}'`)[0].n;

const tokenOf = (address: string) => new URL(address).hash.slice(1);
const viewButton = (page: Page) => page.getByRole('button', { name: VIEW_BUTTON, exact: true });

async function anonymous(browser: Browser, viewport?: { width: number; height: number }) {
  const context = await browser.newContext({ baseURL: WEB, locale: 'vi-VN', viewport });
  return { context, page: await context.newPage() };
}

function functionRequests(page: Page) {
  const seen: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('/functions/v1/view-shared-profile')) seen.push(request.method());
  });
  return seen;
}

test('tạo, xem, thu hồi', async ({ browser }) => {
  const owner = await ownerSession(browser);
  const profileId = selfProfileId(owner.owner.id);
  writeDatabase(
    `insert into public.profile_allergies (profile_id, allergen_text, reaction, severity, source, recorded_by) values ('${profileId}', 'Sữa bò thử', 'Ngứa họng', 'MODERATE', 'SELF_REPORTED', '${owner.owner.id}')`,
  );
  await openSharing(owner.page, profileId);
  const address = await createLink(owner.page);
  expect(address).toMatch(new RegExp(`^${WEB}/share#[A-Za-z0-9_-]{43}$`));

  const viewer = await anonymous(browser);
  const calls = functionRequests(viewer.page);
  await viewer.page.goto(address);
  await expect(viewButton(viewer.page)).toBeVisible();
  expect(calls).toEqual([]);
  expect(viewCount(profileId)).toBe(0);

  await viewButton(viewer.page).click();
  await expect(viewer.page.getByRole('heading', { name: PATIENT_NAME })).toBeVisible();
  await expect(viewer.page.getByText('1990', { exact: true })).toBeVisible();
  await expect(viewer.page.getByText('Sữa bò thử')).toBeVisible();
  await expect(viewer.page.getByText('Vừa', { exact: true })).toBeVisible();
  await expect(viewer.page.getByText('Ngứa họng')).toBeVisible();
  await expect(viewer.page.getByText(SELF_REPORTED_TEXT)).toBeVisible();
  await expect(viewer.page.getByText('Chưa khai báo.', { exact: true })).toBeVisible();
  await expect(viewer.page.getByText(/Hết hạn lúc \d{2}:\d{2} \d{2}\/\d{2}\/\d{4}/)).toBeVisible();
  expect(calls).toEqual(['POST']);
  expect(viewCount(profileId)).toBe(1);

  await owner.page.reload();
  await expect(owner.page.getByText('1 lượt xem')).toBeVisible();
  await owner.page.getByRole('button', { name: /^Thu hồi liên kết/ }).click();
  await owner.page.getByRole('alertdialog').getByRole('button', { name: 'Thu hồi', exact: true }).click();
  await expect(owner.page.getByText('1 lượt xem')).toHaveCount(0);
  await expect(owner.page.getByText('Chưa có liên kết nào còn hiệu lực.')).toBeVisible();

  await viewer.page.reload();
  await viewButton(viewer.page).click();
  await expect(viewer.page.getByText(INVALID_TEXT)).toBeVisible();
  await expect(viewer.page.getByText('Sữa bò thử')).toHaveCount(0);
  expect(viewCount(profileId)).toBe(1);
  await owner.context.close();
  await viewer.context.close();
});

test('bấm đúp chỉ tính một lượt xem, đổi mã trong thanh địa chỉ thì bỏ dữ liệu cũ', async ({ browser }) => {
  const owner = await ownerSession(browser);
  const profileId = selfProfileId(owner.owner.id);
  await openSharing(owner.page, profileId);
  const address = await createLink(owner.page);

  const viewer = await anonymous(browser);
  const calls = functionRequests(viewer.page);
  await viewer.page.goto(address);
  await viewButton(viewer.page).dblclick();
  await expect(viewer.page.getByRole('heading', { name: PATIENT_NAME })).toBeVisible();
  expect(calls).toEqual(['POST']);
  expect(viewCount(profileId)).toBe(1);

  await viewer.page.evaluate((token) => {
    location.hash = token;
  }, randomToken());
  await expect(viewButton(viewer.page)).toBeVisible();
  await expect(viewer.page.getByRole('heading', { name: PATIENT_NAME })).toHaveCount(0);
  await expect(viewer.page.getByText(NO_ALLERGY_TEXT)).toHaveCount(0);
  expect(calls).toEqual(['POST']);

  await viewer.page.evaluate((token) => {
    location.hash = token;
  }, tokenOf(address));
  await expect(viewButton(viewer.page)).toBeVisible();
  await owner.context.close();
  await viewer.context.close();
});

test('mã không lên máy chủ web, không có cookie, không có thông tin phiên', async ({ browser }) => {
  const owner = await ownerSession(browser);
  const profileId = selfProfileId(owner.owner.id);
  await openSharing(owner.page, profileId);
  const address = await createLink(owner.page);
  const token = tokenOf(address);

  const viewer = await anonymous(browser);
  const seen: Request[] = [];
  viewer.page.on('request', (request) => seen.push(request));
  await viewer.page.goto(address);
  await viewButton(viewer.page).click();
  await expect(viewer.page.getByRole('heading', { name: PATIENT_NAME })).toBeVisible();
  await viewer.page.waitForTimeout(1500);

  const inspected = await Promise.all(
    seen.map(async (request) => ({
      url: request.url(),
      method: request.method(),
      text: [request.url(), request.postData() ?? '', JSON.stringify(await request.allHeaders())].join('\n'),
      referer: (await request.allHeaders()).referer,
      body: request.postData(),
    })),
  );
  const isFunction = (url: string) => url.includes('/functions/v1/view-shared-profile');
  expect(inspected.filter(({ text, url }) => !isFunction(url) && text.includes(token)).map(({ url }) => url.replace(token, '…'))).toEqual([]);
  expect(inspected.filter(({ url }) => url.startsWith(WEB) && url.includes('#'))).toEqual([]);
  expect(inspected.filter(({ url }) => isFunction(url)).map(({ method, referer, body }) => ({ method, referer, body }))).toEqual([
    { method: 'POST', referer: undefined, body: JSON.stringify({ token }) },
  ]);
  expect(await viewer.page.title()).not.toContain(token);
  expect(await viewer.context.cookies()).toEqual([]);
  await expect(viewer.page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  await expect(viewer.page.locator('meta[name="referrer"]')).toHaveAttribute('content', 'no-referrer');

  await owner.page.goto(address);
  await expect(viewButton(owner.page)).toBeVisible();
  await expect(owner.page.getByRole('button', { name: 'Đăng xuất' })).toHaveCount(0);
  await expect(owner.page.getByText(owner.owner.email)).toHaveCount(0);
  await owner.context.close();
  await viewer.context.close();
});

test('liên kết hỏng không gọi function', async ({ browser }) => {
  const viewer = await anonymous(browser);
  const calls = functionRequests(viewer.page);
  for (const path of ['/share', '/share#abc', `/share#${randomToken()}A`, `/share#${'a'.repeat(43)}%20`]) {
    await viewer.page.goto(path);
    await expect(viewer.page.getByText(INVALID_TEXT)).toBeVisible();
    await expect(viewButton(viewer.page)).toHaveCount(0);
  }
  expect(calls).toEqual([]);
  await viewer.context.close();
});

test('mỗi trạng thái lỗi có câu riêng, dữ liệu sai dạng là không tải được', async ({ browser }) => {
  const viewer = await anonymous(browser);
  const address = `/share#${randomToken()}`;
  const answers: { status: number; body: string; text: string }[] = [
    { status: 404, body: JSON.stringify(INVALID), text: INVALID_TEXT },
    { status: 429, body: JSON.stringify(RATE_LIMITED), text: RATE_LIMITED_TEXT },
    { status: 500, body: JSON.stringify({ error: 'INTERNAL_ERROR' }), text: UNAVAILABLE_TEXT },
    { status: 404, body: '<html>', text: UNAVAILABLE_TEXT },
    { status: 200, body: JSON.stringify({ expires_at: 'x', profile: { full_name: 1 } }), text: UNAVAILABLE_TEXT },
    { status: 200, body: 'không phải JSON', text: UNAVAILABLE_TEXT },
  ];
  let answer = answers[0];
  await viewer.page.route('**/functions/v1/view-shared-profile', (route) => {
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'POST' } });
    return route.fulfill({ ...answer, headers: { 'access-control-allow-origin': '*', 'content-type': 'application/json' } });
  });
  await viewer.page.goto(address);
  for (answer of answers) {
    await viewer.page.reload();
    await viewButton(viewer.page).click();
    await expect(viewer.page.getByText(answer.text)).toBeVisible();
  }
  await viewer.page.route('**/functions/v1/view-shared-profile', (route) => route.abort());
  await viewer.page.reload();
  await viewButton(viewer.page).click();
  await expect(viewer.page.getByText(UNAVAILABLE_TEXT)).toBeVisible();
  await expect(viewButton(viewer.page)).toBeEnabled();
  await viewer.context.close();
});

test('chưa khai dị ứng thì không bao giờ hiện như không dị ứng, hoạt chất hiện khi khác chữ', async ({ browser }) => {
  const owner = await ownerSession(browser);
  const profileId = selfProfileId(owner.owner.id);
  await openSharing(owner.page, profileId);
  const address = await createLink(owner.page);
  const viewer = await anonymous(browser);
  await viewer.page.goto(address);
  await viewButton(viewer.page).click();
  await expect(viewer.page.getByText(NO_ALLERGY_TEXT)).toBeVisible();
  await expect(viewer.page.getByText(SELF_REPORTED_TEXT)).toHaveCount(0);

  const ingredient = readDatabase(`select id, name from public.active_ingredients order by name limit 1`)[0];
  writeDatabase(
    `insert into public.profile_allergies (profile_id, ingredient_id, allergen_text, source, recorded_by) values ('${profileId}', '${ingredient.id}', 'Tên thương mại thử', 'SELF_REPORTED', '${owner.owner.id}'), ('${profileId}', '${ingredient.id}', '${ingredient.name.toUpperCase()}', 'SELF_REPORTED', '${owner.owner.id}')`,
  );
  await viewer.page.reload();
  await viewButton(viewer.page).click();
  await expect(viewer.page.getByText('Tên thương mại thử')).toBeVisible();
  await expect(viewer.page.getByText(`Hoạt chất: ${ingredient.name}`)).toHaveCount(1);
  await owner.context.close();
  await viewer.context.close();
});

test('trang tạo: địa chỉ, QR, sao chép, mất khi tải lại hoặc rời đi rồi quay lại', async ({ browser }) => {
  const owner = await ownerSession(browser);
  await owner.context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: WEB });
  const profileId = selfProfileId(owner.owner.id);
  await openSharing(owner.page, profileId);
  await expect(owner.page.getByText('Chưa có liên kết nào còn hiệu lực.')).toBeVisible();
  await expect(owner.page.getByLabel('Địa chỉ liên kết')).toHaveCount(0);

  const address = await createLink(owner.page, '24 giờ');
  const field = owner.page.getByLabel('Địa chỉ liên kết');
  await expect(field).toHaveJSProperty('readOnly', true);
  await expect(owner.page.getByText('Liên kết chỉ hiện một lần. Ai có liên kết đều xem được bản tóm tắt.')).toBeVisible();
  await expect(owner.page.getByText(/Hết hạn lúc \d{2}:\d{2} \d{2}\/\d{2}\/\d{4}/).first()).toBeVisible();
  const qr = owner.page.locator('svg:has(title)').filter({ hasText: QR_TITLE });
  await expect(qr).toHaveCount(1);
  expect(await qr.locator('path').evaluateAll((paths) => paths.map((p) => p.getAttribute('d') ?? '').join(''))).not.toBe('');
  expect(readDatabase(`select count(*)::int as n from public.profile_share_links where profile_id = '${profileId}'`)[0].n).toBe(1);
  expect(
    readDatabase(`select round(extract(epoch from expires_at - created_at))::int as s from public.profile_share_links where profile_id = '${profileId}'`)[0].s,
  ).toBe(86400);

  await owner.page.getByRole('button', { name: 'Sao chép' }).click();
  await expect(owner.page.getByRole('status').filter({ hasText: 'Đã sao chép.' })).toBeVisible();
  expect(await owner.page.evaluate(() => navigator.clipboard.readText())).toBe(address);

  await owner.page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('refused')) }, configurable: true });
  });
  await owner.page.getByRole('button', { name: 'Sao chép' }).click();
  await expect(owner.page.getByRole('status').filter({ hasText: 'Không sao chép được. Hãy chọn địa chỉ rồi sao chép thủ công.' })).toBeVisible();
  await field.click();
  await expect(field).toBeFocused();
  expect(await field.evaluate((input: HTMLInputElement) => [input.selectionStart, input.selectionEnd])).toEqual([0, address.length]);

  await owner.page.reload();
  await expect(owner.page.getByLabel('Địa chỉ liên kết')).toHaveCount(0);
  await expect(owner.page.locator('svg:has(title)').filter({ hasText: QR_TITLE })).toHaveCount(0);
  await expect(owner.page.getByText('0 lượt xem')).toHaveCount(1);

  const second = await createLink(owner.page);
  await owner.page.getByRole('link', { name: '← Hồ sơ' }).click();
  await expect(owner.page).toHaveURL(`/patient/profiles/${profileId}`);
  await owner.page.goBack();
  await expect(owner.page.getByRole('heading', { level: 1, name: 'Thành viên và chia sẻ' })).toBeVisible();
  await expect(owner.page.getByLabel('Địa chỉ liên kết')).toHaveCount(0);
  await expect(owner.page.getByText('0 lượt xem')).toHaveCount(2);

  const html = await owner.page.content();
  expect(html).not.toContain(tokenOf(address));
  expect(html).not.toContain(tokenOf(second));
  await owner.context.close();
});

test('người lạ không thấy trang tạo của hồ sơ người khác', async ({ browser }) => {
  const owner = await createPatient();
  const stranger = await ownerSession(browser);
  const profileId = selfProfileId(owner.id);
  await stranger.page.goto(`/patient/profiles/${profileId}/sharing`);
  await expect(stranger.page.getByRole('heading', { level: 1, name: 'Không tìm thấy trang' })).toBeVisible();
  expect(readDatabase(`select count(*)::int as n from public.profile_share_links where profile_id = '${profileId}'`)[0].n).toBe(0);
  await stranger.context.close();
});

test('điện thoại: không có thanh cuộn ngang', async ({ browser }) => {
  const owner = await ownerSession(browser);
  const profileId = selfProfileId(owner.owner.id);
  await owner.page.setViewportSize({ width: 375, height: 812 });
  await openSharing(owner.page, profileId);
  const address = await createLink(owner.page);
  const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  expect(await overflow(owner.page)).toBe(false);

  const viewer = await anonymous(browser, { width: 375, height: 812 });
  await viewer.page.goto(address);
  expect(await overflow(viewer.page)).toBe(false);
  await viewButton(viewer.page).click();
  await expect(viewer.page.getByRole('heading', { name: PATIENT_NAME })).toBeVisible();
  expect(await overflow(viewer.page)).toBe(false);
  await owner.context.close();
  await viewer.context.close();
});

const childOf = async (ownerId: string, fullName: string): Promise<string> =>
  (
    await adminRequest('POST', '/rest/v1/family_profiles', {
      owner_user_id: ownerId,
      full_name: fullName,
      date_of_birth: '2020-01-01',
      gender: 'MALE',
      relationship: 'child',
    })
  )[0].id;

const linkCount = (profileId: string): number =>
  readDatabase(`select count(*)::int as n from public.profile_share_links where profile_id = '${profileId}'`)[0].n;

const revokedAt = (linkId: string): string | null =>
  readDatabase(`select revoked_at from public.profile_share_links where id = '${linkId}'`)[0].revoked_at;

test('chỉ nhóm máu cũng kèm câu tự khai', async ({ browser }) => {
  const owner = await ownerSession(browser);
  const profileId = selfProfileId(owner.owner.id);
  writeDatabase(
    `insert into public.profile_health_info (profile_id, blood_type) values ('${profileId}', 'AB_POS') on conflict (profile_id) do update set blood_type = 'AB_POS'`,
  );
  await openSharing(owner.page, profileId);
  const address = await createLink(owner.page);
  const viewer = await anonymous(browser);
  await viewer.page.goto(address);
  await viewButton(viewer.page).click();
  await expect(viewer.page.getByText('AB+', { exact: true })).toBeVisible();
  await expect(viewer.page.getByText(NO_ALLERGY_TEXT)).toBeVisible();
  await expect(viewer.page.getByText(SELF_REPORTED_TEXT)).toBeVisible();
  await owner.context.close();
  await viewer.context.close();
});

test('thu hồi liên kết vừa tạo thì địa chỉ và mã QR biến mất', async ({ browser }) => {
  const owner = await ownerSession(browser);
  await openSharing(owner.page, selfProfileId(owner.owner.id));
  await createLink(owner.page);
  const qr = owner.page.locator('svg:has(title)').filter({ hasText: QR_TITLE });
  await expect(qr).toHaveCount(1);
  await owner.page.getByRole('button', { name: /^Thu hồi liên kết/ }).click();
  await owner.page.getByRole('alertdialog').getByRole('button', { name: 'Thu hồi', exact: true }).click();
  await expect(owner.page.getByText('Chưa có liên kết nào còn hiệu lực.')).toBeVisible();
  await expect(owner.page.getByLabel('Địa chỉ liên kết')).toHaveCount(0);
  await expect(owner.page.getByRole('button', { name: 'Sao chép' })).toHaveCount(0);
  await expect(qr).toHaveCount(0);
  await owner.context.close();
});

test('hết hạn thì trang tạo và trang xem bỏ dữ liệu', async ({ browser }) => {
  const owner = await ownerSession(browser);
  await owner.page.clock.install();
  await openSharing(owner.page, selfProfileId(owner.owner.id));
  const address = await createLink(owner.page);
  await owner.page.clock.fastForward('31:00');
  await expect(owner.page.getByLabel('Địa chỉ liên kết')).toHaveCount(0);
  await expect(owner.page.locator('svg:has(title)').filter({ hasText: QR_TITLE })).toHaveCount(0);

  const second = await loginAs(browser, owner.owner);
  await openSharing(second.page, selfProfileId(owner.owner.id));
  const fresh = await createLink(second.page);
  const viewer = await anonymous(browser);
  await viewer.page.clock.install();
  await viewer.page.goto(fresh);
  await viewButton(viewer.page).click();
  await expect(viewer.page.getByRole('heading', { name: PATIENT_NAME })).toBeVisible();
  await viewer.page.clock.fastForward('31:00');
  await expect(viewer.page.getByRole('heading', { name: PATIENT_NAME })).toHaveCount(0);
  await expect(viewer.page.getByText(INVALID_TEXT)).toBeVisible();
  await expect(viewer.page.locator('p[role="alert"]')).toBeFocused();
  expect(address).not.toBe(fresh);
  await second.context.close();
  await owner.context.close();
  await viewer.context.close();
});

test('rời trang thì trang xem xóa dữ liệu, câu trả lời đến muộn bị bỏ, bấm lại mới tải', async ({ browser }) => {
  const owner = await ownerSession(browser);
  const profileId = selfProfileId(owner.owner.id);
  await openSharing(owner.page, profileId);
  const address = await createLink(owner.page);
  const viewer = await anonymous(browser);
  const calls = functionRequests(viewer.page);
  await viewer.page.goto(address);
  await viewButton(viewer.page).click();
  await expect(viewer.page.getByRole('heading', { name: PATIENT_NAME })).toBeVisible();
  await viewer.page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })));
  await expect(viewer.page.getByRole('heading', { name: PATIENT_NAME })).toHaveCount(0);
  await expect(viewButton(viewer.page)).toBeVisible();
  expect(calls).toEqual(['POST']);
  expect(viewCount(profileId)).toBe(1);

  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  let held = false;
  await viewer.page.route('**/functions/v1/view-shared-profile', async (route) => {
    if (route.request().method() === 'POST' && !held) {
      held = true;
      await gate;
    }
    await route.continue();
  });
  await viewButton(viewer.page).click();
  await expect(viewButton(viewer.page)).toBeDisabled();
  await viewer.page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })));
  const answered = viewer.page.waitForResponse((r) => r.url().includes('/functions/v1/view-shared-profile') && r.request().method() === 'POST');
  release();
  expect((await answered).status()).toBe(200);
  await expect(viewButton(viewer.page)).toBeEnabled();
  await expect(viewer.page.getByRole('heading', { name: PATIENT_NAME })).toHaveCount(0);
  expect(viewCount(profileId)).toBe(2);

  await viewButton(viewer.page).click();
  await expect(viewer.page.getByRole('heading', { name: PATIENT_NAME })).toBeVisible();
  expect(viewCount(profileId)).toBe(3);
  await owner.context.close();
  await viewer.context.close();
});

test('cổng bệnh nhân ẩn nội dung khi rời trang và hiện lại khi không phải khôi phục', async ({ browser }) => {
  const owner = await ownerSession(browser);
  const profileId = selfProfileId(owner.owner.id);
  const name = owner.page.locator('header').getByText(PATIENT_NAME);
  await expect(name).toBeVisible();
  await owner.page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })));
  await expect(name).toBeHidden();
  await owner.page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: false })));
  await expect(name).toBeVisible();

  await owner.page.getByRole('link', { name: new RegExp(PATIENT_NAME) }).first().click();
  await expect(owner.page).toHaveURL(`/patient/profiles/${profileId}`);
  await expect(name).toBeVisible();
  await owner.page.goBack();
  await expect(owner.page).toHaveURL('/patient');
  await expect(name).toBeVisible();
  await expect(owner.page.getByRole('heading', { level: 1, name: 'Hồ sơ gia đình' })).toBeVisible();
  await owner.context.close();
});

test('đăng xuất rồi lùi lại không thấy dữ liệu', async ({ browser }) => {
  const owner = await ownerSession(browser);
  const profileId = selfProfileId(owner.owner.id);
  await openSharing(owner.page, profileId);
  await createLink(owner.page);
  await owner.page.getByRole('button', { name: 'Đăng xuất' }).click();
  await expect(owner.page).toHaveURL(/\/login/);
  for (let step = 0; step < 2; step++) {
    await owner.page.goBack();
    await owner.page.waitForLoadState('load');
    await expect(owner.page.getByText(PATIENT_NAME)).toHaveCount(0);
    await expect(owner.page.getByLabel('Địa chỉ liên kết')).toHaveCount(0);
  }
  await expect(owner.page).toHaveURL(/\/login/);
  await expect(owner.page.getByRole('button', { name: 'Đăng nhập' })).toBeVisible();
  expect(await owner.context.cookies()).toEqual([]);
  await owner.context.close();
});

test('sang trang chia sẻ của hồ sơ khác trong cùng tab thì không mang địa chỉ theo', async ({ browser }) => {
  const owner = await ownerSession(browser);
  const first = selfProfileId(owner.owner.id);
  const secondName = 'Hồ Sơ Thứ Hai Thử';
  const second = await childOf(owner.owner.id, secondName);
  await openSharing(owner.page, first);
  const address = await createLink(owner.page);
  await owner.page.getByRole('link', { name: '← Hồ sơ' }).click();
  await owner.page.getByRole('link', { name: '← Hồ sơ gia đình' }).click();
  await owner.page.getByRole('link', { name: new RegExp(secondName) }).click();
  await owner.page.getByRole('link', { name: 'Thành viên và chia sẻ' }).click();
  await expect(owner.page).toHaveURL(`/patient/profiles/${second}/sharing`);
  await expect(owner.page.getByRole('heading', { level: 1, name: 'Thành viên và chia sẻ' })).toBeVisible();
  await expect(owner.page.getByText('Chưa có liên kết nào còn hiệu lực.')).toBeVisible();
  await expect(owner.page.getByLabel('Địa chỉ liên kết')).toHaveCount(0);
  expect(await owner.page.content()).not.toContain(tokenOf(address));
  await owner.context.close();
});

test('tên hoạt chất dài tự xuống dòng ở màn hình điện thoại', async ({ browser }) => {
  const owner = await ownerSession(browser);
  const profileId = selfProfileId(owner.owner.id);
  const name = `Hoạt${randomBytes(4).toString('hex')}`.padEnd(64, 'x');
  writeDatabase(`insert into public.active_ingredients (name) values ('${name}')`);
  const { id } = readDatabase(`select id from public.active_ingredients where name = '${name}'`)[0];
  writeDatabase(
    `insert into public.profile_allergies (profile_id, ingredient_id, allergen_text, source, recorded_by) values ('${profileId}', '${id}', 'Tên khác hẳn', 'SELF_REPORTED', '${owner.owner.id}')`,
  );
  await owner.page.setViewportSize({ width: 375, height: 812 });
  const fits = (page: Page) =>
    page.getByText(/^Hoạt chất: Hoạt/).evaluate((badge) => badge.scrollWidth <= badge.clientWidth && badge.getBoundingClientRect().right <= 375);

  await owner.page.goto(`/patient/profiles/${profileId}`);
  await expect(owner.page.getByText(/^Hoạt chất: Hoạt/)).toBeVisible();
  expect(await fits(owner.page)).toBe(true);

  await openSharing(owner.page, profileId);
  const viewer = await anonymous(browser, { width: 375, height: 812 });
  await viewer.page.goto(await createLink(owner.page));
  await viewButton(viewer.page).click();
  await expect(viewer.page.getByText(/^Hoạt chất: Hoạt/)).toBeVisible();
  expect(await fits(viewer.page)).toBe(true);
  await owner.context.close();
  await viewer.context.close();
});

test('ngày hết hạn hoặc thời gian còn lại sai dạng thì không tải được', async ({ browser }) => {
  const profile = { full_name: 'Tên Thử', birth_year: 1990, blood_type: 'UNKNOWN', allergies: [], conditions: [], medications: [] };
  const valid = { expires_at: '2026-12-13T09:50:45.000166+00:00', expires_in_seconds: 100, profile };
  const bodies: object[] = [
    { ...valid, expires_at: 'không phải ngày' },
    { expires_at: valid.expires_at, profile },
    { ...valid, expires_in_seconds: -1 },
    { ...valid, expires_in_seconds: '100' },
    { ...valid, expires_in_seconds: 1.5 },
    { ...valid, expires_in_seconds: null },
  ];
  const viewer = await anonymous(browser);
  let body: object = valid;
  await viewer.page.route('**/functions/v1/view-shared-profile', (route) =>
    route.request().method() === 'OPTIONS'
      ? route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'POST' } })
      : route.fulfill({
          status: 200,
          body: JSON.stringify(body),
          headers: { 'access-control-allow-origin': '*', 'content-type': 'application/json' },
        }),
  );
  await viewer.page.goto(`/share#${randomToken()}`);
  for (const next of bodies) {
    body = next;
    await viewer.page.reload();
    await viewButton(viewer.page).click();
    await expect(viewer.page.getByText(UNAVAILABLE_TEXT)).toBeVisible();
    await expect(viewer.page.getByText('Tên Thử')).toHaveCount(0);
  }
  await viewer.context.close();
});

for (const offset of [40, -40]) {
  test(`đồng hồ thiết bị lệch ${offset} phút: trang xem vẫn hiện dữ liệu rồi bỏ đúng lúc`, async ({ browser }) => {
    const owner = await ownerSession(browser);
    await openSharing(owner.page, selfProfileId(owner.owner.id));
    const address = await createLink(owner.page);
    const viewer = await anonymous(browser);
    await viewer.context.clock.install({ time: new Date(Date.now() + offset * 60_000) });
    await viewer.page.goto(address);
    await viewButton(viewer.page).click();
    await expect(viewer.page.getByRole('heading', { name: PATIENT_NAME })).toBeVisible();
    await viewer.context.clock.fastForward('25:00');
    await expect(viewer.page.getByRole('heading', { name: PATIENT_NAME })).toBeVisible();
    await viewer.context.clock.fastForward('06:00');
    await expect(viewer.page.getByText(INVALID_TEXT)).toBeVisible();
    await expect(viewer.page.getByRole('heading', { name: PATIENT_NAME })).toHaveCount(0);
    await owner.context.close();
    await viewer.context.close();
  });

  test(`đồng hồ thiết bị lệch ${offset} phút: trang tạo vẫn hiện địa chỉ và QR rồi bỏ đúng lúc`, async ({ browser }) => {
    const owner = await ownerSession(browser);
    await owner.context.clock.install({ time: new Date(Date.now() + offset * 60_000) });
    await openSharing(owner.page, selfProfileId(owner.owner.id));
    await createLink(owner.page);
    const qr = owner.page.locator('svg:has(title)').filter({ hasText: QR_TITLE });
    await expect(qr).toHaveCount(1);
    await owner.context.clock.fastForward('25:00');
    await expect(owner.page.getByLabel('Địa chỉ liên kết')).toBeVisible();
    await expect(qr).toHaveCount(1);
    await owner.context.clock.fastForward('06:00');
    await expect(owner.page.getByLabel('Địa chỉ liên kết')).toHaveCount(0);
    await expect(qr).toHaveCount(0);
    await owner.context.close();
  });
}

async function captureAction(page: Page, trigger: () => Promise<void>) {
  const requested = page.waitForRequest((r) => r.method() === 'POST' && 'next-action' in r.headers());
  await trigger();
  const request = await requested;
  await (await request.response())?.finished();
  return {
    url: request.url(),
    headers: { 'next-action': request.headers()['next-action'] ?? '', 'content-type': request.headers()['content-type'] ?? '' },
    body: request.postData() ?? '',
  };
}

type Call = Awaited<ReturnType<typeof captureAction>>;

function replay(as: BrowserContext, call: Call, swaps: [string, string][] = []) {
  return as.request.post(call.url, {
    headers: call.headers,
    data: swaps.reduce((body, [from, to]) => body.replaceAll(from, to), call.body),
  });
}

test('gọi thẳng hành động chia sẻ khi không phải chủ', async ({ browser }) => {
  test.slow();
  const owner = await createPatient();
  const member = await createPatient();
  const stranger = await createPatient();
  const receptionist = await staff('receptionist');
  const own = selfProfileId(owner.id);
  const other = await childOf(owner.id, 'Hồ Sơ Khác Của Chủ');
  const strangerProfile = selfProfileId(stranger.id);
  writeDatabase(
    `insert into public.profile_members (profile_id, user_id, status, invited_by, invited_at) values ('${own}', '${member.id}', 'ACTIVE', '${owner.id}', now())`,
  );
  const a = await loginAs(browser, owner);
  const s = await loginAs(browser, stranger);
  const m = await loginAs(browser, member);
  const r = await loginAs(browser, receptionist, '/reception');
  const out = await browser.newContext({ baseURL: WEB });
  const refusers = [s.context, m.context, r.context, out];

  await openSharing(a.page, own);
  const createCall = await captureAction(a.page, () => createLink(a.page).then(() => undefined));
  expect(linkCount(own)).toBe(1);
  const minutes = (value: string): [RegExp, string] => [/(name="_?\d+_minutes"\r?\n\r?\n)[^\r\n]*/, `$1${value}`];
  const withMinutes = (value: string) => ({ ...createCall, body: createCall.body.replace(minutes(value)[0], minutes(value)[1]) });
  expect(withMinutes('45').body).not.toBe(createCall.body);

  for (const as of refusers) {
    await replay(as, createCall);
    expect(linkCount(own)).toBe(1);
  }
  for (const value of ['45', '0', '-30', '1441', '']) {
    await replay(a.context, withMinutes(value));
    expect(linkCount(own), `minutes=${value}`).toBe(1);
  }
  await replay(s.context, createCall, [[own, strangerProfile]]);
  expect(linkCount(strangerProfile)).toBe(1);
  expect(linkCount(own)).toBe(1);
  await replay(a.context, withMinutes('1440'));
  expect(linkCount(own)).toBe(2);

  await replay(a.context, createCall, [[own, other]]);
  expect(linkCount(other)).toBe(1);
  const [ownLink] = readDatabase(`select id from public.profile_share_links where profile_id = '${own}' order by created_at limit 1`);
  const [otherLink] = readDatabase(`select id from public.profile_share_links where profile_id = '${other}' limit 1`);
  const [strangerLink] = readDatabase(`select id from public.profile_share_links where profile_id = '${strangerProfile}' limit 1`);

  await a.page.reload();
  const revokeCall = await captureAction(a.page, async () => {
    await a.page.getByRole('button', { name: /^Thu hồi liên kết/ }).last().click();
    await a.page.getByRole('alertdialog').getByRole('button', { name: 'Thu hồi', exact: true }).click();
  });
  const revokedId = ownLink.id;
  expect(revokedAt(revokedId)).not.toBeNull();
  const live = readDatabase(`select id from public.profile_share_links where profile_id = '${own}' and revoked_at is null`)[0].id;

  for (const as of refusers) {
    await replay(as, revokeCall, [[revokedId, live]]);
    expect(revokedAt(live)).toBeNull();
  }
  await replay(s.context, revokeCall, [[revokedId, live], [own, strangerProfile]]);
  expect(revokedAt(live)).toBeNull();
  await replay(a.context, revokeCall, [[revokedId, otherLink.id]]);
  expect(revokedAt(otherLink.id)).toBeNull();
  await replay(a.context, revokeCall, [[revokedId, strangerLink.id]]);
  expect(revokedAt(strangerLink.id)).toBeNull();
  await replay(a.context, revokeCall, [[revokedId, live], [own, other]]);
  expect(revokedAt(live)).toBeNull();
  await replay(a.context, revokeCall, [[revokedId, otherLink.id], [own, other]]);
  expect(revokedAt(otherLink.id)).not.toBeNull();
  await replay(a.context, revokeCall, [[revokedId, live]]);
  expect(revokedAt(live)).not.toBeNull();

  for (const { context } of [a, s, m, r]) await context.close();
  await out.close();
});

test('tạo liên kết thứ hai không gửi lại mã của liên kết thứ nhất lên máy chủ web', async ({ browser }) => {
  const owner = await ownerSession(browser);
  await openSharing(owner.page, selfProfileId(owner.owner.id));
  const first = tokenOf(await createLink(owner.page));
  const secondCall = captureAction(owner.page, () => createLink(owner.page).then(() => undefined));
  const call = await secondCall;
  expect(call.body).not.toContain(first);
  expect(call.body).toContain('minutes');
  await owner.context.close();
});
