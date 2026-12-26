import { useEffect, useRef } from 'react';

import { useDoses } from '../doses/DosesProvider';
import { givenName } from '../lib/format';
import { useProfiles } from '../profiles/ProfilesProvider';
import { syncReminders } from './notifications';
import { usePreferences } from './PreferencesProvider';
import { doseReminders, earliestReminders, upcomingReminders } from './reminders';

export function ReminderSync() {
  const { user, profiles, visits } = useProfiles();
  const { preferences } = usePreferences();
  const { slots } = useDoses();
  const synced = useRef('');

  useEffect(() => {
    const dosing = preferences.remindDoses.length > 0;
    const visiting = preferences.remindDay || preferences.remindHours;
    if ((visiting || dosing) && !profiles) return;
    if ((visiting && !visits) || (dosing && !slots)) return;
    const now = Date.now();
    const ownedIds = (profiles ?? []).filter(({ isOwner }) => isOwner).map(({ id }) => id);
    const people = (profiles ?? []).map(({ id, fullName }) => ({ id, name: givenName(fullName) }));
    const list = earliestReminders([
      ...upcomingReminders({ visits: visits ?? [], ownedIds, preferences, now }),
      ...doseReminders({ userId: user.id, slots: slots ?? [], people, ids: preferences.remindDoses, now }),
    ]);
    const serialised = JSON.stringify(list);
    if (serialised === synced.current) return;
    synced.current = serialised;
    void syncReminders(list);
  }, [user.id, profiles, visits, slots, preferences]);

  return null;
}
