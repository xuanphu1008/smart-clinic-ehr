import { expect, test, type Browser, type BrowserContext, type Page } from '@playwright/test';
import { configuredDelay, delayActions, submitExpectingErrors } from './support/actions';
import {
  type Account,
  adminRequest,
  createPatient,
  randomPassword,
  readDatabase,
  setActive,
  STAFF,
  staff,
  writeDatabase,
} from './support/local-stack';

const NOT_FOUND = 'Không tìm thấy trang';
const NO_ACCOUNT = 'Không có tài khoản bệnh nhân nào đã xác nhận email này.';
const OWNER_NAME = 'Chủ Hồ Sơ Thử';
const MEMBER_NAME = 'Người Thân Thử';
const CHILD_NAME = 'Bé Thử Nghiệm';

test.beforeEach(({ page }) => delayActions(page, configuredDelay()));

const notFoundHeading = (page: Page) => page.getByRole('heading', { level: 1, name: NOT_FOUND });

async function login(page: Page, { email, password }: Account) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Mật khẩu').fill(password);
  await page.getByRole('button', { name: 'Đăng nhập' }).click();
  await expect(page).toHaveURL('/patient');
}

async function session(browser: Browser, account: Account) {
  const context = await browser.newContext({ baseURL: 'http://localhost:3000', locale: 'vi-VN' });
  const page = await context.newPage();
  await login(page, account);
  return { context, page };
}

async function setName(id: string, fullName: string) {
  await adminRequest('PATCH', `/rest/v1/family_profiles?owner_user_id=eq.${id}&relationship=eq.self`, { full_name: fullName });
}

async function childProfile(ownerId: string, fullName = CHILD_NAME): Promise<string> {
  const [child] = await adminRequest('POST', '/rest/v1/family_profiles', {
    owner_user_id: ownerId,
    full_name: fullName,
    date_of_birth: '2020-01-01',
    gender: 'MALE',
    relationship: 'child',
  });
  return child.id;
}

function memberRow(profileId: string, userId: string) {
  return readDatabase(
    `select id, status from public.profile_members where profile_id = '${profileId}' and user_id = '${userId}' order by invited_at desc`,
  ) as { id: string; status: string }[];
}

const readCount = (profileId: string): number =>
  readDatabase(`select count(*)::int as n from public.audit_logs where action = 'READ' and profile_id = '${profileId}'`)[0].n;

async function invite(page: Page, email: string) {
  await page.getByLabel('Email người được mời').fill(email);
  await page.getByRole('button', { name: 'Gửi lời mời' }).click();
}

const sharingUrl = (profileId: string) => `/patient/profiles/${profileId}/sharing`;
const shared = (page: Page) => page.getByRole('heading', { name: 'Được chia sẻ với bạn' });
const invitationsHeading = (page: Page) => page.getByRole('heading', { name: 'Lời mời', exact: true });

async function createUnconfirmedPatient(): Promise<string> {
  const email = `unconfirmed-${randomPassword().slice(0, 8).toLowerCase().replace(/[^a-z0-9]/g, 'x')}@test.local`;
  await adminRequest('POST', '/auth/v1/admin/users', {
    email,
    password: randomPassword(),
    user_metadata: {
      full_name: 'Chưa Xác Nhận',
      date_of_birth: '1990-01-01',
      gender: 'MALE',
      consent_health_data: true,
      policy_version: '2026-12',
    },
  });
  return email;
}

test('mời, chấp nhận, xem, thu hồi', async ({ browser }) => {
  const owner = await createPatient();
  const member = await createPatient();
  await setName(owner.id, OWNER_NAME);
  await setName(member.id, MEMBER_NAME);
  const profileId = await childProfile(owner.id);
  writeDatabase(
    `insert into public.profile_allergies (profile_id, allergen_text, source, recorded_by) values ('${profileId}', 'Sữa bò', 'SELF_REPORTED', '${owner.id}')`,
  );
  const a = await session(browser, owner);
  const m = await session(browser, member);

  await a.page.goto(`/patient/profiles/${profileId}`);
  await a.page.getByRole('link', { name: 'Thành viên và chia sẻ' }).click();
  await expect(a.page).toHaveURL(sharingUrl(profileId));
  await expect(a.page.getByText('Người được mời sẽ xem được toàn bộ dữ liệu sức khỏe của hồ sơ này, không sửa được.')).toBeVisible();
  await expect(a.page.getByText('Chưa mời ai.')).toBeVisible();

  const reads = readCount(profileId);
  await invite(a.page, member.email);
  const list = a.page.getByRole('list').filter({ hasText: member.email });
  await expect(list.getByText(member.email)).toBeVisible();
  await expect(list.getByText('Chờ trả lời')).toBeVisible();
  await expect(a.page.getByText(MEMBER_NAME)).toHaveCount(0);
  await expect(a.page.getByLabel('Email người được mời')).toHaveValue('');
  expect(readCount(profileId)).toBe(reads);

  await m.page.goto('/patient');
  await expect(invitationsHeading(m.page)).toBeVisible();
  await expect(m.page.getByText(OWNER_NAME)).toBeVisible();
  await expect(m.page.getByText(CHILD_NAME).first()).toBeVisible();
  await expect(m.page.getByText('xem được toàn bộ dữ liệu sức khỏe')).toBeVisible();
  await expect(shared(m.page)).toHaveCount(0);
  await m.page.getByRole('button', { name: `Chấp nhận lời mời xem hồ sơ ${CHILD_NAME}` }).click();
  await expect(invitationsHeading(m.page)).toHaveCount(0);
  await expect(shared(m.page)).toBeVisible();
  await m.page.getByRole('link', { name: new RegExp(CHILD_NAME) }).click();
  await expect(m.page.getByText('Sữa bò')).toBeVisible();
  await expect(m.page.getByRole('link', { name: /^(Sửa|Thêm|Thành viên)/ })).toHaveCount(0);
  await expect(m.page.getByRole('button', { name: /^Xóa/ })).toHaveCount(0);
  await m.page.goto(sharingUrl(profileId));
  await expect(notFoundHeading(m.page)).toBeVisible();

  await a.page.reload();
  await expect(a.page.getByText(MEMBER_NAME)).toBeVisible();
  await expect(a.page.getByText('Đã liên kết')).toBeVisible();
  await a.page.getByRole('button', { name: `Thu hồi ${MEMBER_NAME}` }).click();
  const dialog = a.page.getByRole('alertdialog');
  await expect(dialog.getByRole('heading', { name: `Thu hồi quyền xem của ${MEMBER_NAME}?` })).toBeVisible();
  await dialog.getByRole('button', { name: 'Giữ lại' }).click();
  await expect(dialog).toHaveCount(0);
  expect(memberRow(profileId, member.id)[0].status).toBe('ACTIVE');
  await a.page.getByRole('button', { name: `Thu hồi ${MEMBER_NAME}` }).click();
  await dialog.getByRole('button', { name: 'Thu hồi', exact: true }).click();
  await expect(a.page.getByText('Chưa mời ai.')).toBeVisible();
  expect(memberRow(profileId, member.id)[0].status).toBe('REVOKED');

  await m.page.goto(`/patient/profiles/${profileId}`);
  await expect(notFoundHeading(m.page)).toBeVisible();
  await m.page.goto('/patient');
  await expect(shared(m.page)).toHaveCount(0);
  await a.context.close();
  await m.context.close();
});

test('từ chối rồi mời lại', async ({ browser }) => {
  const owner = await createPatient();
  const member = await createPatient();
  const profileId = await childProfile(owner.id);
  const a = await session(browser, owner);
  const m = await session(browser, member);

  await a.page.goto(sharingUrl(profileId));
  await invite(a.page, member.email);
  await expect(a.page.getByText(member.email)).toBeVisible();

  await m.page.goto('/patient');
  await m.page.getByRole('button', { name: `Từ chối lời mời xem hồ sơ ${CHILD_NAME}` }).click();
  await expect(invitationsHeading(m.page)).toHaveCount(0);
  await expect(shared(m.page)).toHaveCount(0);
  await expect(m.page.getByRole('link', { name: new RegExp(CHILD_NAME) })).toHaveCount(0);
  expect(memberRow(profileId, member.id)[0].status).toBe('DECLINED');

  await a.page.reload();
  await expect(a.page.getByText('Chưa mời ai.')).toBeVisible();
  await invite(a.page, member.email);
  await expect(a.page.getByText(member.email)).toBeVisible();
  await m.page.reload();
  await expect(invitationsHeading(m.page)).toBeVisible();
  await a.context.close();
  await m.context.close();
});

test('hai nút trả lời bị khóa trong lúc gửi', async ({ browser }) => {
  const owner = await createPatient();
  const member = await createPatient();
  const profileId = await childProfile(owner.id);
  writeDatabase(
    `insert into public.profile_members (profile_id, user_id, status, invited_by, invited_at) values ('${profileId}', '${member.id}', 'INVITED', '${owner.id}', now())`,
  );
  const m = await session(browser, member);
  await delayActions(m.page, 1500);
  await m.page.goto('/patient');
  const accept = m.page.getByRole('button', { name: /^Chấp nhận/ });
  const decline = m.page.getByRole('button', { name: /^Từ chối/ });
  await accept.click();
  await expect(accept).toBeDisabled();
  await expect(decline).toBeDisabled();
  await expect(invitationsHeading(m.page)).toHaveCount(0);
  expect(memberRow(profileId, member.id).map((row) => row.status)).toEqual(['ACTIVE']);
  await m.context.close();
});

test('lời mời bị thu hồi trong lúc đang xem', async ({ browser }) => {
  const owner = await createPatient();
  const member = await createPatient();
  const profileId = await childProfile(owner.id);
  writeDatabase(
    `insert into public.profile_members (profile_id, user_id, status, invited_by, invited_at) values ('${profileId}', '${member.id}', 'INVITED', '${owner.id}', now())`,
  );
  const m = await session(browser, member);
  await m.page.goto('/patient');
  await expect(invitationsHeading(m.page)).toBeVisible();
  writeDatabase(`update public.profile_members set status = 'REVOKED', revoked_at = now() where profile_id = '${profileId}'`);
  await m.page.getByRole('button', { name: /^Chấp nhận/ }).click();
  await expect(m.page.getByText('Lời mời không còn hiệu lực.')).toBeVisible();
  await expect(m.page.getByRole('button', { name: /^Chấp nhận/ })).toHaveCount(0);
  await expect(m.page.getByRole('link', { name: new RegExp(CHILD_NAME) })).toHaveCount(0);
  await m.context.close();
});

test('người không phải chủ gõ thẳng đường dẫn chia sẻ', async ({ browser }) => {
  const owner = await createPatient();
  const member = await createPatient();
  const stranger = await createPatient();
  const profileId = await childProfile(owner.id);
  await adminRequest('POST', '/rest/v1/profile_members', { profile_id: profileId, user_id: member.id, status: 'ACTIVE' });

  for (const account of [member, stranger]) {
    const { context, page } = await session(browser, account);
    await page.goto(sharingUrl(profileId));
    await expect(notFoundHeading(page)).toBeVisible();
    await page.goto(sharingUrl('khong-phai-id'));
    await expect(notFoundHeading(page)).toBeVisible();
    await context.close();
  }

  const { context, page } = await session(browser, owner);
  await page.goto(`/patient/profiles/${profileId}`);
  await expect(page.getByRole('link', { name: 'Thành viên và chia sẻ' })).toBeVisible();
  await context.close();

  const viewer = await session(browser, member);
  await viewer.page.goto(`/patient/profiles/${profileId}`);
  await expect(viewer.page.getByRole('heading', { level: 1, name: CHILD_NAME })).toBeVisible();
  await expect(viewer.page.getByRole('link', { name: 'Thành viên và chia sẻ' })).toHaveCount(0);
  await viewer.context.close();

  const receptionist = await staff('receptionist');
  const reception = await browser.newContext({ baseURL: 'http://localhost:3000', locale: 'vi-VN' });
  const receptionPage = await reception.newPage();
  await receptionPage.goto('/login');
  await receptionPage.getByLabel('Email').fill(receptionist.email);
  await receptionPage.getByLabel('Mật khẩu').fill(receptionist.password);
  await receptionPage.getByRole('button', { name: 'Đăng nhập' }).click();
  await expect(receptionPage).toHaveURL('/reception');
  await receptionPage.goto(sharingUrl(profileId));
  await expect(receptionPage).toHaveURL('/reception');
  await reception.close();
});

async function captureAction(page: Page, trigger: () => Promise<void>) {
  const requested = page.waitForRequest((r) => r.method() === 'POST' && 'next-action' in r.headers());
  await trigger();
  const request = await requested;
  return {
    url: request.url(),
    headers: { 'next-action': request.headers()['next-action'] ?? '', 'content-type': request.headers()['content-type'] ?? '' },
    body: request.postData() ?? '',
  };
}

test('gọi thẳng hành động khi không phải chủ', async ({ browser }) => {
  const owner = await createPatient();
  const member = await createPatient();
  const stranger = await createPatient();
  const target = await createPatient();
  const profileId = await childProfile(owner.id);
  const strangerProfile = await childProfile(stranger.id, 'Hồ Sơ Người Lạ');
  const a = await session(browser, owner);
  const s = await session(browser, stranger);
  const m = await session(browser, member);

  await a.page.goto(sharingUrl(profileId));
  const inviteCall = await captureAction(a.page, () => invite(a.page, member.email));
  await expect(a.page.getByText(member.email)).toBeVisible();
  const memberId = memberRow(profileId, member.id)[0].id;

  const replay = (as: BrowserContext, call: { url: string; headers: Record<string, string>; body: string }, swaps: [string, string][]) =>
    as.request.post(call.url, {
      headers: call.headers,
      data: swaps.reduce((body, [from, to]) => body.replaceAll(from, to), call.body),
    });

  for (const as of [s.context, m.context]) {
    await replay(as, inviteCall, [[member.email, target.email]]);
    expect(memberRow(profileId, target.id)).toEqual([]);
  }
  await replay(s.context, inviteCall, [
    [member.email, target.email],
    [profileId, strangerProfile],
  ]);
  expect(memberRow(strangerProfile, target.id).map((row) => row.status)).toEqual(['INVITED']);
  expect(memberRow(profileId, target.id)).toEqual([]);

  await m.page.goto('/patient');
  const respondCall = await captureAction(m.page, () =>
    m.page.getByRole('button', { name: /^Từ chối/ }).click(),
  );
  expect(memberRow(profileId, member.id)[0].status).toBe('DECLINED');
  await a.page.reload();
  await invite(a.page, member.email);
  await expect(a.page.getByText(member.email)).toBeVisible();
  const second = memberRow(profileId, member.id)[0];
  expect(second.status).toBe('INVITED');
  await replay(s.context, respondCall, [[memberId, second.id]]);
  expect(memberRow(profileId, member.id)[0].status).toBe('INVITED');

  await a.page.reload();
  const revokeCall = await captureAction(a.page, async () => {
    await a.page.getByRole('button', { name: `Thu hồi ${member.email}` }).click();
    await a.page.getByRole('alertdialog').getByRole('button', { name: 'Thu hồi', exact: true }).click();
  });
  await expect(a.page.getByText('Chưa mời ai.')).toBeVisible();
  const activeId = (await adminRequest('POST', '/rest/v1/profile_members', { profile_id: profileId, user_id: member.id, status: 'ACTIVE' }))[0].id;
  const revokeId = second.id;
  const swapped: [string, string][] = [[revokeId, activeId], [profileId, strangerProfile]];
  await replay(s.context, revokeCall, swapped);
  await replay(s.context, revokeCall, [[revokeId, activeId]]);
  await replay(m.context, revokeCall, [[revokeId, activeId]]);
  expect(memberRow(profileId, member.id).find((row) => row.id === activeId)?.status).toBe('ACTIVE');

  for (const { context } of [a, s, m]) await context.close();
});

test('email không mời được', async ({ browser }) => {
  const owner = await createPatient();
  const member = await createPatient();
  const profileId = await childProfile(owner.id);
  const unconfirmed = await createUnconfirmedPatient();
  await staff('receptionist');
  const a = await session(browser, owner);
  await a.page.goto(sharingUrl(profileId));
  const messages = new Set<string>();

  for (const email of ['khong-co-ai@test.local', STAFF.receptionist.email, unconfirmed]) {
    await invite(a.page, email);
    await expect(a.page.getByText(NO_ACCOUNT)).toBeVisible();
    messages.add((await a.page.getByRole('alert').filter({ hasText: NO_ACCOUNT }).textContent()) ?? '');
    await expect(a.page.getByLabel('Email người được mời')).toHaveValue(email);
  }
  expect(messages.size).toBe(1);
  expect(readDatabase(`select 1 from public.profile_members where profile_id = '${profileId}'`)).toEqual([]);

  await a.page.getByLabel('Email người được mời').fill(owner.email.toUpperCase());
  await submitExpectingErrors(a.page, 'Gửi lời mời');
  await expect(a.page.getByText('Đây là email của chính bạn.')).toBeVisible();

  await a.page.getByLabel('Email người được mời').fill('khong-phai-email');
  await submitExpectingErrors(a.page, 'Gửi lời mời');
  await expect(a.page.getByText('Email không hợp lệ.')).toBeVisible();
  await expect(a.page.getByLabel('Email người được mời')).toHaveAttribute('aria-invalid', 'true');

  await a.page.getByLabel('Email người được mời').fill(` ${member.email} `);
  await a.page.getByRole('button', { name: 'Gửi lời mời' }).click();
  await expect(a.page.getByRole('list').getByText(member.email)).toBeVisible();
  await invite(a.page, member.email);
  await expect(a.page.getByText('Người này đã được mời hoặc đã liên kết.')).toBeVisible();
  expect(memberRow(profileId, member.id)).toHaveLength(1);
  await a.context.close();
});

test('chủ bị khóa thì thành viên mất quyền', async ({ browser }) => {
  const owner = await createPatient();
  const member = await createPatient();
  const profileId = await childProfile(owner.id);
  await adminRequest('POST', '/rest/v1/profile_members', { profile_id: profileId, user_id: member.id, status: 'ACTIVE' });
  const m = await session(browser, member);

  await expect(shared(m.page)).toBeVisible();
  await setActive(owner.id, false);
  await m.page.reload();
  await expect(shared(m.page)).toHaveCount(0);
  await m.page.goto(`/patient/profiles/${profileId}`);
  await expect(notFoundHeading(m.page)).toBeVisible();

  await setActive(owner.id, true);
  await m.page.goto('/patient');
  await expect(shared(m.page)).toBeVisible();
  await m.page.goto(`/patient/profiles/${profileId}`);
  await expect(m.page.getByRole('heading', { level: 1, name: CHILD_NAME })).toBeVisible();
  await m.context.close();
});

test('tên và email dài không làm tràn hộp thoại ở màn hình điện thoại', async ({ browser }) => {
  const owner = await createPatient();
  const profileId = await childProfile(owner.id);
  const longEmail = `${'e'.repeat(42)}${randomPassword().slice(0, 8).toLowerCase().replace(/[^a-z0-9]/g, 'x')}@test.local`;
  const longName = 'N'.repeat(60);
  const invited = await adminRequest('POST', '/auth/v1/admin/users', {
    email: longEmail,
    password: randomPassword(),
    email_confirm: true,
    user_metadata: { full_name: 'Ai Đó', date_of_birth: '1990-01-01', gender: 'MALE', consent_health_data: true, policy_version: '2026-12' },
  });
  const linked = await createPatient();
  await setName(linked.id, longName);
  await adminRequest('POST', '/rest/v1/profile_members', { profile_id: profileId, user_id: linked.id, status: 'ACTIVE', invited_at: new Date().toISOString() });

  const context = await browser.newContext({ baseURL: 'http://localhost:3000', locale: 'vi-VN', viewport: { width: 375, height: 812 } });
  const page = await context.newPage();
  await login(page, owner);
  await page.goto(sharingUrl(profileId));
  await invite(page, longEmail);
  await expect(page.getByText(longEmail).first()).toBeVisible();
  expect(invited.id).toBeTruthy();

  for (const label of [longEmail, longName]) {
    await page.getByRole('button', { name: `Thu hồi ${label}` }).click();
    const dialog = page.getByRole('alertdialog');
    await expect(dialog.getByRole('heading')).toContainText(label);
    await expect(dialog.getByRole('button', { name: 'Giữ lại' })).toBeInViewport({ ratio: 1 });
    await expect(dialog.getByRole('button', { name: 'Thu hồi', exact: true })).toBeInViewport({ ratio: 1 });
    expect(await dialog.evaluate((element) => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(0);
    await dialog.getByRole('button', { name: 'Giữ lại' }).click();
    await expect(dialog).toHaveCount(0);
  }
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
  await context.close();
});
