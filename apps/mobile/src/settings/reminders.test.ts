import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Appointment } from '@smart-clinic/shared';

import { doseReminders, earliestReminders, openedDose, upcomingReminders } from './reminders.ts';

const visit = (patch: Partial<Appointment> = {}) =>
  ({ id: 'a1', profileId: 'p1', status: 'CONFIRMED', appointmentDate: '2026-03-10', slotStartTime: '09:00:00', doctorFullName: 'Trần Văn B', specialtyName: 'Nội khoa', ...patch }) as Appointment;

const both = { remindDay: true, remindHours: true };
const list = (visits: Appointment[], now: string, preferences = both) => upcomingReminders({ visits, ownedIds: ['p1'], preferences, now: Date.parse(now) });

test('both reminders at the right instants, without names', () => {
  assert.deepEqual(list([visit()], '2026-03-01T00:00:00Z'), [
    { appointmentId: 'a1', at: Date.parse('2026-03-09T02:00:00Z'), body: 'Bạn có lịch khám lúc 09:00 ngày mai. Mở ứng dụng để xem phiếu.' },
    { appointmentId: 'a1', at: Date.parse('2026-03-10T00:00:00Z'), body: 'Bạn có lịch khám lúc 09:00 hôm nay. Mở ứng dụng để xem phiếu.' },
  ]);
  assert.equal(list([visit({ slotStartTime: '09:00' })], '2026-03-01T00:00:00Z')[0].at, Date.parse('2026-03-09T02:00:00Z'));
});

test('past reminders are skipped', () => {
  assert.deepEqual(list([visit()], '2026-03-10T00:30:00Z'), []);
  assert.deepEqual(list([visit()], '2026-03-10T00:00:00Z'), []);
  assert.deepEqual(
    list([visit()], '2026-03-09T23:00:00Z').map(({ at }) => at),
    [Date.parse('2026-03-10T00:00:00Z')],
  );
});

test('only confirmed visits of owned profiles, and only chosen reminders', () => {
  assert.deepEqual(list([visit({ status: 'CANCELLED' }), visit({ status: 'CHECKED_IN' }), visit({ profileId: 'p2' })], '2026-03-01T00:00:00Z'), []);
  assert.deepEqual(list([visit()], '2026-03-01T00:00:00Z', { remindDay: false, remindHours: false }), []);
  assert.equal(list([visit()], '2026-03-01T00:00:00Z', { remindDay: false, remindHours: true }).length, 1);
});

const slot = (at: string, doseIds = ['d1'], profileId = 'p1') => ({ profileId, at, doseIds });
const people = [
  { id: 'p1', name: 'Lan' },
  { id: 'p2', name: 'Bé' },
];
const doses = (slots: ReturnType<typeof slot>[], ids = ['p1', 'p2']) => doseReminders({ userId: 'u1', slots, people, ids, now: Date.parse('2026-03-10T01:00:00Z') });

test('one dose reminder per profile and time, with a count and no drug name', () => {
  assert.deepEqual(doses([slot('2026-03-10T17:30:00+00:00', ['d1', 'd2', 'd3'])]), [
    { userId: 'u1', profileId: 'p1', date: '2026-03-11', doseIds: ['d1', 'd2', 'd3'], at: Date.parse('2026-03-10T17:30:00Z'), body: '00:30 – Lan: 3 thuốc. Mở ứng dụng để xem thuốc.' },
  ]);
});

test('dose reminders skip past times, profiles turned off and unknown profiles', () => {
  assert.deepEqual(doses([slot('2026-03-10T01:00:00Z'), slot('2026-03-10T00:30:00Z'), slot('2026-03-10T05:00:00Z', ['d1'], 'p9')], ['p1', 'p2', 'p9']), []);
  assert.deepEqual(doses([slot('2026-03-10T05:00:00Z', ['d1'], 'p2')], ['p1']), []);
});

test('visit and dose reminders share one limit, earliest first', () => {
  const many = doses(Array.from({ length: 70 }, (_, index) => slot(new Date(Date.parse('2026-03-20T00:00:00Z') - index * 3_600_000).toISOString())));
  const visits = list([visit()], '2026-03-01T00:00:00Z', { remindDay: false, remindHours: true });
  const merged = earliestReminders([...many, ...visits]);
  assert.equal(merged.length, 60);
  assert.equal(merged[0], visits[0]);
  assert.deepEqual(merged, [...merged].sort((a, b) => a.at - b.at));
});

test('reads a pressed dose notification and ignores anything else', () => {
  const data = { userId: 'u1', profileId: 'p1', date: '2026-03-10', doseIds: ['d1', 'd2'] };
  assert.deepEqual(openedDose(data, 'TAKEN'), { ...data, answer: 'TAKEN' });
  assert.deepEqual(openedDose(data, 'SKIPPED'), { ...data, answer: 'SKIPPED' });
  assert.deepEqual(openedDose(data, 'expo.modules.notifications.actions.DEFAULT'), { ...data, answer: null });
  for (const wrong of [undefined, {}, { appointmentId: 'a1' }, { ...data, doseIds: 'd1' }, { ...data, doseIds: [1] }, { ...data, userId: undefined }]) assert.equal(openedDose(wrong, 'TAKEN'), null);
});

test('keeps the 60 earliest in order', () => {
  const visits = Array.from({ length: 40 }, (_, index) => visit({ id: String(index), appointmentDate: `2026-04-${String(40 - index > 30 ? 30 : 40 - index).padStart(2, '0')}` }));
  const reminders = earliestReminders(list(visits, '2026-03-01T00:00:00Z'));
  assert.equal(reminders.length, 60);
  assert.deepEqual(reminders, [...reminders].sort((a, b) => a.at - b.at));
  assert.equal(reminders[0].at, Date.parse('2026-03-31T02:00:00Z'));
});
