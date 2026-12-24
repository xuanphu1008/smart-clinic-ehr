import assert from 'node:assert/strict';
import { test } from 'node:test';

import { personTone } from './personTone.ts';

const ids = ['a', 'b', 'c', 'd', 'e', 'f', 'g'];

test('gives each of the first six people their own tone, then wraps', () => {
  const tones = ids.map((id) => personTone(ids, id));
  assert.equal(new Set(tones.slice(0, 6)).size, 6);
  assert.equal(tones[6], tones[0]);
});

test('an unknown profile is neutral', () => {
  assert.equal(personTone(ids, 'x'), 'neutral');
  assert.equal(personTone([], 'a'), 'neutral');
});
