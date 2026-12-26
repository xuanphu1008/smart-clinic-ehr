import type { DoseSlot } from '@smart-clinic/shared';
import { fetchReminderSchedule } from '@smart-clinic/shared';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo } from 'react';
import { AppState } from 'react-native';

import { supabase } from '../lib/supabase';
import { useLoad } from '../lib/useLoad';
import { useProfiles } from '../profiles/ProfilesProvider';
import { usePreferences } from '../settings/PreferencesProvider';
import { pendingAnswers } from './pendingAnswers';

type Doses = { slots: DoseSlot[] | null; failed: boolean; reload: () => Promise<void> };

const DosesContext = createContext<Doses | null>(null);

export function useDoses() {
  const value = useContext(DosesContext);
  if (!value) throw new Error('useDoses cần nằm trong DosesProvider');
  return value;
}

async function loadSlots(userId: string, profileIds: string[]) {
  await pendingAnswers.flush(userId, true);
  return fetchReminderSchedule(supabase, profileIds);
}

export function DosesProvider({ children }: { children: ReactNode }) {
  const { remindDoses } = usePreferences().preferences;
  const userId = useProfiles().user.id;
  const { data, failed, reload } = useLoad(useCallback(() => loadSlots(userId, remindDoses), [userId, remindDoses]));

  useEffect(() => {
    const foreground = AppState.addEventListener('change', (state) => {
      if (state === 'active') void reload();
    });
    return () => foreground.remove();
  }, [reload]);

  const value = useMemo(() => ({ slots: data?.filter(({ profileId }) => remindDoses.includes(profileId)) ?? null, failed, reload }), [data, failed, remindDoses, reload]);

  return <DosesContext.Provider value={value}>{children}</DosesContext.Provider>;
}
