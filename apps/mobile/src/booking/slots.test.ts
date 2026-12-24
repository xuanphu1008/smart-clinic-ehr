import assert from 'node:assert/strict';
import { test } from 'node:test';

import { earliest, groupSlots, isSlotGone } from './slots.ts';

const slot = (start: string) => ({ start, end: start, remaining: 1 });

test('groups slots by part of the day and drops empty parts', () => {
  const groups = groupSlots([slot('08:00:00'), slot('11:45:00'), slot('12:00:00'), slot('17:45:00')]);
  assert.deepEqual(
    groups.map(({ title, slots }) => [title, slots.map(({ start }) => start)]),
    [
      ['Buổi sáng', ['08:00:00', '11:45:00']],
      ['Buổi chiều', ['12:00:00', '17:45:00']],
    ],
  );
});

test('evening starts at 18:00', () => {
  assert.deepEqual(groupSlots([slot('18:00:00')]).map(({ title }) => title), ['Buổi tối']);
});

test('earliest takes the first open slots of the first day that has any', () => {
  const full = { ...slot('08:00:00'), remaining: 0 };
  const days = [
    { date: '2026-12-25', slots: [full] },
    { date: '2026-12-26', slots: [full, slot('08:30:00'), slot('09:00:00'), slot('09:30:00'), slot('10:00:00')] },
    { date: '2026-12-27', slots: [slot('07:00:00')] },
  ];
  assert.deepEqual(earliest(days), { date: '2026-12-26', slots: [slot('08:30:00'), slot('09:00:00'), slot('09:30:00')] });
  assert.equal(earliest(days, 1)?.slots.length, 1);
  assert.equal(earliest([days[0]]), undefined);
  assert.equal(earliest([]), undefined);
});

test('only SLOT_ errors mean the slot is gone', () => {
  assert.equal(isSlotGone({ message: 'SLOT_FULL' }), true);
  assert.equal(isSlotGone(new Error('SLOT_ON_LEAVE')), true);
  assert.equal(isSlotGone({ message: 'DUPLICATE_BOOKING' }), false);
  assert.equal(isSlotGone(null), false);
});
