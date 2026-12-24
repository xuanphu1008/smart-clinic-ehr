import { Alert } from 'react-native';

import { supabase } from '../lib/supabase';

export async function signOutHere() {
  const { error } = await supabase.auth.signOut({ scope: 'local' });
  if (!error) return true;
  console.warn(error);
  Alert.alert('Chưa đăng xuất được', 'Vui lòng kiểm tra kết nối mạng rồi thử lại.');
  return false;
}

export async function sendPasswordReset(email: string) {
  const { error } = await supabase.auth.resetPasswordForEmail(email);
  if (!error) return;
  if (error.code === 'over_email_send_rate_limit') return 'Vừa gửi nhiều thư. Vui lòng đợi một lúc rồi thử lại.';
  console.warn(error);
  return 'Không gửi được thư lúc này. Vui lòng kiểm tra kết nối mạng rồi thử lại.';
}

export async function signOutOthers() {
  const { error } = await supabase.auth.signOut({ scope: 'others' });
  if (!error) return;
  console.warn(error);
  return 'Chưa đăng xuất được thiết bị khác. Vui lòng kiểm tra kết nối mạng rồi thử lại.';
}
