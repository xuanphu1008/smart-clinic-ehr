import { type CurrentUser, fetchProfiles, type ProfileSummary } from '@smart-clinic/shared';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { supabase } from '../lib/supabase';

type Profiles = {
  user: CurrentUser;
  profiles: ProfileSummary[] | null;
  failed: boolean;
  reload: () => void;
  selected: ProfileSummary | undefined;
  select: (id: string) => void;
};

const ProfilesContext = createContext<Profiles | null>(null);

export function useProfiles() {
  const value = useContext(ProfilesContext);
  if (!value) throw new Error('useProfiles cần nằm trong ProfilesProvider');
  return value;
}

export function ProfilesProvider({ user, children }: { user: CurrentUser; children: ReactNode }) {
  const [profiles, setProfiles] = useState<ProfileSummary[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [selectedId, select] = useState('');
  const latest = useRef(0);

  const reload = useCallback(() => {
    const request = ++latest.current;
    fetchProfiles(supabase, user.id).then(
      (next) => {
        if (request !== latest.current) return;
        setProfiles(next);
        setFailed(false);
      },
      (error) => {
        if (request !== latest.current) return;
        console.warn(error);
        setFailed(true);
      },
    );
  }, [user.id]);

  useEffect(() => {
    reload();
    const foreground = AppState.addEventListener('change', (state) => {
      if (state === 'active') reload();
    });
    return () => {
      foreground.remove();
      latest.current++;
    };
  }, [reload]);

  const value = useMemo(
    () => ({ user, profiles, failed, reload, select, selected: profiles?.find(({ id }) => id === selectedId) ?? profiles?.[0] }),
    [user, profiles, failed, reload, selectedId],
  );

  return <ProfilesContext.Provider value={value}>{children}</ProfilesContext.Provider>;
}
