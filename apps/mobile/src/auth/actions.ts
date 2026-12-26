import { type CurrentUser, fetchCurrentUser, loginSchema, POLICY_VERSION, registerSchema } from '@smart-clinic/shared';
import { isAuthError } from '@supabase/supabase-js';
import * as Crypto from 'expo-crypto';

import { supabase } from '../lib/supabase';

const LOGIN_ERRORS: Partial<Record<string, string>> = {
  invalid_credentials: 'Email hoặc mật khẩu không đúng.',
  email_not_confirmed: 'Email chưa được xác nhận. Vui lòng kiểm tra hộp thư.',
};
export const LOGIN_UNAVAILABLE = 'Không đăng nhập được lúc này. Vui lòng thử lại sau.';
const SESSION_ENDED = 'Phiên đăng nhập đã hết. Vui lòng đăng nhập lại.';
export const LOCKED = 'Tài khoản đã bị khóa. Vui lòng liên hệ phòng khám.';
const NOT_PATIENT = 'Ứng dụng này dành cho bệnh nhân. Nhân viên phòng khám vui lòng dùng trang web.';
export const INVALID_FIELDS = 'Vui lòng kiểm tra lại các ô được báo lỗi.';
const REGISTER_UNAVAILABLE = 'Không đăng ký được lúc này. Vui lòng thử lại sau.';

export type SignInResult = { user: CurrentUser } | { message: string };

export type RegisterValues = {
  fullName: string;
  email: string;
  dateOfBirth: string;
  gender: string;
  phone: string;
  consent: boolean;
};

export type RegisterErrors = Partial<Record<keyof RegisterValues, string>>;

export type RegisterResult = { sent: true } | { sent: false; message: string; errors: RegisterErrors };

export async function signOutLocal() {
  await supabase.auth.signOut({ scope: 'local' });
}

async function admit(): Promise<SignInResult> {
  const user = await fetchCurrentUser(supabase);
  if (user?.role === 'patient') return { user };
  await signOutLocal();
  return { message: user ? NOT_PATIENT : LOCKED };
}

export async function login(email: string, password: string): Promise<SignInResult> {
  const input = loginSchema.safeParse({ email: email.trim(), password });
  if (!input.success) return { message: 'Email hoặc mật khẩu không đúng.' };

  try {
    const { error } = await supabase.auth.signInWithPassword(input.data);
    if (error) return { message: LOGIN_ERRORS[error.code ?? ''] ?? LOGIN_UNAVAILABLE };
    return await admit();
  } catch (error) {
    console.warn(error);
    await signOutLocal();
    return { message: LOGIN_UNAVAILABLE };
  }
}

export async function restore(): Promise<SignInResult | null> {
  try {
    const { data } = await supabase.auth.getSession();
    return data.session ? await admit() : null;
  } catch (error) {
    console.warn(error);
    if (isAuthError(error) && (error.status === 401 || error.status === 403 || error.name === 'AuthSessionMissingError')) {
      await signOutLocal();
      return { message: SESSION_ENDED };
    }
    return { message: LOGIN_UNAVAILABLE };
  }
}

const parse = (values: RegisterValues) => registerSchema.safeParse({ ...values, email: values.email.trim() });

export function validate(values: RegisterValues): RegisterErrors {
  const errors: RegisterErrors = {};
  for (const issue of parse(values).error?.issues ?? []) errors[issue.path[0] as keyof RegisterValues] ??= issue.message;
  return errors;
}

export async function register(values: RegisterValues): Promise<RegisterResult> {
  const input = parse(values);
  if (!input.success) return { sent: false, message: INVALID_FIELDS, errors: validate(values) };

  const { fullName, email, dateOfBirth, gender, phone, consent } = input.data;
  const password = Array.from(Crypto.getRandomBytes(32), (byte) => byte.toString(16).padStart(2, '0')).join('');
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName,
        date_of_birth: dateOfBirth,
        gender,
        phone,
        consent_health_data: consent,
        policy_version: POLICY_VERSION,
      },
    },
  });
  if (error && !['over_email_send_rate_limit', 'user_already_exists', 'email_exists'].includes(error.code ?? '')) {
    return { sent: false, message: REGISTER_UNAVAILABLE, errors: {} };
  }
  return { sent: true };
}
