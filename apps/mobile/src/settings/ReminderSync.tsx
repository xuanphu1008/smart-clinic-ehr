import { useEffect, useRef } from 'react';

import { useProfiles } from '../profiles/ProfilesProvider';
import { syncReminders } from './notifications';
import { usePreferences } from './PreferencesProvider';
import { upcomingReminders } from './reminders';

export function ReminderSync() {
  const { profiles, visits } = useProfiles();
  const { preferences } = usePreferences();
  const synced = useRef('');

  useEffect(() => {
    const reminding = preferences.remindDay || preferences.remindHours;
    if (reminding && (!profiles || !visits)) return;
    const ownedIds = (profiles ?? []).filter(({ isOwner }) => isOwner).map(({ id }) => id);
    const list = upcomingReminders({ visits: visits ?? [], ownedIds, preferences, now: Date.now() });
    const serialised = JSON.stringify(list);
    if (serialised === synced.current) return;
    synced.current = serialised;
    void syncReminders(list);
  }, [profiles, visits, preferences]);

  return null;
}
