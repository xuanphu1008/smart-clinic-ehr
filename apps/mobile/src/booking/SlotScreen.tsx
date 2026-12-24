import { type RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { DAY_OF_WEEK_LABELS, type DaySlots, fetchAvailableSlots } from '@smart-clinic/shared';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, ScrollView, type ScrollViewInstance, Text, useWindowDimensions, View } from 'react-native';

import { formatDate, formatTime, weekdayOf } from '../lib/format';
import { supabase } from '../lib/supabase';
import { useLoad } from '../lib/useLoad';
import type { AppNavigation, RootParams } from '../nav/Tabs';
import { fonts, radius, space, text } from '../theme';
import { themed } from '../themed';
import { BottomBar } from '../ui/BottomBar';
import { BackButton } from '../ui/buttons';
import { Screen } from '../ui/Card';
import { EmptyState, LoadError } from '../ui/EmptyState';
import { Notice } from '../ui/Notice';
import { PressScale } from '../ui/PressScale';
import { Skeleton } from '../ui/Skeleton';
import { doctorLabel } from '../visits/VisitsScreen';
import { groupSlots } from './slots';

const WEEKDAYS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];

export function SlotScreen() {
  const styles = useStyles();
  const { doctor, again, changing, message, ...chosen } = useRoute<RouteProp<RootParams, 'Slots'>>().params;
  const { navigate, popTo } = useNavigation<AppNavigation>();
  const { data, failed, reload } = useLoad(useCallback(() => fetchAvailableSlots(supabase, doctor.id), [doctor.id]));
  const { fontScale } = useWindowDimensions();
  const [date, setDate] = useState(chosen.date ?? '');
  const [start, setStart] = useState(chosen.start ?? '');
  const days = useRef<ScrollViewInstance>(null);

  useEffect(() => {
    if (message) AccessibilityInfo.announceForAccessibility(message);
  }, [message]);

  const day = data?.find((entry) => entry.date === date) ?? data?.[0];
  const slot = day?.slots.find((entry) => entry.start === start && entry.remaining > 0);

  function proceed() {
    if (!day || !slot) return;
    const next = { doctor, date: day.date, start: slot.start, again };
    if (changing) popTo('Review', next);
    else navigate('Review', next);
  }

  return (
    <Screen
      top={<BackButton label="Đặt lịch khám" />}
      title="Chọn giờ khám"
      caption={`${again ? 'Đặt lại với' : 'Bước 2 trên 3 ·'} ${doctorLabel(doctor.fullName)}`}
      footer={day && slot ? <BottomBar label={`Tiếp tục với ${formatTime(slot.start)}, ${WEEKDAYS[weekdayOf(day.date)]} ${day.date.slice(8)}/${day.date.slice(5, 7)}`} onPress={proceed} /> : null}
    >
      {message ? <Notice danger text={message} /> : null}
      {failed ? <LoadError message="Không tải được khung giờ mới nhất." onRetry={reload} /> : null}
      {!data && !failed ? <Skeleton label="Đang tải khung giờ" height={72} count={4} /> : null}
      {data?.length === 0 ? <EmptyState title="Chưa có khung giờ trống trong 30 ngày tới" detail="Bạn có thể quay lại chọn bác sĩ khác." /> : null}
      {data && day ? (
        <>
          <ScrollView ref={days} horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.row}>
            {data.map((entry) => (
              <View key={entry.date} onLayout={({ nativeEvent }) => entry === day && days.current?.scrollTo({ x: nativeEvent.layout.x - space.edge, animated: false })}>
                <DayTile date={entry.date} active={entry === day} onPress={() => setDate(entry.date)} />
              </View>
            ))}
          </ScrollView>
          {groupSlots(day.slots).map((part) => (
            <View key={part.title} style={styles.part}>
              <Text accessibilityRole="header" style={styles.partName}>
                {part.title}
              </Text>
              <View style={styles.slots}>
                {part.slots.map((entry) => (
                  <View key={entry.start} style={fontScale > 1.3 ? styles.third : styles.quarter}>
                    <SlotButton slot={entry} active={entry === slot} onPress={() => setStart(entry.start)} />
                  </View>
                ))}
              </View>
            </View>
          ))}
        </>
      ) : null}
    </Screen>
  );
}

function DayTile({ date, active, onPress }: { date: string; active: boolean; onPress: () => void }) {
  const styles = useStyles();
  return (
    <PressScale
      accessibilityLabel={`${DAY_OF_WEEK_LABELS[weekdayOf(date)]}, ${formatDate(date)}`}
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={[styles.day, active && styles.active]}
    >
      <Text style={[styles.weekday, active && styles.onActive]}>{WEEKDAYS[weekdayOf(date)]}</Text>
      <Text maxFontSizeMultiplier={1.4} style={[styles.dayNumber, active && styles.onActive]}>{date.slice(8)}</Text>
      <Text style={[styles.weekday, active && styles.onActive]}>Th {Number(date.slice(5, 7))}</Text>
    </PressScale>
  );
}

function SlotButton({ slot, active, onPress }: { slot: DaySlots['slots'][number]; active: boolean; onPress: () => void }) {
  const styles = useStyles();
  const full = slot.remaining <= 0;
  const time = formatTime(slot.start);
  return (
    <PressScale
      accessibilityLabel={full ? `${time}, hết chỗ` : time}
      accessibilityState={{ selected: active, disabled: full }}
      disabled={full}
      onPress={onPress}
      style={[styles.slot, active && styles.active, full && styles.full]}
    >
      <Text style={[styles.time, active && styles.activeTime, full && styles.fullTime]}>{time}</Text>
    </PressScale>
  );
}

const useStyles = themed((colors) => ({
  bleed: { flexGrow: 0, marginHorizontal: -space.edge },
  row: { gap: space.sm, paddingHorizontal: space.edge },
  day: { minWidth: 56, alignItems: 'center', paddingHorizontal: space.sm, paddingVertical: space.md, borderRadius: radius.card, backgroundColor: colors.card },
  active: { backgroundColor: colors.primary },
  weekday: { ...text.caption, color: colors.muted },
  dayNumber: { ...text.heading, color: colors.ink },
  onActive: { color: colors.onPrimary },
  part: { gap: space.sm, marginTop: space.md },
  partName: { ...text.body, fontFamily: fonts.bold, color: colors.ink },
  slots: { flexDirection: 'row', flexWrap: 'wrap', margin: -space.xs },
  quarter: { width: '25%', padding: space.xs },
  third: { width: '33.33%', padding: space.xs },
  slot: { minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: radius.field, backgroundColor: colors.card },
  full: { backgroundColor: 'transparent' },
  time: { ...text.body, fontFamily: fonts.medium, color: colors.ink },
  activeTime: { fontFamily: fonts.bold, color: colors.onPrimary },
  fullTime: { color: colors.muted, textDecorationLine: 'line-through' },
}));
