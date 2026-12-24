import type { Appointment } from '@smart-clinic/shared';

import type { Preferences } from './preferences';

export type Reminder = { appointmentId: string; at: number; body: string };

const HOUR = 3_600_000;
const IOS_SAFE_LIMIT = 60;

type Input = {
  visits: Appointment[];
  ownedIds: string[];
  preferences: Pick<Preferences, 'remindDay' | 'remindHours'>;
  now: number;
};

export function upcomingReminders({ visits, ownedIds, preferences, now }: Input): Reminder[] {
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
    .sort((a, b) => a.at - b.at)
    .slice(0, IOS_SAFE_LIMIT);
}
