import assert from 'node:assert/strict';
import { test } from 'node:test';

import { groupByDay, nextVisit, splitVisits } from './visits.ts';

const visit = (id: string, appointmentDate: string, slotStartTime: string, status = 'CONFIRMED') =>
  ({ id, appointmentDate, slotStartTime, status }) as Parameters<typeof nextVisit>[0][number];

test('picks the earliest open visit from today on', () => {
  const visits = [
    visit('later', '2026-12-30', '08:00:00'),
    visit('afternoon', '2026-12-25', '14:00:00'),
    visit('morning', '2026-12-25', '08:30:00'),
    visit('stale', '2026-12-20', '08:00:00'),
  ];
  assert.equal(nextVisit(visits, '2026-12-24')?.id, 'morning');
});

test('a visit in progress today still counts', () => {
  assert.equal(nextVisit([visit('testing', '2026-12-24', '07:00:00', 'TESTING')], '2026-12-24')?.id, 'testing');
});

test('finished, cancelled and missed visits are not upcoming', () => {
  const visits = ['COMPLETED', 'CANCELLED', 'NO_SHOW', 'PENDING'].map((status) => visit(status, '2026-12-25', '08:00:00', status));
  assert.equal(nextVisit(visits, '2026-12-24'), undefined);
  assert.equal(nextVisit([], '2026-12-24'), undefined);
});

test('splits visits into upcoming first-to-last and past last-to-first', () => {
  const { upcoming, past } = splitVisits(
    [
      visit('old', '2026-11-01', '08:00:00', 'COMPLETED'),
      visit('far', '2026-12-30', '08:00:00'),
      visit('cancelled', '2026-12-28', '08:00:00', 'CANCELLED'),
      visit('near', '2026-12-24', '15:00:00', 'CHECKED_IN'),
      visit('stale', '2026-12-20', '08:00:00'),
    ],
    '2026-12-24',
  );
  assert.deepEqual(upcoming.map(({ id }) => id), ['near', 'far']);
  assert.deepEqual(past.map(({ id }) => id), ['cancelled', 'stale', 'old']);
});

test('groups visits by day, days and times in order', () => {
  const days = groupByDay([visit('c', '2026-12-26', '19:00:00'), visit('b', '2026-12-24', '19:30:00'), visit('a', '2026-12-24', '19:00:00')]);
  assert.deepEqual(
    days.map(({ date, visits }) => [date, visits.map(({ id }) => id)]),
    [
      ['2026-12-24', ['a', 'b']],
      ['2026-12-26', ['c']],
    ],
  );
  assert.deepEqual(groupByDay([]), []);
});
