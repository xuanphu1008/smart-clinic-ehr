import { type RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { bookAppointment, bookingSchema, DAY_OF_WEEK_LABELS, errorMessage, fetchAppointmentIdByBookingCode } from '@smart-clinic/shared';
import * as Haptics from 'expo-haptics';
import { useRef, useState } from 'react';
import { AccessibilityInfo, KeyboardAvoidingView, type ScrollViewInstance, Text, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { useBack } from '../auth/useBack';
import { formatMoney, formatTime, givenName, weekdayOf } from '../lib/format';
import { supabase } from '../lib/supabase';
import type { AppNavigation, RootParams } from '../nav/Tabs';
import { useProfiles } from '../profiles/ProfilesProvider';
import { ProfilePills } from '../profiles/ProfileSwitcher';
import { fonts, radius, space, text } from '../theme';
import { themed } from '../themed';
import { BottomBar } from '../ui/BottomBar';
import { BackButton, TextButton } from '../ui/buttons';
import { Card, Screen, Section } from '../ui/Card';
import { EmptyState, LoadError } from '../ui/EmptyState';
import { Field } from '../ui/Field';
import { List } from '../ui/List';
import { PressScale } from '../ui/PressScale';
import { Skeleton } from '../ui/Skeleton';
import { doctorLabel } from '../visits/VisitsScreen';
import { isSlotGone } from './slots';

const NOTE_MAX = 500;

export function ReviewScreen() {
  const styles = useStyles();
  const { doctor, date, start, again } = useRoute<RouteProp<RootParams, 'Review'>>().params;
  const { navigate, popToTop } = useNavigation<AppNavigation>();
  const { profiles, selected, failed: profilesFailed, reload: reloadProfiles, select } = useProfiles();

  const [profileId, setProfileId] = useState(selected?.isOwner ? selected.id : '');
  const [note, setNote] = useState('');
  const [writing, setWriting] = useState(false);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [time, setTime] = useState(`${date} ${start}`);
  const locked = useRef(false);
  const page = useRef<ScrollViewInstance>(null);
  const reduced = useReducedMotion();
  useBack(sending, () => {});

  if (time !== `${date} ${start}`) {
    setTime(`${date} ${start}`);
    setMessage('');
  }

  const own = profiles?.filter(({ isOwner }) => isOwner);
  const patient = own?.find(({ id }) => id === profileId);

  function choose(id: string) {
    setProfileId(id);
    setMessage('');
  }

  function buzz(type: Haptics.NotificationFeedbackType) {
    Haptics.notificationAsync(type).catch(() => {});
  }

  function fail(text: string) {
    setMessage(text);
    buzz(Haptics.NotificationFeedbackType.Error);
    AccessibilityInfo.announceForAccessibility(text);
  }

  async function submit() {
    if (locked.current) return;
    const input = bookingSchema.safeParse({ profileId, symptomsNote: note });
    if (!input.success) return fail(input.error.issues[0].message);

    locked.current = true;
    setSending(true);
    setMessage('');
    let bookingCode: string;
    try {
      bookingCode = await bookAppointment(supabase, { ...input.data, doctorId: doctor.id, date, slotStart: start });
    } catch (error) {
      console.warn(error);
      locked.current = false;
      setSending(false);
      if (!isSlotGone(error)) return fail(errorMessage(error));
      buzz(Haptics.NotificationFeedbackType.Error);
      navigate('Slots', { doctor, date, changing: true, again, message: errorMessage(error) });
      return;
    }

    buzz(Haptics.NotificationFeedbackType.Success);
    select(profileId);
    const [appointmentId] = await Promise.all([fetchAppointmentIdByBookingCode(supabase, bookingCode).catch(() => null), reloadProfiles()]);
    popToTop();
    if (appointmentId) navigate('Ticket', { appointmentId, notice: `Đã đặt lịch khám cho ${givenName(patient?.fullName ?? '')}.` });
    else navigate('Main', { screen: 'Visits' });
  }

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.page}>
      <Screen
        top={<BackButton label="Đặt lịch khám" disabled={sending} />}
        title="Xem lại và đặt lịch"
        caption={again ? `Đặt lại với ${doctorLabel(doctor.fullName)}` : 'Bước 3 trên 3'}
        scroll={{ ref: page, onLayout: () => writing && page.current?.scrollToEnd({ animated: !reduced }) }}
        footer={
          own?.length ? (
            <BottomBar
              message={message}
              label={sending ? 'Đang đặt lịch…' : patient ? `Đặt lịch cho ${givenName(patient.fullName)}` : 'Đặt lịch'}
              disabled={sending}
              onPress={submit}
            />
          ) : null
        }
      >
        <Card dark>
          <View style={styles.when}>
            <View accessible style={styles.moment}>
              <Text style={styles.date}>
                {DAY_OF_WEEK_LABELS[weekdayOf(date)]}, {date.slice(8)}/{date.slice(5, 7)}
              </Text>
              <Text maxFontSizeMultiplier={1.3} style={styles.clock}>
                {formatTime(start)}
              </Text>
            </View>
            <PressScale
              accessibilityState={{ disabled: sending }}
              disabled={sending}
              layer={styles.date.color}
              onPress={() => navigate('Slots', { doctor, date, start, changing: true, again })}
              style={styles.change}
            >
              <Text style={styles.date}>Đổi giờ</Text>
            </PressScale>
          </View>
        </Card>
        <Section title="Khám cho ai?">
          {!profiles && profilesFailed ? <LoadError message="Không tải được hồ sơ gia đình." onRetry={reloadProfiles} /> : null}
          {!profiles && !profilesFailed ? <Skeleton label="Đang tải hồ sơ" height={48} /> : null}
          {own?.length ? <ProfilePills profiles={own} selectedId={profileId} disabled={sending} onSelect={choose} describe={(name) => `Đặt khám cho ${name}`} /> : null}
          {own && !own.length ? <EmptyState title="Chỉ chủ hồ sơ mới đặt được lịch" detail="Vui lòng thêm hồ sơ trên trang web trước." /> : null}
        </Section>
        <View style={styles.block}>
          <List>
            <Line key="doctor" label="Bác sĩ" value={doctor.fullName} />
            {doctor.roomNumber ? <Line key="room" label="Nơi khám" value={`Phòng ${doctor.roomNumber}`} /> : null}
            <Line key="fee" label="Phí khám" value={formatMoney(doctor.consultationFee)} />
          </List>
        </View>
        {writing ? (
          <View style={styles.note}>
            <Field
              autoFocus
              label="Triệu chứng (không bắt buộc)"
              icon="note"
              placeholder="Ví dụ: ho khan ba ngày, sốt nhẹ"
              value={note}
              onChangeText={setNote}
              editable={!sending}
              maxLength={NOTE_MAX}
              multiline
            />
            <Text style={styles.count}>
              {note.length}/{NOTE_MAX}
            </Text>
          </View>
        ) : (
          <View style={styles.add}>
            <TextButton icon="note" label="Thêm ghi chú cho bác sĩ" disabled={sending} onPress={() => setWriting(true)} />
          </View>
        )}
      </Screen>
    </KeyboardAvoidingView>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  const styles = useStyles();
  return (
    <View accessible style={styles.line}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

const useStyles = themed((colors) => ({
  page: { flex: 1, backgroundColor: colors.page },
  when: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: space.md },
  moment: { flexGrow: 1 },
  date: { ...text.body, fontFamily: fonts.bold, color: colors.onDeep },
  clock: { ...text.number, color: colors.onDeep },
  change: { minHeight: 48, justifyContent: 'center', paddingHorizontal: space.xl, borderRadius: radius.pill, backgroundColor: colors.frost },
  block: { marginTop: space.edge },
  line: { minHeight: 56, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', alignContent: 'center', justifyContent: 'space-between', columnGap: space.md, paddingHorizontal: space.lg, paddingVertical: space.md },
  label: { ...text.caption, color: colors.muted },
  value: { ...text.body, flexGrow: 1, flexShrink: 1, fontFamily: fonts.medium, color: colors.ink, textAlign: 'right' },
  add: { alignSelf: 'flex-start', marginTop: space.md },
  note: { gap: space.xs, marginTop: space.md },
  count: { ...text.caption, alignSelf: 'flex-end', color: colors.muted },
}));
