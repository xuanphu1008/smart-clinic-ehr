import assert from 'node:assert/strict';
import { test } from 'node:test';

import { chunkedStorage } from './chunkedStorage.ts';

function memory() {
  const items = new Map<string, string>();
  return {
    items,
    getItemAsync: async (key: string) => items.get(key) ?? null,
    setItemAsync: async (key: string, value: string) => {
      assert.ok(new TextEncoder().encode(value).length <= 2048, 'value over SecureStore limit');
      items.set(key, value);
    },
    deleteItemAsync: async (key: string) => {
      items.delete(key);
    },
  };
}

test('a large multi-byte value survives a round trip', async () => {
  const storage = chunkedStorage(memory());
  const value = 'Nguyễn Ổ Ệ 😀'.repeat(600);
  await storage.setItem('session', value);
  assert.equal(await storage.getItem('session'), value);
});

test('a shorter value leaves no old chunks and removal leaves nothing', async () => {
  const store = memory();
  const storage = chunkedStorage(store);
  await storage.setItem('session', 'a'.repeat(5000));
  await storage.setItem('session', 'b');
  assert.equal(await storage.getItem('session'), 'b');
  assert.equal(store.items.size, 2);
  await storage.removeItem('session');
  assert.equal(store.items.size, 0);
  assert.equal(await storage.getItem('session'), null);
});

test('a missing chunk reads as signed out', async () => {
  const store = memory();
  const storage = chunkedStorage(store);
  await storage.setItem('session', 'a'.repeat(5000));
  store.items.delete('session.1');
  assert.equal(await storage.getItem('session'), null);
});
