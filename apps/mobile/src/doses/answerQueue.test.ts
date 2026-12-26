import assert from 'node:assert/strict';
import { test } from 'node:test';

import { answerQueue, type DoseResult } from './answerQueue.ts';

function setup(send: (doseIds: string[], answer: string) => Promise<DoseResult[]>, clock = { now: 0 }) {
  const saved = new Map<string, string>();
  const store = {
    getItem: async (key: string) => saved.get(key) ?? null,
    setItem: async (key: string, value: string) => void saved.set(key, value),
    removeItem: async (key: string) => void saved.delete(key),
  };
  return { saved, clock, queue: answerQueue(store, send, () => clock.now) };
}

const echo = async (doseIds: string[], answer: string) => doseIds.map((id) => ({ id, status: answer as DoseResult['status'] }));
const offline = async () => {
  throw { message: 'TypeError: Network request failed', code: '' };
};

test('sends in order, then has nothing left', async () => {
  const sent: string[] = [];
  const { queue, saved } = setup(async (doseIds, answer) => {
    sent.push(`${doseIds}:${answer}`);
    return echo(doseIds, answer);
  });
  void queue.add('u1', ['a'], 'TAKEN');
  void queue.add('u1', ['b', 'c'], 'SKIPPED');
  assert.equal(await queue.flush('u1'), 'saved');
  assert.deepEqual(sent, ['a:TAKEN', 'b,c:SKIPPED']);
  assert.equal(saved.size, 0);
  assert.equal(await queue.flush('u1'), null);
  assert.equal(sent.length, 2);
});

test('keeps the answer without a connection and sends it later', async () => {
  let online = false;
  const { queue, saved } = setup((doseIds, answer) => (online ? echo(doseIds, answer) : offline()));
  await queue.add('u1', ['a'], 'TAKEN');
  assert.equal(await queue.flush('u1'), 'waiting');
  assert.equal(saved.size, 1);
  online = true;
  assert.equal(await queue.flush('u1'), 'saved');
  assert.equal(saved.size, 0);
});

test('drops an answer the server refuses and goes on', async () => {
  const { queue, saved } = setup(async (doseIds, answer) => {
    if (doseIds[0] === 'gone') throw { message: 'DOSE_NOT_FOUND', code: 'P0001' };
    return echo(doseIds, answer);
  });
  await queue.add('u1', ['gone'], 'TAKEN');
  await queue.add('u1', ['a'], 'TAKEN');
  assert.equal(await queue.flush('u1'), 'refused');
  assert.equal(saved.size, 0);
});

test('says so when a dose kept another status', async () => {
  const { queue } = setup(async () => [
    { id: 'a', status: 'TAKEN' },
    { id: 'b', status: 'CANCELLED' },
  ]);
  await queue.add('u1', ['a', 'b'], 'TAKEN');
  assert.equal(await queue.flush('u1'), 'refused');
});

test('gives up after 12 hours', async () => {
  let calls = 0;
  const { queue, saved, clock } = setup(async () => {
    calls++;
    return offline();
  });
  await queue.add('u1', ['a'], 'TAKEN');
  clock.now = 12 * 3_600_000 + 1;
  assert.equal(await queue.flush('u1'), 'refused');
  assert.equal(calls, 0);
  assert.equal(saved.size, 0);
});

test('an unreadable queue is dropped, and clear empties it', async () => {
  const { queue, saved } = setup(echo);
  saved.set('doses.answers', '{broken');
  assert.equal(await queue.flush('u1'), null);
  await queue.add('u1', ['a'], 'TAKEN');
  await queue.clear();
  assert.equal(saved.size, 0);
});

test('an outcome found by one flush is still told to the next caller', async () => {
  const { queue } = setup(echo);
  await queue.add('u1', ['a'], 'TAKEN');
  void queue.flush('u1', true);
  assert.equal(await queue.flush('u1'), 'saved');
});

test('an answer from another account is dropped, never sent', async () => {
  const sent: string[] = [];
  const { queue, saved } = setup(async (doseIds, answer) => {
    sent.push(...doseIds);
    return echo(doseIds, answer);
  });
  await queue.add('u2', ['a'], 'TAKEN');
  await queue.add('u1', ['b'], 'TAKEN');
  assert.equal(await queue.flush('u1'), 'saved');
  assert.deepEqual(sent, ['b']);
  assert.equal(saved.size, 0);
});
