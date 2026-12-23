import assert from 'node:assert/strict';
import { test } from 'node:test';

import { errorsOfStep, firstStepWithError } from './steps.ts';

test('each step only reports its own fields', () => {
  const errors = { email: 'a', gender: 'b', consent: 'c' };
  assert.deepEqual(errorsOfStep(errors, 1), { email: 'a' });
  assert.deepEqual(errorsOfStep(errors, 2), { gender: 'b', consent: 'c' });
});

test('submit goes back to the earliest step with an error', () => {
  assert.equal(firstStepWithError({ phone: 'x', consent: 'y' }), 1);
  assert.equal(firstStepWithError({ dateOfBirth: 'x' }), 2);
});
