import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Appointment } from '@smart-clinic/shared';

import { upcomingReminders } from './reminders.ts';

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

test('keeps the 60 earliest in order', () => {
  const visits = Array.from({ length: 40 }, (_, index) => visit({ id: String(index), appointmentDate: `2026-04-${String(40 - index > 30 ? 30 : 40 - index).padStart(2, '0')}` }));
  const reminders = list(visits, '2026-03-01T00:00:00Z');
  assert.equal(reminders.length, 60);
  assert.deepEqual(reminders, [...reminders].sort((a, b) => a.at - b.at));
  assert.equal(reminders[0].at, Date.parse('2026-03-31T02:00:00Z'));
});
