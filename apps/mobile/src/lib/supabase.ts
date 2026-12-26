import type { Database } from '@smart-clinic/shared';
import { createClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';
import { AppState } from 'react-native';

import { chunkedStorage } from '../auth/chunkedStorage';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const web = process.env.EXPO_PUBLIC_WEB_URL;

if (!url || !key || !web) {
  throw new Error('Thiếu EXPO_PUBLIC_SUPABASE_URL, EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY hoặc EXPO_PUBLIC_WEB_URL trong apps/mobile/.env');
}

export const webUrl = web;

export const supabase = createClient<Database>(url, key, {
  auth: {
    storage: chunkedStorage(SecureStore),
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

AppState.addEventListener('change', (state) => {
  if (state === 'active') supabase.auth.startAutoRefresh();
  else supabase.auth.stopAutoRefresh();
});
