import { useFocusEffect } from '@react-navigation/native';
import { type Appointment, type CurrentUser, fetchAppointments, fetchCurrentUser, fetchProfiles, type ProfileSummary } from '@smart-clinic/shared';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { supabase } from '../lib/supabase';
import { personTone, type Tone } from './personTone';

type Profiles = {
  user: CurrentUser;
  profiles: ProfileSummary[] | null;
  visits: Appointment[] | null;
  failed: boolean;
  reload: () => Promise<void>;
  selected: ProfileSummary | undefined;
  select: (id: string) => void;
  toneOf: (id: string) => Tone;
};

const ProfilesContext = createContext<Profiles | null>(null);

export function useProfiles() {
  const value = useContext(ProfilesContext);
  if (!value) throw new Error('useProfiles cần nằm trong ProfilesProvider');
  return value;
}

export function useReloadOnFocus() {
  const { reload } = useProfiles();
  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );
}

export function ProfilesProvider({ user, onLocked, children }: { user: CurrentUser; onLocked: () => void; children: ReactNode }) {
  const [profiles, setProfiles] = useState<ProfileSummary[] | null>(null);
  const [visits, setVisits] = useState<Appointment[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [selectedId, select] = useState('');
  const latest = useRef(0);

  const reload = useCallback(async () => {
    const request = ++latest.current;
    try {
      const people = await fetchProfiles(supabase, user.id);
      if (request !== latest.current) return;
      if (!people.length) {
        const current = await fetchCurrentUser(supabase);
        if (request !== latest.current) return;
        if (!current) return onLocked();
      }
      setProfiles(people);
      const booked = await fetchAppointments(
        supabase,
        people.map(({ id }) => id),
      );
      if (request !== latest.current) return;
      setVisits(booked);
      setFailed(false);
    } catch (error) {
      if (request !== latest.current) return;
      console.warn(error);
      setFailed(true);
    }
  }, [user.id, onLocked]);

  useEffect(() => {
    const foreground = AppState.addEventListener('change', (state) => {
      if (state === 'active') void reload();
    });
    return () => {
      foreground.remove();
      latest.current++;
    };
  }, [reload]);

  const value = useMemo(
    () => ({
      user,
      profiles,
      visits,
      failed,
      reload,
      select,
      selected: profiles?.find(({ id }) => id === selectedId) ?? profiles?.[0],
      toneOf: (id: string) => personTone(profiles?.map((profile) => profile.id) ?? [], id),
    }),
    [user, profiles, visits, failed, reload, selectedId],
  );

  return <ProfilesContext.Provider value={value}>{children}</ProfilesContext.Provider>;
}
