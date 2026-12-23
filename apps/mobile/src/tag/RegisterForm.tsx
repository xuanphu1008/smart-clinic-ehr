import DateTimePicker from '@react-native-community/datetimepicker';
import { Constants, GENDER_LABELS } from '@smart-clinic/shared';
import { useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { register, type RegisterErrors, type RegisterValues } from '../auth/actions';
import { webUrl } from '../lib/supabase';
import { colors, fonts } from '../theme';
import { Field, fieldStyles } from '../ui/Field';
import { TagButton } from '../ui/TagButton';
import { formStyles } from './formStyles';

type RegisterFormProps = {
  onSent: () => void;
  onError: (message: string) => void;
  onSwitch: () => void;
  onClose: () => void;
};

const EMPTY: RegisterValues = { fullName: '', email: '', dateOfBirth: '', gender: '', phone: '', consent: false };

const pad = (value: number) => String(value).padStart(2, '0');
const toIso = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export function RegisterForm({ onSent, onError, onSwitch, onClose }: RegisterFormProps) {
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState<RegisterErrors>({});
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [picking, setPicking] = useState(false);

  const set = <K extends keyof RegisterValues>(name: K) => (value: RegisterValues[K]) =>
    setValues((previous) => ({ ...previous, [name]: value }));

  async function submit() {
    if (sending) return;
    setSending(true);
    setMessage('');
    let result;
    try {
      result = await register(values);
    } catch (error) {
      console.warn(error);
      result = { sent: false as const, message: 'Không đăng ký được lúc này. Vui lòng thử lại sau.', errors: {} };
    }
    setSending(false);
    if (result.sent) return onSent();
    setErrors(result.errors);
    setMessage(result.message);
    onError(result.message);
  }

  const birthday = values.dateOfBirth.split('-').reverse().join('/');

  return (
    <>
      <Text accessibilityRole="header" style={formStyles.title}>
        Đăng ký
      </Text>
      <ScrollView style={formStyles.scroll} contentContainerStyle={formStyles.fields} keyboardShouldPersistTaps="handled">
        <Field label="Họ và tên" value={values.fullName} onChangeText={set('fullName')} error={errors.fullName} autoComplete="name" />
        <Field
          label="Email"
          value={values.email}
          onChangeText={set('email')}
          error={errors.email}
          autoCapitalize="none"
          autoComplete="email"
          keyboardType="email-address"
        />
        <View style={fieldStyles.field}>
          <Text style={fieldStyles.label}>Ngày sinh</Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Ngày sinh ${birthday || 'chưa chọn'}`}
            onPress={() => setPicking(true)}
            style={[fieldStyles.input, styles.date, errors.dateOfBirth && fieldStyles.invalid]}
          >
            <Text style={[styles.dateText, !birthday && styles.placeholder]}>{birthday || 'Chọn ngày'}</Text>
          </Pressable>
          {errors.dateOfBirth ? <Text style={fieldStyles.error}>{errors.dateOfBirth}</Text> : null}
        </View>
        {picking ? (
          <DateTimePicker
            mode="date"
            value={values.dateOfBirth ? new Date(`${values.dateOfBirth}T00:00:00`) : new Date(2000, 0, 1)}
            minimumDate={new Date(1900, 0, 1)}
            maximumDate={new Date()}
            onValueChange={(_, date) => {
              setPicking(false);
              set('dateOfBirth')(toIso(date));
            }}
            onDismiss={() => setPicking(false)}
          />
        ) : null}
        <View style={fieldStyles.field}>
          <Text style={fieldStyles.label}>Giới tính</Text>
          <View accessibilityRole="radiogroup" style={styles.genders}>
            {Constants.public.Enums.gender.map((gender) => {
              const selected = values.gender === gender;
              return (
                <Pressable
                  key={gender}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  onPress={() => set('gender')(gender)}
                  style={[styles.gender, selected && styles.selected]}
                >
                  <Text style={[styles.genderText, selected && styles.selectedText]}>{GENDER_LABELS[gender]}</Text>
                </Pressable>
              );
            })}
          </View>
          {errors.gender ? <Text style={fieldStyles.error}>{errors.gender}</Text> : null}
        </View>
        <Field
          label="Số điện thoại (không bắt buộc)"
          value={values.phone}
          onChangeText={set('phone')}
          error={errors.phone}
          autoComplete="tel"
          keyboardType="phone-pad"
        />
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: values.consent }}
          onPress={() => set('consent')(!values.consent)}
          style={styles.consent}
        >
          <View style={styles.box}>{values.consent ? <Text style={styles.tick}>✓</Text> : null}</View>
          <Text style={styles.consentText}>Tôi đã đọc và đồng ý với chính sách xử lý dữ liệu, gồm cả dữ liệu sức khỏe.</Text>
        </Pressable>
        <Text accessibilityRole="link" onPress={() => Linking.openURL(`${webUrl}/privacy`)} style={styles.link}>
          Đọc chính sách dữ liệu
        </Text>
        {errors.consent ? <Text style={fieldStyles.error}>{errors.consent}</Text> : null}
      </ScrollView>
      {message ? (
        <Text accessibilityLiveRegion="assertive" style={formStyles.message}>
          {message}
        </Text>
      ) : null}
      <TagButton label={sending ? 'Đang gửi…' : 'Gửi đăng ký'} onPress={submit} disabled={sending} />
      <View style={formStyles.footer}>
        <TagButton label="Đăng nhập" quiet onPress={onSwitch} disabled={sending} />
        <TagButton label="Đóng" quiet onPress={onClose} disabled={sending} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  date: { justifyContent: 'center' },
  dateText: { fontFamily: fonts.body, fontSize: 16, color: colors.ink },
  placeholder: { color: colors.muted },
  genders: { flexDirection: 'row', gap: 8 },
  gender: {
    flex: 1,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(250,247,242,0.55)',
  },
  selected: { backgroundColor: colors.paper },
  genderText: { fontFamily: fonts.medium, fontSize: 16, color: colors.onCognac },
  selectedText: { color: colors.ink },
  consent: { flexDirection: 'row', gap: 10, minHeight: 48 },
  box: { width: 24, height: 24, borderRadius: 5, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center' },
  tick: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink },
  consentText: { flex: 1, fontFamily: fonts.body, fontSize: 16, color: colors.onCognac },
  link: {
    minHeight: 44,
    paddingVertical: 10,
    fontFamily: fonts.medium,
    fontSize: 16,
    color: colors.onCognac,
    textDecorationLine: 'underline',
  },
});
