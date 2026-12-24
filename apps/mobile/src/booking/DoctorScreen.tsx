import { type RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { type DoctorDirectoryEntry, fetchDoctors } from '@smart-clinic/shared';
import { useCallback } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { formatMoney } from '../lib/format';
import { supabase } from '../lib/supabase';
import { useLoad } from '../lib/useLoad';
import type { AppNavigation, RootParams } from '../nav/Tabs';
import { fonts } from '../theme';
import { themed, useColors } from '../themed';
import { Avatar } from '../ui/Avatar';
import { BackButton } from '../ui/buttons';
import { CornerArrow, Screen } from '../ui/Card';
import { EmptyState, LoadError } from '../ui/EmptyState';
import { PressScale } from '../ui/PressScale';

export function DoctorScreen() {
  const colors = useColors();
  const styles = useStyles();
  const { specialty } = useRoute<RouteProp<RootParams, 'Doctors'>>().params;
  const { navigate } = useNavigation<AppNavigation>();
  const { data, failed, reload } = useLoad(useCallback(() => fetchDoctors(supabase, { specialtyId: specialty.id, activeOnly: true }), [specialty.id]));

  return (
    <Screen top={<BackButton />} title="Chọn bác sĩ" caption={`Bước 2 trên 3 · ${specialty.name}`}>
      {failed ? <LoadError message="Không tải được danh sách bác sĩ." onRetry={reload} /> : null}
      {!data && !failed ? <ActivityIndicator accessibilityLabel="Đang tải bác sĩ" color={colors.ink} style={styles.loading} /> : null}
      {data?.length === 0 ? <EmptyState title="Chuyên khoa này chưa có bác sĩ nhận lịch" /> : null}
      {data?.map((doctor) => (
        <DoctorCard key={doctor.id} doctor={doctor} onPress={() => navigate('Slots', { doctor })} />
      ))}
    </Screen>
  );
}

function DoctorCard({ doctor, onPress }: { doctor: DoctorDirectoryEntry; onPress: () => void }) {
  const styles = useStyles();
  const facts = [doctor.experienceYears > 0 && `${doctor.experienceYears} năm kinh nghiệm`, doctor.roomNumber && `Phòng ${doctor.roomNumber}`].filter(Boolean).join(' · ');

  return (
    <PressScale onPress={onPress} accessibilityHint="Chọn ngày và giờ khám" style={styles.card}>
      <View style={styles.person}>
        <Avatar name={doctor.fullName} size={64} />
        <View style={styles.text}>
          {doctor.degree ? <Text style={styles.detail}>{doctor.degree}</Text> : null}
          <Text style={styles.name}>{doctor.fullName}</Text>
        </View>
      </View>
      {doctor.bio ? (
        <Text numberOfLines={3} style={styles.bio}>
          {doctor.bio}
        </Text>
      ) : null}
      <View style={styles.foot}>
        <View>
          <Text style={styles.detail}>Phí khám</Text>
          <Text maxFontSizeMultiplier={1.2} style={styles.fee}>
            {formatMoney(doctor.consultationFee)}
          </Text>
        </View>
        {facts ? <Text style={[styles.detail, styles.facts]}>{facts}</Text> : null}
      </View>
      <CornerArrow />
    </PressScale>
  );
}

const useStyles = themed((colors) => ({
  loading: { height: 240 },
  card: { gap: 16, padding: 18, borderRadius: 36, backgroundColor: colors.card },
  person: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingRight: 52 },
  text: { flex: 1 },
  name: { fontFamily: fonts.medium, fontSize: 20, lineHeight: 28, letterSpacing: -0.4, color: colors.ink },
  detail: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.muted },
  bio: { fontFamily: fonts.body, fontSize: 16, lineHeight: 24, color: colors.ink },
  foot: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', columnGap: 16, rowGap: 4 },
  fee: { fontFamily: fonts.light, fontSize: 32, lineHeight: 42, letterSpacing: -1.2, color: colors.ink },
  facts: { paddingBottom: 6 },
}));
