import type { Appointment, DoseAnswer, DoseSlot } from '@smart-clinic/shared';

import type { Preferences } from './preferences';

type VisitReminder = { appointmentId: string; at: number; body: string };
type DoseTarget = { userId: string; profileId: string; date: string; doseIds: string[] };
type DoseReminder = DoseTarget & { at: number; body: string };
export type Reminder = VisitReminder | DoseReminder;

const HOUR = 3_600_000;
const IOS_SAFE_LIMIT = 60;

type VisitInput = {
  visits: Appointment[];
  ownedIds: string[];
  preferences: Pick<Preferences, 'remindDay' | 'remindHours'>;
  now: number;
};

export function upcomingReminders({ visits, ownedIds, preferences, now }: VisitInput): VisitReminder[] {
  return visits
    .filter((visit) => visit.status === 'CONFIRMED' && ownedIds.includes(visit.profileId))
    .flatMap((visit) => {
      const time = visit.slotStartTime.slice(0, 5);
      const start = Date.parse(`${visit.appointmentDate}T${time}:00+07:00`);
      return [
        { on: preferences.remindDay, hours: 24, day: 'ngày mai' },
        { on: preferences.remindHours, hours: 2, day: 'hôm nay' },
      ]
        .filter(({ on }) => on)
        .map(({ hours, day }) => ({
          appointmentId: visit.id,
          at: start - hours * HOUR,
          body: `Bạn có lịch khám lúc ${time} ${day}. Mở ứng dụng để xem phiếu.`,
        }));
    })
    .filter(({ at }) => at > now)
    .sort((a, b) => a.at - b.at);
}

export function vietnamClock(at: number) {
  const local = new Date(at + 7 * HOUR).toISOString();
  return { date: local.slice(0, 10), time: local.slice(11, 16) };
}

type DoseInput = { userId: string; slots: DoseSlot[]; people: { id: string; name: string }[]; ids: string[]; now: number };

export function doseReminders({ userId, slots, people, ids, now }: DoseInput): DoseReminder[] {
  return slots.flatMap(({ profileId, at: iso, doseIds }) => {
    const at = Date.parse(iso);
    const person = people.find(({ id }) => id === profileId);
    if (!person || !ids.includes(profileId) || at <= now) return [];
    const { date, time } = vietnamClock(at);
    return [{ userId, profileId, date, doseIds, at, body: `${time} – ${person.name}: ${doseIds.length} thuốc. Mở ứng dụng để xem thuốc.` }];
  });
}

export const earliestReminders = (list: Reminder[]) => [...list].sort((a, b) => a.at - b.at).slice(0, IOS_SAFE_LIMIT);

export function openedDose(data: unknown, action: string): (DoseTarget & { answer: DoseAnswer | null }) | null {
  const { userId, profileId, date, doseIds } = Object(data);
  if (typeof userId !== 'string' || typeof profileId !== 'string' || typeof date !== 'string') return null;
  if (!Array.isArray(doseIds) || !doseIds.every((id) => typeof id === 'string')) return null;
  return { userId, profileId, date, doseIds, answer: action === 'TAKEN' || action === 'SKIPPED' ? action : null };
}
