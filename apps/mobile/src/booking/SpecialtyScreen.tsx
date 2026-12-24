import { useNavigation } from '@react-navigation/native';
import { type DoctorDirectoryEntry, fetchDoctors, fetchSpecialties, type Specialty } from '@smart-clinic/shared';
import { ActivityIndicator, Text, View } from 'react-native';

import { supabase } from '../lib/supabase';
import { useLoad } from '../lib/useLoad';
import type { AppNavigation } from '../nav/Tabs';
import { fonts, radius, space } from '../theme';
import { themed, useColors } from '../themed';
import { Avatar } from '../ui/Avatar';
import { BackButton } from '../ui/buttons';
import { Card, CornerArrow, Screen, Section } from '../ui/Card';
import { EmptyState, LoadError } from '../ui/EmptyState';
import { PressScale } from '../ui/PressScale';

const FACES = 2;

const loadDirectory = async () => {
  const [specialties, doctors] = await Promise.all([fetchSpecialties(supabase), fetchDoctors(supabase, { activeOnly: true })]);
  return specialties.map((specialty) => ({ specialty, doctors: doctors.filter(({ specialtyId }) => specialtyId === specialty.id) }));
};

export function SpecialtyScreen() {
  const colors = useColors();
  const styles = useStyles();
  const { navigate } = useNavigation<AppNavigation>();
  const { data, failed, reload } = useLoad(loadDirectory);
  const open = data?.filter(({ doctors }) => doctors.length);
  const closed = data?.filter(({ doctors }) => !doctors.length);

  return (
    <Screen top={<BackButton />} title={'Bạn cần\nkhám gì?'} caption="Bước 1 trên 3">
      {failed ? <LoadError message="Không tải được danh sách chuyên khoa." onRetry={reload} /> : null}
      {!data && !failed ? <ActivityIndicator accessibilityLabel="Đang tải chuyên khoa" color={colors.ink} style={styles.loading} /> : null}
      {open?.length ? (
        <View style={styles.grid}>
          {open.map(({ specialty, doctors }) => (
            <View key={specialty.id} style={styles.cell}>
              <SpecialtyTile specialty={specialty} doctors={doctors} onPress={() => navigate('Doctors', { specialty })} />
            </View>
          ))}
        </View>
      ) : data ? (
        <EmptyState title="Chưa có bác sĩ nhận lịch" detail="Hiện chưa có chuyên khoa nào mở đặt lịch." />
      ) : null}
      {open?.length && closed?.length ? (
        <Section title="Chưa có bác sĩ nhận lịch">
          <Card>
            <Text style={styles.closed}>{closed.map(({ specialty }) => specialty.name).join(' · ')}</Text>
          </Card>
        </Section>
      ) : null}
    </Screen>
  );
}

function SpecialtyTile({ specialty, doctors, onPress }: { specialty: Specialty; doctors: DoctorDirectoryEntry[]; onPress: () => void }) {
  const styles = useStyles();
  return (
    <PressScale accessibilityLabel={`${specialty.name}, ${doctors.length} bác sĩ nhận lịch`} onPress={onPress} style={styles.tile}>
      <View style={styles.faces}>
        {doctors.slice(0, FACES).map((doctor, index) => (
          <View key={doctor.id} style={[styles.face, index > 0 && styles.overlap]}>
            <Avatar name={doctor.fullName} size={44} tone={index === 0 ? 'mint' : 'page'} />
          </View>
        ))}
      </View>
      <View>
        <Text maxFontSizeMultiplier={1.3} style={styles.name}>
          {specialty.name}
        </Text>
        <Text style={styles.count}>{doctors.length} bác sĩ</Text>
      </View>
      <CornerArrow />
    </PressScale>
  );
}

const useStyles = themed((colors) => ({
  loading: { height: 240 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.gap },
  cell: { flexGrow: 1, flexBasis: '45%' },
  tile: { minHeight: 188, justifyContent: 'space-between', gap: 24, padding: 18, borderRadius: radius.card, backgroundColor: colors.card },
  faces: { flexDirection: 'row' },
  face: { padding: 3, borderRadius: radius.pill, backgroundColor: colors.card },
  overlap: { marginLeft: -20 },
  name: { fontFamily: fonts.body, fontSize: 28, lineHeight: 36, letterSpacing: -1, color: colors.ink },
  count: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.muted },
  closed: { fontFamily: fonts.body, fontSize: 16, lineHeight: 26, color: colors.muted },
}));
