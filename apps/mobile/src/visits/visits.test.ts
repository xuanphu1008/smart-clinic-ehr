import assert from 'node:assert/strict';
import { test } from 'node:test';

import { nextVisit } from './visits.ts';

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
