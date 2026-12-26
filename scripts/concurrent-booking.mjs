import { spawn, execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SUPABASE_CLI = path.join(REPO_ROOT, 'node_modules/supabase/dist/supabase.js');
const N = Number(process.env.CONCURRENT_BOOKINGS ?? process.argv[2] ?? 8);

function write(sql) {
  return execFileSync(process.execPath, [SUPABASE_CLI, 'db', 'query', sql], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
}

function readJson(sql) {
  const output = execFileSync(process.execPath, [SUPABASE_CLI, 'db', 'query', '--read-only', '-o', 'json', sql], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const parsed = JSON.parse(output);
  return parsed.rows ?? parsed;
}

function runChild(sql) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [SUPABASE_CLI, 'db', 'query', sql], {
      cwd: REPO_ROOT,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => { stdout += chunk; });
    child.stderr.on('data', (chunk) => { stderr += chunk; });
    child.on('close', (code) => resolve({ code, stdout, stderr }));
  });
}

async function openAndHold(sql) {
  const opened = runChild(sql);
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const [{ held }] = readJson(`select exists (select 1 from pg_stat_activity where wait_event = 'PgSleep') as held;`);
    if (held) return { opened };
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  const { code, stdout } = await opened;
  console.error(`Lenh dau khong giu giao dich: exit ${code} ${stdout}`);
  process.exit(1);
}

function insertAuthUser(id, email, appRole, fullName) {
  write(`insert into auth.users (
    instance_id, id, aud, role, email, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change, email_change_token_new
  ) values (
    '00000000-0000-0000-0000-000000000000', '${id}', 'authenticated', 'authenticated', '${email}', now(),
    jsonb_build_object('provider', 'email', 'providers', jsonb_build_array('email'), 'app_role', '${appRole}', 'full_name', '${fullName}'),
    '{}', now(), now(), '', '', '', ''
  );`);
}

async function main() {
  const stamp = randomUUID().slice(0, 8);

  const specialtyId = randomUUID();
  write(`insert into public.specialties (id, code, name) values ('${specialtyId}', 'CONC-${stamp}', 'Chuyen khoa kiem thu dong thoi');`);

  const doctorUserId = randomUUID();
  insertAuthUser(doctorUserId, `concurrency-doctor-${stamp}@test.local`, 'doctor', 'Bac Si Kiem Thu Dong Thoi');

  const doctorId = randomUUID();
  write(`insert into public.doctors (id, user_id, specialty_id) values ('${doctorId}', '${doctorUserId}', '${specialtyId}');`);

  const receptionistUserId = randomUUID();
  insertAuthUser(receptionistUserId, `concurrency-receptionist-${stamp}@test.local`, 'receptionist', 'Le Tan Kiem Thu Dong Thoi');

  const [{ d: slotDate, dow: dayOfWeek }] = readJson(
    `select ((now() at time zone 'Asia/Ho_Chi_Minh')::date + 1) as d, extract(dow from ((now() at time zone 'Asia/Ho_Chi_Minh')::date + 1))::int as dow;`,
  );

  write(`insert into public.doctor_schedules (doctor_id, day_of_week, start_time, end_time, slot_duration_minutes, max_patients_per_slot)
    values ('${doctorId}', ${dayOfWeek}, '08:00:00', '08:30:00', 30, 1);`);

  const profileIds = Array.from({ length: N }, () => randomUUID());
  for (const [index, profileId] of profileIds.entries()) {
    write(`insert into public.family_profiles (id, full_name, date_of_birth, gender, relationship, phone)
      values ('${profileId}', 'Benh Nhan Vang Lai ${stamp}-${index}', '1990-01-01', 'MALE', 'other', '09${stamp}${index}');`);
  }

  const bookingSqlFor = (profileId) => `
    select public.book_appointment('${profileId}', '${doctorId}', '${slotDate}', '08:00:00', null)
    from (select set_config('request.jwt.claims', '{"sub":"${receptionistUserId}","role":"authenticated","user_role":"receptionist"}', true)) as _cfg;
  `;

  const results = await Promise.allSettled(profileIds.map((profileId) => runChild(bookingSqlFor(profileId))));

  let successCount = 0;
  let slotFullCount = 0;
  const unexpected = [];

  for (const result of results) {
    if (result.status !== 'fulfilled') {
      unexpected.push(`promise rejected: ${result.reason}`);
      continue;
    }
    const { code, stdout, stderr } = result.value;
    let parsed;
    try {
      parsed = JSON.parse(stdout);
    } catch {
      unexpected.push(`exit ${code} stdout khong phai JSON: ${stdout.trim()} stderr=${stderr.trim()}`);
      continue;
    }
    if (code === 0 && typeof parsed.rows?.[0]?.book_appointment === 'string') {
      successCount += 1;
    } else if (code !== 0 && parsed.error?.message?.endsWith('error: SLOT_FULL')) {
      slotFullCount += 1;
    } else {
      unexpected.push(`exit ${code} stdout=${stdout.trim()} stderr=${stderr.trim()}`);
    }
  }

  console.log(`N=${N} success=${successCount} SLOT_FULL=${slotFullCount} unexpected=${unexpected.length}`);

  if (unexpected.length > 0) {
    console.error('Co ket qua khong mong doi:');
    for (const line of unexpected) console.error(`  - ${line}`);
    process.exit(1);
  }
  if (successCount !== 1 || slotFullCount !== N - 1) {
    console.error(`Ket qua sai: can dung 1 thanh cong va ${N - 1} SLOT_FULL, nhan duoc ${successCount} thanh cong va ${slotFullCount} SLOT_FULL.`);
    process.exit(1);
  }

  console.log('Dat trung slot dong thoi: dung 1 thanh cong, con lai deu SLOT_FULL.');

  const adminUserId = randomUUID();
  insertAuthUser(adminUserId, `concurrency-admin-${stamp}@test.local`, 'admin', 'Quan Tri Kiem Thu Dong Thoi');
  const raceDoctorUserId = randomUUID();
  insertAuthUser(raceDoctorUserId, `concurrency-doctor-b-${stamp}@test.local`, 'doctor', 'Bac Si Kiem Thu Dong Thoi B');
  const raceDoctorId = randomUUID();
  write(`insert into public.doctors (id, user_id, specialty_id) values ('${raceDoctorId}', '${raceDoctorUserId}', '${specialtyId}');`);
  const scheduleId = randomUUID();
  write(`insert into public.doctor_schedules (id, doctor_id, day_of_week, start_time, end_time, slot_duration_minutes, max_patients_per_slot)
    values ('${scheduleId}', '${raceDoctorId}', ${dayOfWeek}, '08:00:00', '10:00:00', 30, 5);`);

  const as = (userId, role, call) => `select ${call} from (select set_config('request.jwt.claims', '{"sub":"${userId}","role":"authenticated","user_role":"${role}"}', true)) as _cfg;`;
  const book = (profileId, slot) => `public.book_appointment('${profileId}', '${raceDoctorId}', '${slotDate}', '${slot}', null)`;

  async function whileBookingIsOpen(label, profileId, call, role, userId, expected) {
    const first = await openAndHold(as(receptionistUserId, 'receptionist', `${book(profileId, '08:00:00')}, pg_sleep(10)`));
    const second = await runChild(as(userId, role, call));
    const opened = await first.opened;
    const message = second.code === 0 ? 'thanh cong' : JSON.parse(second.stdout).error?.message;
    if (opened.code !== 0 || !message?.endsWith(expected)) {
      console.error(`${label}: can ${expected}, nhan duoc ${message}; lan dat dau exit ${opened.code} ${opened.stdout}`);
      process.exit(1);
    }
    console.log(`${label}: ${expected}.`);
    write(`update public.appointments set status = 'CANCELLED', cancel_reason = 'kiem thu', cancelled_by = '${adminUserId}' where doctor_id = '${raceDoctorId}';`);
  }

  const [racer] = profileIds;
  await whileBookingIsOpen('Hai lan dat cung luc cua mot ho so', racer, book(racer, '08:30:00'), 'receptionist', receptionistUserId, 'DUPLICATE_DOCTOR_SAME_DAY');
  await whileBookingIsOpen('Doi do dai luot kham luc dang dat', racer, `public.save_doctor_schedule('${raceDoctorId}', ${dayOfWeek}::smallint, '08:00', '10:00', 20::smallint, 5::smallint, '${scheduleId}')`, 'admin', adminUserId, 'SCHEDULE_CHANGE_BREAKS_BOOKING');
  await whileBookingIsOpen('Them ngay nghi luc dang dat', racer, `public.add_schedule_exception('${raceDoctorId}', '${slotDate}', 'kiem thu')`, 'admin', adminUserId, 'EXCEPTION_CONFLICTS_WITH_BOOKINGS');
  await whileBookingIsOpen('Tat ca lam viec luc dang dat', racer, `public.deactivate_doctor_schedule('${scheduleId}')`, 'admin', adminUserId, 'SCHEDULE_HAS_BOOKINGS');

  async function whileFirstIsOpen(label, first, second, expected) {
    const opening = await openAndHold(first);
    const blocked = await runChild(second);
    const opened = await opening.opened;
    const message = blocked.code === 0 ? 'thanh cong' : JSON.parse(blocked.stdout).error?.message;
    if (opened.code !== 0 || !message?.endsWith(expected)) {
      console.error(`${label}: can ${expected}, nhan duoc ${message}; lenh dau exit ${opened.code} ${opened.stdout}`);
      process.exit(1);
    }
    console.log(`${label}: ${expected}.`);
  }

  function linkable(label) {
    const userId = randomUUID();
    write(`insert into auth.users (instance_id, id, aud, role, email, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new)
      values ('00000000-0000-0000-0000-000000000000', '${userId}', 'authenticated', 'authenticated', 'concurrency-${label}-${stamp}@test.local', now(), '{}',
      '{"full_name":"Benh Nhan Dong Thoi","date_of_birth":"1990-01-01","gender":"MALE","consent_health_data":true,"policy_version":"2026-12"}', now(), now(), '', '', '', '');`);
    const [{ id: selfId }] = readJson(`select id from public.family_profiles where owner_user_id = '${userId}';`);
    return { userId, selfId };
  }
  const link = (profileId, selfId) => `public.link_walk_in_profile('${profileId}', '${selfId}', 'self')`;

  const saver = linkable('saver');
  await whileFirstIsOpen(
    'Benh nhan luu di ung luc dang gan ho so',
    as(receptionistUserId, 'receptionist', `${link(profileIds[1], saver.selfId)}, pg_sleep(10)`),
    as(saver.userId, 'patient', `public.save_profile_allergy('${saver.selfId}', 'Kiem thu')`),
    'PROFILE_REMOVED',
  );

  const leaver = linkable('leaver');
  const requestId = randomUUID();
  write(`insert into public.account_deletion_requests (id, user_id) values ('${requestId}', '${leaver.userId}');`);
  await whileFirstIsOpen(
    'Gan ho so luc dang xoa tai khoan',
    as(adminUserId, 'admin', `public.complete_account_deletion('${requestId}'), pg_sleep(10)`),
    as(receptionistUserId, 'receptionist', link(profileIds[2], leaver.selfId)),
    'ACCOUNT_NOT_LINKABLE',
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
