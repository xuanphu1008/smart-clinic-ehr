import assert from 'node:assert/strict';
import { test } from 'node:test';

import { bySeverity } from './allergies.ts';

const allergy = (id: string, severity: string | null) => ({ id, severity }) as Parameters<typeof bySeverity>[0][number];

test('puts severe allergies first and unknown severity above mild', () => {
  const entered = [allergy('mild', 'MILD'), allergy('unknown', null), allergy('moderate', 'MODERATE'), allergy('severe', 'SEVERE')];
  assert.deepEqual(bySeverity(entered).map(({ id }) => id), ['severe', 'moderate', 'unknown', 'mild']);
  assert.equal(entered[0].id, 'mild');
});

test('keeps the entered order within one severity', () => {
  const entered = [allergy('first', 'SEVERE'), allergy('mild', 'MILD'), allergy('second', 'SEVERE')];
  assert.deepEqual(bySeverity(entered).map(({ id }) => id), ['first', 'second', 'mild']);
});
