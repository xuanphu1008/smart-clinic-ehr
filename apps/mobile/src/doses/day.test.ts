import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { Dose } from '@smart-clinic/shared';

import { groupByTime, shiftDate } from './day.ts';

test('doses at the same time stay together, in order', () => {
  const dose = (id: string, time: string) => ({ id, time }) as Dose;
  const groups = groupByTime([dose('a', '08:00'), dose('b', '08:00'), dose('c', '20:00')]);
  assert.deepEqual(
    groups.map(({ time, doses }) => [time, doses.map(({ id }) => id)]),
    [['08:00', ['a', 'b']], ['20:00', ['c']]],
  );
});

test('dates move across months and years', () => {
  assert.equal(shiftDate('2026-12-31', 1), '2027-01-01');
  assert.equal(shiftDate('2026-03-01', -1), '2026-02-28');
});
