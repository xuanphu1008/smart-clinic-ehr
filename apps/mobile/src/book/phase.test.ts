import assert from 'node:assert/strict';
import { test } from 'node:test';

import { nextPhase, type Phase, type PhaseEvent } from './phase.ts';

const run = (events: PhaseEvent[], start: Phase = 'booting') => events.reduce(nextPhase, start);

test('register keeps the book closed', () => {
  assert.equal(run(['noSession', 'register', 'sent']), 'checkEmail');
  assert.equal(run(['noSession', 'register', 'sent', 'signedIn']), 'checkEmail');
});

test('login opens then logout closes', () => {
  assert.equal(run(['noSession', 'login', 'signedIn', 'opened']), 'open');
  assert.equal(run(['logout', 'closed'], 'open'), 'choices');
});

test('a saved session opens straight away', () => {
  assert.equal(run(['signedIn']), 'unlocking');
});

test('events that do not belong to a phase are ignored', () => {
  assert.equal(run(['logout'], 'unlocking'), 'unlocking');
  assert.equal(run(['signedIn'], 'choices'), 'choices');
  assert.equal(run(['login', 'register', 'login', 'dismiss'], 'choices'), 'choices');
});
