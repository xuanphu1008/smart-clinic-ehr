import assert from 'node:assert/strict';
import { test } from 'node:test';

import { nextPhase, type Phase, type PhaseEvent } from './phase.ts';

const run = (events: PhaseEvent[], start: Phase = 'booting') => events.reduce(nextPhase, start);

test('register does not sign in', () => {
  assert.equal(run(['noSession', 'register', 'sent']), 'checkEmail');
  assert.equal(run(['noSession', 'register', 'sent', 'signedIn']), 'checkEmail');
});

test('login opens then logout returns to the choices', () => {
  assert.equal(run(['noSession', 'login', 'signedIn']), 'open');
  assert.equal(run(['logout'], 'open'), 'choices');
});

test('a saved session opens straight away', () => {
  assert.equal(run(['signedIn']), 'open');
});

test('a login that finishes after the sheet is closed still opens', () => {
  assert.equal(run(['noSession', 'login', 'dismiss', 'signedIn']), 'open');
});

test('events that do not belong to a phase are ignored', () => {
  assert.equal(run(['logout'], 'login'), 'login');
  assert.equal(run(['login', 'register', 'login', 'dismiss'], 'choices'), 'choices');
});
