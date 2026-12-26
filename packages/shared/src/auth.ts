import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { Constants } from './database.types';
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

export const POLICY_VERSION = '2026-12.5';

export type RegisterInput = {
  fullName: string;
  email: string;
  dateOfBirth: string;
  gender: 'MALE' | 'FEMALE' | 'OTHER';
  phone?: string;
  consent: true;
};

export function todayInVietnam() {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date());
}

export const emailSchema: z.ZodType<string> = z.email('Email không hợp lệ.');

export const passwordSchema: z.ZodType<string> = z
  .string()
  .min(8, 'Mật khẩu cần ít nhất 8 ký tự.')
  .refine(
    (value) => new TextEncoder().encode(value).length <= 72,
    'Mật khẩu quá dài. Vui lòng dùng mật khẩu ngắn hơn.',
  );

export const dateOfBirthSchema: z.ZodType<string> = z.iso
  .date('Vui lòng nhập ngày sinh hợp lệ.')
  .refine((value) => value >= '1900-01-01' && value <= todayInVietnam(), 'Ngày sinh phải từ 01/01/1900 đến hôm nay.');

export const genderSchema = z.enum(Constants.public.Enums.gender, 'Vui lòng chọn giới tính.');

export const phoneSchema: z.ZodType<string> = z.string().regex(/^$|^(0|\+84)\d{9,10}$/, 'Số điện thoại không hợp lệ.');

export const registerSchema: z.ZodType<RegisterInput> = z.object({
  fullName: z.string().trim().min(1, 'Vui lòng nhập họ và tên.').max(200, 'Họ và tên quá dài.'),
  email: z.email('Email không hợp lệ.'),
  dateOfBirth: dateOfBirthSchema,
  gender: genderSchema,
  phone: phoneSchema.optional(),
  consent: z.literal(true, 'Bạn cần đồng ý với chính sách xử lý dữ liệu.'),
});

export type CurrentUser = { id: string; fullName: string; role: AppRole };

export async function fetchCurrentUser(client: SupabaseClient<Database>): Promise<CurrentUser | null> {
  const { data, error: claimsError } = await client.auth.getClaims();
  if (claimsError) throw claimsError;
  if (!data) return null;

  const { data: user, error } = await client
    .from('users')
    .select('id, full_name, role')
    .eq('id', data.claims.sub)
    .maybeSingle();
  if (error) throw error;

  return user && { id: user.id, fullName: user.full_name, role: user.role };
}

export async function recordHealthConsent(client: SupabaseClient<Database>, userId: string): Promise<void> {
  const { error } = await client
    .from('user_consents')
    .insert({ user_id: userId, purpose: 'HEALTH_DATA_PROCESSING', policy_version: POLICY_VERSION });
  if (error) throw error;
}
