import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';
import type { AppRole, Database } from './index';

export const HOME_PATH_BY_ROLE: Record<AppRole, string> = {
  patient: '/patient',
  receptionist: '/reception',
  doctor: '/doctor',
  admin: '/admin',
};

export const loginSchema: z.ZodType<{ email: string; password: string }> = z.object({
  email: z.email(),
  password: z.string().min(1),
});

export type CurrentUser = { id: string; fullName: string; role: AppRole };

export async function fetchCurrentUser(client: SupabaseClient<Database>): Promise<CurrentUser | null> {
  const { data } = await client.auth.getClaims();
  if (!data) return null;

  const { data: user, error } = await client
    .from('users')
    .select('id, full_name, role')
    .eq('id', data.claims.sub)
    .maybeSingle();
  if (error) throw error;

  return user && { id: user.id, fullName: user.full_name, role: user.role };
}
