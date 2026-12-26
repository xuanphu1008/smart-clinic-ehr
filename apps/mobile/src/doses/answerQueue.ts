import type { Dose, DoseAnswer } from '@smart-clinic/shared';

export type DoseResult = { id: string; status: Dose['status'] };
export type Outcome = 'saved' | 'refused' | 'waiting';

type Store = {
  getItem: (key: string) => Promise<string | null>;
  setItem: (key: string, value: string) => Promise<unknown>;
  removeItem: (key: string) => Promise<unknown>;
};
type Entry = { userId: string; doseIds: string[]; answer: DoseAnswer; at: number };

const KEY = 'doses.answers';
const MAX_AGE = 12 * 3_600_000;

export function answerQueue(store: Store, send: (doseIds: string[], answer: DoseAnswer) => Promise<DoseResult[]>, now = Date.now) {
  let chain: Promise<unknown> = Promise.resolve();
  let outcome: Outcome | null = null;

  function run<T>(job: () => Promise<T>): Promise<T> {
    const result = chain.then(job);
    chain = result.catch(() => {});
    return result;
  }

  async function read(): Promise<Entry[]> {
    try {
      const saved = JSON.parse((await store.getItem(KEY)) ?? '[]');
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  }

  const write = (entries: Entry[]) => (entries.length ? store.setItem(KEY, JSON.stringify(entries)) : store.removeItem(KEY));

  async function deliver({ doseIds, answer, at }: Entry): Promise<Outcome> {
    if (now() - at > MAX_AGE) return 'refused';
    try {
      const results = await send(doseIds, answer);
      return results.every(({ status }) => status === answer) ? 'saved' : 'refused';
    } catch (error) {
      if ((error as { code?: unknown } | null)?.code === 'P0001') return 'refused';
      console.warn(error);
      return 'waiting';
    }
  }

  return {
    add: (userId: string, doseIds: string[], answer: DoseAnswer) => run(async () => write([...(await read()), { userId, doseIds, answer, at: now() }])),

    flush: (userId: string, keepOutcome = false) =>
      run(async () => {
        const saved = await read();
        let entries = saved.filter((entry) => entry.userId === userId);
        if (entries.length < saved.length) await write(entries);
        while (entries.length) {
          const delivered = await deliver(entries[0]);
          if (outcome !== 'refused' || delivered === 'waiting') outcome = delivered;
          if (delivered === 'waiting') break;
          entries = entries.slice(1);
          await write(entries);
        }
        const told = outcome;
        if (!keepOutcome) outcome = null;
        return told;
      }),

    clear: () =>
      run(async () => {
        outcome = null;
        await store.removeItem(KEY);
      }),
  };
}
