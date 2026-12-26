import { useIsFocused, useNavigation } from '@react-navigation/native';
import {
  type Allergy,
  BLOOD_TYPE_LABELS,
  type Condition,
  fetchIngredients,
  fetchMedicalTimeline,
  fetchProfileHealth,
  formatDecimal,
  medicationSummary,
  type ProfileHealth,
  type ProfileSummary,
  sameName,
  SEVERITY_LABELS,
} from '@smart-clinic/shared';
import { useCallback } from 'react';
import { Text, View } from 'react-native';

import { formatDate } from '../lib/format';
import { supabase } from '../lib/supabase';
import { useLoad } from '../lib/useLoad';
import type { AppNavigation } from '../nav/Tabs';
import { useProfiles } from '../profiles/ProfilesProvider';
import { ProfileSwitcher } from '../profiles/ProfileSwitcher';
import { fonts, radius, space, text } from '../theme';
import { themed, useColors } from '../themed';
import { SecondaryButton, WebLink } from '../ui/buttons';
import { Screen, Section } from '../ui/Card';
import { LoadError } from '../ui/EmptyState';
import { Icon } from '../ui/Icon';
import { List, ListRow, ValueRow } from '../ui/List';
import { SkeletonList } from '../ui/Skeleton';
import { Pill, type PillTone } from '../ui/StatusPill';
import { bySeverity } from './allergies';

const SEVERITY_TONES: Record<NonNullable<Allergy['severity']>, PillTone> = { MILD: 'plain', MODERATE: 'warn', SEVERE: 'danger' };

const UNDECLARED = 'Chưa khai báo';

async function loadHealth(profileId: string) {
  const health = await fetchProfileHealth(supabase, profileId);
  const ingredients = health.allergies.some(({ ingredientId }) => ingredientId)
    ? await fetchIngredients(supabase).catch((error) => {
        console.warn(error);
        return [];
      })
    : [];
  return { health, ingredientNames: new Map(ingredients.map(({ id, name }) => [id, name])) };
}

async function loadTimeline(profileId: string) {
  const timeline = await fetchMedicalTimeline(supabase, profileId);
  if (!timeline) throw new Error('PROFILE_NOT_FOUND');
  return timeline;
}

export function HealthScreen() {
  const { selected, failed, reload } = useProfiles();
  const focused = useIsFocused();

  return (
    <Screen title="Sức khỏe" caption={selected && `Hồ sơ của ${selected.fullName}${selected.isOwner ? '' : ' · Chỉ xem'}`}>
      <ProfileSwitcher />
      {!selected && failed ? <LoadError message="Không tải được hồ sơ gia đình." onRetry={reload} /> : null}
      {selected && focused ? <Health key={selected.id} profile={selected} /> : null}
    </Screen>
  );
}

function Health({ profile }: { profile: ProfileSummary }) {
  const colors = useColors();
  const styles = useStyles();
  const { data, failed, reload } = useLoad(useCallback(() => loadHealth(profile.id), [profile.id]));

  if (failed) return <LoadError message={`Không tải được thông tin sức khỏe của ${profile.fullName}.`} onRetry={reload} />;
  if (!data) return <SkeletonList label="Đang tải thông tin sức khỏe" />;
  const { health, ingredientNames } = data;

  return (
    <>
      {health.allergies.length ? (
        <Section title="Dị ứng">
          <List>
            {bySeverity(health.allergies).map((allergy) => (
              <AllergyRow key={allergy.id} allergy={allergy} ingredient={allergy.ingredientId ? ingredientNames.get(allergy.ingredientId) : undefined} />
            ))}
          </List>
        </Section>
      ) : (
        <View accessible style={styles.undeclared}>
          <Icon name="info" color={colors.warn} size={24} />
          <View style={styles.undeclaredText}>
            <Text style={styles.undeclaredTitle}>Chưa khai báo dị ứng</Text>
            <Text style={styles.warning}>Không có nghĩa là không dị ứng.</Text>
          </View>
        </View>
      )}
      <Timeline profile={profile} />
      <Section title="Bệnh nền">
        <List>
          {health.conditions.length ? (
            health.conditions.map((condition) => <ConditionRow key={condition.id} condition={condition} />)
          ) : (
            <ListRow title="Chưa khai báo" />
          )}
        </List>
      </Section>
      <Section title="Chỉ số cơ thể">
        <Vitals health={health} />
      </Section>
      {profile.isOwner ? (
        <View style={styles.update}>
          <WebLink label="Cập nhật trên trang web" path={`/patient/profiles/${profile.id}`} />
        </View>
      ) : null}
    </>
  );
}

function Timeline({ profile }: { profile: ProfileSummary }) {
  const colors = useColors();
  const styles = useStyles();
  const { navigate } = useNavigation<AppNavigation>();
  const { data, failed, reload } = useLoad(useCallback(() => loadTimeline(profile.id), [profile.id]));

  if (failed) return <LoadError message="Không tải được đơn thuốc và kết quả khám." onRetry={reload} />;
  if (!data) return <SkeletonList label="Đang tải đơn thuốc và kết quả khám" rows={2} />;

  return (
    <>
      <Section title="Thuốc đang dùng">
        <List>
          {data.current_medications.length ? (
            data.current_medications.map((item, index) => <ListRow key={index} title={item.drug_name} detail={medicationSummary(item)} />)
          ) : (
            <ListRow title="Không có đơn nào còn hiệu lực" />
          )}
        </List>
        {data.current_medications.length || data.visits.length ? (
          <SecondaryButton icon="bell" label="Lịch uống và nhắc giờ" onPress={() => navigate('Medications', { profileId: profile.id })} />
        ) : null}
      </Section>
      <Section title="Kết quả khám">
        {data.visits.length ? (
          <List>
            {data.visits.map((visit) => (
              <ListRow
                key={visit.appointment_id}
                title={visit.icd10_name ?? visit.diagnosis_text ?? 'Đã khám'}
                detail={`${formatDate(visit.appointment_date)} · ${visit.doctor_name}`}
                trailing={<Icon name="next" color={colors.muted} />}
                onPress={() => navigate('VisitResult', { appointmentId: visit.appointment_id })}
              >
                {visit.lab_tests.length ? <Text style={styles.detail}>Xét nghiệm: {visit.lab_tests.join(', ')}</Text> : null}
              </ListRow>
            ))}
          </List>
        ) : (
          <List>
            <ListRow title="Chưa có kết quả nào" detail="Kết quả hiện ở đây sau khi bác sĩ ký bệnh án." />
          </List>
        )}
      </Section>
    </>
  );
}

function AllergyRow({ allergy, ingredient }: { allergy: Allergy; ingredient?: string }) {
  const styles = useStyles();
  const matched = ingredient ? sameName(ingredient, allergy.allergenText) : !!allergy.ingredientId;
  return (
    <ListRow title={allergy.allergenText}>
      {allergy.reaction ? <Text style={styles.reaction}>{allergy.reaction}</Text> : null}
      {matched ? null : <Text style={styles.detail}>Hoạt chất: {ingredient ?? 'chưa đối chiếu được'}</Text>}
      {allergy.severity || allergy.source === 'DOCTOR' ? (
        <View style={styles.pills}>
          {allergy.severity ? <Pill tone={SEVERITY_TONES[allergy.severity]} label={`Mức độ: ${SEVERITY_LABELS[allergy.severity]}`} /> : null}
          {allergy.source === 'DOCTOR' ? <Pill label="Bác sĩ ghi" /> : null}
        </View>
      ) : null}
    </ListRow>
  );
}

function ConditionRow({ condition }: { condition: Condition }) {
  return (
    <ListRow title={condition.conditionText} detail={condition.onsetDate ? `Khởi phát ${formatDate(condition.onsetDate)}` : undefined}>
      {condition.source === 'DOCTOR' ? <Pill label="Bác sĩ ghi" /> : null}
    </ListRow>
  );
}

function Vitals({ health }: { health: ProfileHealth }) {
  return (
    <List>
      <ValueRow key="blood" label="Nhóm máu" value={BLOOD_TYPE_LABELS[health.bloodType]} quiet={health.bloodType === 'UNKNOWN'} />
      <Measure key="height" label="Chiều cao" value={health.heightCm} unit="cm" />
      <Measure key="weight" label="Cân nặng" value={health.weightKg} unit="kg" />
    </List>
  );
}

function Measure({ label, value, unit }: { label: string; value: number | null; unit: string }) {
  return <ValueRow label={label} value={value === null ? UNDECLARED : `${formatDecimal(value)} ${unit}`} quiet={value === null} />;
}

const useStyles = themed((colors) => ({
  undeclared: { flexDirection: 'row', gap: space.md, marginTop: space.md, padding: space.lg, borderRadius: radius.card, backgroundColor: colors.warnSoft },
  undeclaredText: { flex: 1 },
  update: { marginTop: space.md },
  undeclaredTitle: { ...text.body, fontFamily: fonts.bold, color: colors.warn },
  warning: { ...text.body, color: colors.warn },
  reaction: { ...text.body, color: colors.ink },
  detail: { ...text.caption, color: colors.muted },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs, marginTop: space.xs },
}));
