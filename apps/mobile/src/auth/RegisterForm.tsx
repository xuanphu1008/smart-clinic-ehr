import DateTimePicker from '@react-native-community/datetimepicker';
import { Constants, GENDER_LABELS } from '@smart-clinic/shared';
import { useState } from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import Animated, { FadeInLeft, FadeInRight } from 'react-native-reanimated';

import { INVALID_FIELDS, register, type RegisterErrors, type RegisterValues, validate } from './actions';
import { errorsOfStep, firstStepWithError, type Step } from './steps';
import { webUrl } from '../lib/supabase';
import { radius, space, text } from '../theme';
import { themed, useColors } from '../themed';
import { PrimaryButton, SwitchLine, TextLink } from '../ui/buttons';
import { Field, Labelled, useFieldStyles } from '../ui/Field';
import { Icon } from '../ui/Icon';
import { Segments } from '../ui/Segments';
import { SheetLayout } from './SheetLayout';
import { useBack } from './useBack';

type RegisterFormProps = {
  onSent: () => void;
  onError: (message: string) => void;
  onSwitch: () => void;
  onClose: () => void;
};

const GENDERS = Constants.public.Enums.gender.map((value) => ({ value, label: GENDER_LABELS[value] }));

const EMPTY: RegisterValues = { fullName: '', email: '', dateOfBirth: '', gender: '', phone: '', consent: false };

const pad = (value: number) => String(value).padStart(2, '0');
const toIso = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

export function RegisterForm({ onSent, onError, onSwitch, onClose }: RegisterFormProps) {
  const colors = useColors();
  const styles = useStyles();
  const fieldStyles = useFieldStyles();
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState<RegisterErrors>({});
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [picking, setPicking] = useState(false);
  const [step, setStep] = useState<Step>(1);
  const [returned, setReturned] = useState(false);

  const set = <K extends keyof RegisterValues>(name: K) => (value: RegisterValues[K]) => {
    setValues((previous) => ({ ...previous, [name]: value }));
    setErrors((previous) => ({ ...previous, [name]: undefined }));
  };

  function back() {
    setStep(1);
    setReturned(true);
    setMessage('');
  }

  useBack(step === 2, back);

  function reject(next: RegisterErrors, text: string) {
    setErrors(next);
    setMessage(Object.keys(next).length ? '' : text);
    onError(text);
  }

  function forward() {
    const found = errorsOfStep(validate(values), 1);
    if (Object.keys(found).length) return reject(found, INVALID_FIELDS);
    setErrors({});
    setMessage('');
    setStep(2);
  }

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
    if (Object.keys(result.errors).length && firstStepWithError(result.errors) === 1) back();
    reject(result.errors, result.message);
  }

  const birthday = values.dateOfBirth.split('-').reverse().join('/');

  return (
    <SheetLayout
      title="Tạo tài khoản"
      subtitle={step === 1 ? 'Bước 1/2 · Thông tin liên hệ' : 'Bước 2/2 · Thông tin cá nhân'}
      message={message}
      onClose={onClose}
      onBack={step === 2 ? back : undefined}
      footer={
        <>
          {step === 1 ? (
            <PrimaryButton label="Tiếp tục" onPress={forward} />
          ) : (
            <PrimaryButton label={sending ? 'Đang gửi…' : 'Gửi đăng ký'} onPress={submit} disabled={sending} />
          )}
          <SwitchLine question="Đã có tài khoản?" action="Đăng nhập" onPress={onSwitch} disabled={sending} />
        </>
      }
    >
      <View style={styles.progress}>
        <View style={[styles.notch, styles.done]} />
        <View style={[styles.notch, step === 2 && styles.done]} />
      </View>
      {step === 1 ? (
        <Animated.View key="contact" entering={returned ? FadeInLeft.duration(260) : undefined} style={styles.step}>
          <Field
            label="Họ và tên"
            icon="user"
            placeholder="Nguyễn Văn A"
            value={values.fullName}
            onChangeText={set('fullName')}
            error={errors.fullName}
            autoComplete="name"
          />
          <Field
            label="Email"
            icon="mail"
            placeholder="email@vidu.com"
            value={values.email}
            onChangeText={set('email')}
            error={errors.email}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
          />
          <Field
            label="Số điện thoại (không bắt buộc)"
            icon="phone"
            placeholder="0912345678"
            value={values.phone}
            onChangeText={set('phone')}
            error={errors.phone}
            autoComplete="tel"
            keyboardType="phone-pad"
          />
        </Animated.View>
      ) : (
        <Animated.View key="personal" entering={FadeInRight.duration(260)} style={styles.step}>
          <Labelled label="Ngày sinh" error={errors.dateOfBirth}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Ngày sinh ${birthday || 'chưa chọn'}`}
              onPress={() => setPicking(true)}
              style={[fieldStyles.box, !!errors.dateOfBirth && fieldStyles.invalid]}
            >
              <Icon name="calendar" color={colors.muted} />
              <Text style={[styles.date, !birthday && styles.placeholder]}>{birthday || 'Chọn ngày sinh'}</Text>
            </Pressable>
          </Labelled>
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
          <Labelled label="Giới tính" error={errors.gender}>
            <Segments options={GENDERS} value={values.gender} onChange={set('gender')} />
          </Labelled>
          <View>
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: values.consent }}
              onPress={() => set('consent')(!values.consent)}
              style={styles.consent}
            >
              <View style={[styles.check, values.consent && styles.checked]}>
                {values.consent ? <Icon name="check" color={colors.onPrimary} size={16} /> : null}
              </View>
              <Text style={styles.consentText}>Tôi đã đọc và đồng ý với chính sách xử lý dữ liệu, gồm cả dữ liệu sức khỏe.</Text>
            </Pressable>
            <TextLink label="Đọc chính sách dữ liệu" onPress={() => Linking.openURL(`${webUrl}/privacy`)} />
            {errors.consent ? <Text style={fieldStyles.error}>{errors.consent}</Text> : null}
          </View>
        </Animated.View>
      )}
    </SheetLayout>
  );
}

const useStyles = themed((colors) => ({
  progress: { flexDirection: 'row', gap: space.sm },
  notch: { flex: 1, height: 6, borderRadius: radius.pill, backgroundColor: colors.line },
  done: { backgroundColor: colors.primary },
  step: { gap: space.md },
  date: { ...text.body, color: colors.ink },
  placeholder: { color: colors.muted },
  consent: { flexDirection: 'row', gap: space.md, minHeight: 48 },
  check: {
    width: 24,
    height: 24,
    borderRadius: radius.field / 2,
    borderWidth: 1,
    borderColor: colors.muted,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checked: { borderColor: colors.primary, backgroundColor: colors.primary },
  consentText: { ...text.body, flex: 1, color: colors.ink },
}));
