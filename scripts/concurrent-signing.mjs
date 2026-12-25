import { spawn, execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SUPABASE_CLI = path.join(REPO_ROOT, 'node_modules/supabase/dist/supabase.js');
const ROUNDS = Number(process.env.CONCURRENT_SIGNING_ROUNDS ?? process.argv[2] ?? 3);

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

function insertAuthUser(id, email, fullName) {
  write(`insert into auth.users (
    instance_id, id, aud, role, email, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change, email_change_token_new
  ) values (
    '00000000-0000-0000-0000-000000000000', '${id}', 'authenticated', 'authenticated', '${email}', now(),
    jsonb_build_object('provider', 'email', 'providers', jsonb_build_array('email'), 'app_role', 'doctor', 'full_name', '${fullName}'),
    '{}', now(), now(), '', '', '', ''
  );`);
}

function setup(stamp, ids) {
  write(`insert into public.specialties (id, code, name) values ('${ids.specialty}', 'SIGN-${stamp}', 'Chuyen khoa kiem thu ky');`);
  write(`insert into public.icd10_codes (code, name_vi) values ('SIGN-${stamp}', 'Ma kiem thu ky');`);
  for (const [index, doctor] of ids.doctors.entries()) {
    insertAuthUser(doctor.userId, `concurrency-signer-${stamp}-${index}@test.local`, 'Bac Si Kiem Thu Ky');
    write(`insert into public.doctors (id, user_id, specialty_id) values ('${doctor.id}', '${doctor.userId}', '${ids.specialty}');`);
  }
}

function prepareRound(stamp, ids, round) {
  const profileId = randomUUID();
  ids.profiles.push(profileId);
  write(`insert into public.family_profiles (id, full_name, date_of_birth, gender, relationship, phone)
    values ('${profileId}', 'Benh Nhan Ky ${stamp}-${round}', '1990-01-01', 'MALE', 'other', '08${stamp}${round}');`);

  return ['Coumadin', 'Aspirin'].map((brand, index) => {
    const doctor = ids.doctors[index];
    const appointmentId = randomUUID();
    const recordId = randomUUID();
    const prescriptionId = randomUUID();
    const code = `${stamp}${round}${index}`.toUpperCase();
    write(`insert into public.appointments (id, booking_code, profile_id, doctor_id, appointment_date, slot_start_time, slot_end_time, status)
      values ('${appointmentId}', 'S${code}', '${profileId}', '${doctor.id}', (now() at time zone 'Asia/Ho_Chi_Minh')::date, '08:00', '08:30', 'IN_CONSULTATION');`);
    write(`insert into public.medical_records (id, appointment_id, profile_id, doctor_id, icd10_code)
      values ('${recordId}', '${appointmentId}', '${profileId}', '${doctor.id}', 'SIGN-${stamp}');`);
    write(`insert into public.prescriptions (id, prescription_code, medical_record_id, profile_id, doctor_id, source_type)
      values ('${prescriptionId}', 'RX${code}', '${recordId}', '${profileId}', '${doctor.id}', 'E_PRESCRIPTION');`);
    write(`insert into public.prescription_items (prescription_id, position, drug_id, drug_name_raw, dose_quantity, dose_unit, frequency_per_day, time_slots, duration_days, total_quantity)
      select '${prescriptionId}', 1, d.id, d.brand_name || ' ' || d.strength, 1, d.unit, 1, array['08:00']::time[], 5, 5
      from public.drugs d where d.brand_name = '${brand}';`);
    return { appointmentId, userId: doctor.userId };
  });
}

function cleanup(stamp, ids) {
  const profiles = ids.profiles.map((id) => `'${id}'`).join(',') || 'null';
  const users = ids.doctors.map((doctor) => `'${doctor.userId}'`).join(',');
  const doctors = ids.doctors.map((doctor) => `'${doctor.id}'`).join(',');
  write(`do $$
  begin
    set local session_replication_role = replica;
    delete from public.medication_logs where profile_id in (${profiles});
    delete from public.prescription_items where prescription_id in (select id from public.prescriptions where profile_id in (${profiles}));
    delete from public.prescriptions where profile_id in (${profiles});
    delete from public.medical_records where profile_id in (${profiles});
    delete from public.notification_outbox where profile_id in (${profiles});
    delete from public.appointments where profile_id in (${profiles});
    delete from public.family_profiles where id in (${profiles});
    delete from public.doctors where id in (${doctors});
    delete from public.users where id in (${users});
    delete from auth.users where id in (${users});
    delete from public.specialties where id = '${ids.specialty}';
    delete from public.icd10_codes where code = 'SIGN-${stamp}';
  end $$;`);
}

function prepareSignedVisit(stamp, ids) {
  const profileId = randomUUID();
  const appointmentId = randomUUID();
  const [doctor] = ids.doctors;
  ids.profiles.push(profileId);
  write(`insert into public.family_profiles (id, full_name, date_of_birth, gender, relationship, phone)
    values ('${profileId}', 'Benh Nhan Ky ${stamp}-late', '1990-01-01', 'MALE', 'other', '08${stamp}9');`);
  write(`insert into public.appointments (id, booking_code, profile_id, doctor_id, appointment_date, slot_start_time, slot_end_time, status, completed_at)
    values ('${appointmentId}', 'L${stamp.toUpperCase()}', '${profileId}', '${doctor.id}', (now() at time zone 'Asia/Ho_Chi_Minh')::date, '08:00', '08:30', 'COMPLETED', now());`);
  write(`insert into public.medical_records (appointment_id, profile_id, doctor_id, icd10_code, signed_at)
    values ('${appointmentId}', '${profileId}', '${doctor.id}', 'SIGN-${stamp}', now());`);
  return { appointmentId, userId: doctor.userId };
}

const signCall = ({ appointmentId }) => `public.sign_encounter('${appointmentId}')`;
const lateCall = ({ appointmentId }) => `public.prescribe_after_signing('${appointmentId}', (
  select jsonb_build_array(jsonb_build_object('drug_id', d.id, 'dose_quantity', 1, 'time_slots', array['08:00'], 'duration_days', 5))
  from public.drugs d where d.brand_name = 'Panadol'))`;

const racingSql = (call, { userId }, startAt) => `
  select ${call} as signed, pg_sleep(1)
  from (select set_config('request.jwt.claims', '{"sub":"${userId}","role":"authenticated","user_role":"doctor"}', true), pg_sleep_until('${startAt}')) as _cfg;
`;

async function race(label, encounters, callFor, loserCode) {
  const [{ t: startAt }] = readJson(`select (clock_timestamp() + interval '6 seconds')::text as t;`);
  const results = await Promise.all(encounters.map((encounter) => runChild(racingSql(callFor(encounter), encounter, startAt))));

  let signed = 0;
  let blocked = 0;
  const unexpected = [];
  for (const { code, stdout, stderr } of results) {
    let parsed;
    try {
      parsed = JSON.parse(stdout);
    } catch {
      unexpected.push(`exit ${code} stdout khong phai JSON: ${stdout.trim()} stderr=${stderr.trim()}`);
      continue;
    }
    if (code === 0 && parsed.rows?.[0]?.signed) {
      signed += 1;
    } else if (code !== 0 && parsed.error?.message?.endsWith(`error: ${loserCode}`)) {
      blocked += 1;
    } else {
      unexpected.push(`exit ${code} stdout=${stdout.trim()} stderr=${stderr.trim()}`);
    }
  }

  console.log(`${label} signed=${signed} ${loserCode}=${blocked} unexpected=${unexpected.length}`);
  for (const line of unexpected) console.error(`  - ${line}`);
  return signed === 1 && blocked === 1;
}

async function main() {
  const stamp = randomUUID().slice(0, 8);
  const ids = {
    specialty: randomUUID(),
    doctors: [0, 1].map(() => ({ id: randomUUID(), userId: randomUUID() })),
    profiles: [],
  };
  let passed = true;
  try {
    setup(stamp, ids);
    for (let round = 1; round <= ROUNDS; round += 1) {
      const encounters = prepareRound(stamp, ids, round);
      passed = (await race(`round=${round}`, encounters, signCall, 'OVERRIDE_REASON_REQUIRED')) && passed;
    }
    const visit = prepareSignedVisit(stamp, ids);
    passed = (await race('late', [visit, visit], lateCall, 'PRESCRIPTION_ALREADY_ISSUED')) && passed;
  } finally {
    cleanup(stamp, ids);
  }

  if (!passed) {
    console.error('Ket qua sai: moi vong can dung 1 lan ky duoc va 1 lan bi chan dung ma loi.');
    process.exit(1);
  }
  console.log('Ky dong thoi don xung dot: ca sau luon thay don cua ca truoc. Ke don sau ky hai lan cung luc: chi mot don duoc ky.');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
