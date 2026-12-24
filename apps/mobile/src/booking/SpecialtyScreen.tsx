import { useNavigation } from '@react-navigation/native';
import { fetchDoctors, fetchSpecialties } from '@smart-clinic/shared';
import { Text } from 'react-native';

import { supabase } from '../lib/supabase';
import { useLoad } from '../lib/useLoad';
import type { AppNavigation } from '../nav/Tabs';
import { text } from '../theme';
import { themed, useColors } from '../themed';
import { BackButton } from '../ui/buttons';
import { Screen, Section } from '../ui/Card';
import { EmptyState, LoadError } from '../ui/EmptyState';
import { Icon } from '../ui/Icon';
import { List, ListRow } from '../ui/List';
import { Skeleton } from '../ui/Skeleton';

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
    <Screen top={<BackButton label="Đặt lịch khám" />} title="Chọn chuyên khoa" caption="Bước 1 trên 3">
      {failed ? <LoadError message="Không tải được danh sách chuyên khoa." onRetry={reload} /> : null}
      {!data && !failed ? <Skeleton label="Đang tải chuyên khoa" height={64} count={5} /> : null}
      {open?.length ? (
        <List>
          {open.map(({ specialty, doctors }) => (
            <ListRow
              key={specialty.id}
              title={specialty.name}
              detail={`${doctors.length} bác sĩ`}
              trailing={<Icon name="next" color={colors.muted} />}
              accessibilityLabel={`${specialty.name}, ${doctors.length} bác sĩ nhận lịch`}
              onPress={() => navigate('Doctors', { specialty })}
            />
          ))}
        </List>
      ) : data ? (
        <EmptyState title="Chưa có bác sĩ nhận lịch" detail="Hiện chưa có chuyên khoa nào mở đặt lịch." />
      ) : null}
      {open?.length && closed?.length ? (
        <Section title="Chưa có bác sĩ nhận lịch">
          <Text style={styles.closed}>{closed.map(({ specialty }) => specialty.name).join(' · ')}</Text>
        </Section>
      ) : null}
    </Screen>
  );
}

const useStyles = themed((colors) => ({
  closed: { ...text.caption, color: colors.muted },
}));
