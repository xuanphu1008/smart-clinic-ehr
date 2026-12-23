import assert from 'node:assert/strict';
import { test } from 'node:test';

import { groupSlots } from './slots.ts';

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
