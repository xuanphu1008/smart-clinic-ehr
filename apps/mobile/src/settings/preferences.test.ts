import assert from 'node:assert/strict';
import { test } from 'node:test';

import { DEFAULTS, parsePreferences, shouldLock } from './preferences.ts';

test('nothing saved or unreadable gives the defaults', () => {
  assert.deepEqual(DEFAULTS, { lock: false, lockAfter: 60, hide: false, remindDay: false, remindHours: false, remindDoses: [] });
  for (const raw of [null, '', '{broken', 'null', '7', '"lock"', '[true]', 'true']) assert.deepEqual(parsePreferences(raw), DEFAULTS, String(raw));
});

test('saved choices are kept', () => {
  const saved = { lock: true, lockAfter: 0, hide: true, remindDay: true, remindHours: true, remindDoses: ['p1'] };
  assert.deepEqual(parsePreferences(JSON.stringify(saved)), saved);
  assert.equal(parsePreferences('{"lockAfter":300}').lockAfter, 300);
});

test('a wrong field falls back alone', () => {
  const parsed = parsePreferences('{"lock":"yes","lockAfter":30,"hide":true,"remindDay":1,"remindHours":null,"remindDoses":"p1"}');
  assert.deepEqual(parsed, { ...DEFAULTS, hide: true });
  assert.deepEqual(parsePreferences('{"remindDoses":["p1",7,null]}').remindDoses, ['p1']);
  assert.equal(parsePreferences('{"lockAfter":"0","lock":true}').lockAfter, 60);
});

test('locks once the delay has passed or the clock moved back', () => {
  assert.equal(shouldLock({ leftAt: 1000, now: 60_999, after: 60 }), false);
  assert.equal(shouldLock({ leftAt: 1000, now: 61_000, after: 60 }), true);
  assert.equal(shouldLock({ leftAt: 1000, now: 1000, after: 0 }), true);
  assert.equal(shouldLock({ leftAt: 1000, now: 999, after: 300 }), true);
});
