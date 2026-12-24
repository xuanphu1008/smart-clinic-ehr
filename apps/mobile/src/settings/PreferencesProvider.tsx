import * as SecureStore from 'expo-secure-store';
import { createContext, type ReactNode, useCallback, useContext, useMemo, useRef, useState } from 'react';

import { parsePreferences, type Preferences } from './preferences';

type PreferencesValue = { preferences: Preferences; update: (patch: Partial<Preferences>) => void };

const PreferencesContext = createContext<PreferencesValue | null>(null);

export function usePreferences() {
  const value = useContext(PreferencesContext);
  if (!value) throw new Error('usePreferences cần nằm trong PreferencesProvider');
  return value;
}

export function PreferencesProvider({ userId, children }: { userId: string; children: ReactNode }) {
  const key = `preferences.${userId}`;
  const [preferences, setPreferences] = useState(() => parsePreferences(SecureStore.getItem(key)));
  const latest = useRef(preferences);

  const update = useCallback(
    (patch: Partial<Preferences>) => {
      latest.current = { ...latest.current, ...patch };
      setPreferences(latest.current);
      SecureStore.setItem(key, JSON.stringify(latest.current));
    },
    [key],
  );
  const value = useMemo(() => ({ preferences, update }), [preferences, update]);

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}
