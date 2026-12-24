import { type RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { DAY_OF_WEEK_LABELS, type DoctorDirectoryEntry, fetchAvailableSlots, fetchDoctors, todayInVietnam } from '@smart-clinic/shared';
import { useCallback } from 'react';
import { Text, useWindowDimensions, View } from 'react-native';

import { formatDate, formatMoney, formatTime, relativeDay, weekdayOf } from '../lib/format';
import { supabase } from '../lib/supabase';
import { useLoad } from '../lib/useLoad';
import type { AppNavigation, RootParams } from '../nav/Tabs';
import { fonts, radius, space, text } from '../theme';
import { themed } from '../themed';
import { Avatar } from '../ui/Avatar';
import { BackButton, SecondaryButton, TextButton } from '../ui/buttons';
import { Card, Screen } from '../ui/Card';
import { EmptyState, LoadError } from '../ui/EmptyState';
import { PressScale } from '../ui/PressScale';
import { Skeleton } from '../ui/Skeleton';
import { earliest } from './slots';

const TIME_MIN_WIDTH = 64;

export function DoctorScreen() {
  const { specialty } = useRoute<RouteProp<RootParams, 'Doctors'>>().params;
  const { data, failed, reload } = useLoad(useCallback(() => fetchDoctors(supabase, { specialtyId: specialty.id, activeOnly: true }), [specialty.id]));

  return (
    <Screen top={<BackButton label="Đặt lịch khám" />} title="Chọn bác sĩ và giờ" caption={`Bước 2 trên 3 · ${specialty.name}`}>
      {failed ? <LoadError message="Không tải được danh sách bác sĩ." onRetry={reload} /> : null}
      {!data && !failed ? <Skeleton label="Đang tải bác sĩ" height={176} count={2} /> : null}
      {data?.length === 0 ? <EmptyState title="Chuyên khoa này chưa có bác sĩ nhận lịch" /> : null}
      {data?.map((doctor) => (
        <DoctorCard key={doctor.id} doctor={doctor} />
      ))}
    </Screen>
  );
}

function DoctorCard({ doctor }: { doctor: DoctorDirectoryEntry }) {
  const styles = useStyles();
  const { navigate } = useNavigation<AppNavigation>();
  const { fontScale } = useWindowDimensions();
  const { data, failed } = useLoad(useCallback(() => fetchAvailableSlots(supabase, doctor.id), [doctor.id]));
  const soonest = data ? earliest(data) : undefined;
  const facts = [doctor.degree, doctor.experienceYears > 0 && `${doctor.experienceYears} năm kinh nghiệm`].filter(Boolean).join(' · ');
  const status = failed ? 'Chưa tải được giờ trống.' : !data ? '' : soonest ? `Sớm nhất, ${whenLabel(soonest.date)}` : 'Chưa có giờ trống trong 30 ngày tới.';
  const openSlots = () => navigate('Slots', { doctor });

  return (
    <Card>
      <View accessible style={styles.person}>
        <Avatar name={doctor.fullName} />
        <View style={styles.text}>
          <Text style={styles.name}>{doctor.fullName}</Text>
          {facts ? <Text style={styles.detail}>{facts}</Text> : null}
        </View>
      </View>
      {doctor.bio ? (
        <Text numberOfLines={2} style={styles.detail}>
          {doctor.bio}
        </Text>
      ) : null}
      <View style={styles.foot}>
        {status ? <Text style={styles.status}>{status}</Text> : null}
        <Text style={styles.fee}>{formatMoney(doctor.consultationFee)}</Text>
      </View>
      {failed ? (
        <SecondaryButton label="Xem giờ khám" accessibilityLabel={`Xem giờ khám của ${doctor.fullName}`} onPress={openSlots} />
      ) : !data ? (
        <Skeleton label="Đang tải giờ trống" height={48} />
      ) : soonest ? (
        <View style={styles.times}>
          {soonest.slots.map(({ start }) => (
            <View key={start} style={[styles.cell, { minWidth: TIME_MIN_WIDTH * fontScale }]}>
              <PressScale
                accessibilityLabel={`${doctor.fullName}, ${formatTime(start)}, ${DAY_OF_WEEK_LABELS[weekdayOf(soonest.date)]}, ${formatDate(soonest.date)}`}
                onPress={() => navigate('Review', { doctor, date: soonest.date, start })}
                style={styles.time}
              >
                <Text style={styles.timeText}>{formatTime(start)}</Text>
              </PressScale>
            </View>
          ))}
          <TextButton label="Giờ khác" accessibilityLabel={`Giờ khác của ${doctor.fullName}`} onPress={openSlots} />
        </View>
      ) : null}
    </Card>
  );
}

function whenLabel(date: string) {
  const weekday = DAY_OF_WEEK_LABELS[weekdayOf(date)];
  const day = relativeDay(date, todayInVietnam()) || weekday;
  return `${day.charAt(0).toLocaleLowerCase('vi')}${day.slice(1)} ${date.slice(8)}/${date.slice(5, 7)}`;
}

const useStyles = themed((colors) => ({
  person: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  text: { flex: 1 },
  name: { ...text.body, fontFamily: fonts.bold, color: colors.ink },
  detail: { ...text.caption, color: colors.muted },
  status: { ...text.caption, flexShrink: 1, color: colors.muted },
  foot: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: space.md, rowGap: space.xs },
  fee: { ...text.body, marginLeft: 'auto', fontFamily: fonts.medium, color: colors.ink },
  times: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: space.sm },
  cell: { flexGrow: 1, flexBasis: 0 },
  time: { minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: radius.field, backgroundColor: colors.soft },
  timeText: { ...text.body, fontFamily: fonts.medium, color: colors.onSoft },
}));
