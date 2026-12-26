export type LockAfter = 0 | 60 | 300;

export type Preferences = { lock: boolean; lockAfter: LockAfter; hide: boolean; remindDay: boolean; remindHours: boolean; remindDoses: string[] };

export const DEFAULTS: Preferences = { lock: false, lockAfter: 60, hide: false, remindDay: false, remindHours: false, remindDoses: [] };

const LOCK_AFTER: unknown[] = [0, 60, 300];

export function parsePreferences(raw: string | null): Preferences {
  let saved: Record<string, unknown> = {};
  try {
    saved = Object(JSON.parse(raw ?? '{}'));
  } catch {
    return { ...DEFAULTS };
  }
  const flag = (key: 'lock' | 'hide' | 'remindDay' | 'remindHours') => {
    const value = saved[key];
    return typeof value === 'boolean' ? value : DEFAULTS[key];
  };
  return {
    lock: flag('lock'),
    lockAfter: LOCK_AFTER.includes(saved.lockAfter) ? (saved.lockAfter as LockAfter) : DEFAULTS.lockAfter,
    hide: flag('hide'),
    remindDay: flag('remindDay'),
    remindHours: flag('remindHours'),
    remindDoses: Array.isArray(saved.remindDoses) ? saved.remindDoses.filter((id) => typeof id === 'string') : DEFAULTS.remindDoses,
  };
}

export function shouldLock({ leftAt, now, after }: { leftAt: number; now: number; after: number }) {
  return now < leftAt || now - leftAt >= after * 1000;
}
