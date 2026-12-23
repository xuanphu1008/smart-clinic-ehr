const CHUNK = 600;

type SecureBackend = {
  getItemAsync: (key: string) => Promise<string | null>;
  setItemAsync: (key: string, value: string) => Promise<unknown>;
  deleteItemAsync: (key: string) => Promise<unknown>;
};

export function chunkedStorage(store: SecureBackend) {
  async function count(key: string) {
    return Number((await store.getItemAsync(`${key}.n`)) ?? 0);
  }

  async function removeFrom(key: string, start: number, end: number) {
    for (let index = start; index < end; index++) await store.deleteItemAsync(`${key}.${index}`);
  }

  return {
    async getItem(key: string) {
      const total = await count(key);
      if (!total) return null;
      const parts = await Promise.all(Array.from({ length: total }, (_, index) => store.getItemAsync(`${key}.${index}`)));
      return parts.includes(null) ? null : parts.join('');
    },
    async setItem(key: string, value: string) {
      const previous = await count(key);
      const total = Math.ceil(value.length / CHUNK);
      for (let index = 0; index < total; index++) {
        await store.setItemAsync(`${key}.${index}`, value.slice(index * CHUNK, (index + 1) * CHUNK));
      }
      await store.setItemAsync(`${key}.n`, String(total));
      await removeFrom(key, total, previous);
    },
    async removeItem(key: string) {
      const total = await count(key);
      await store.deleteItemAsync(`${key}.n`);
      await removeFrom(key, 0, total);
    },
  };
}
