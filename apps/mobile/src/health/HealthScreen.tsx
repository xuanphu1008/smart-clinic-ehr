import { useIsFocused } from '@react-navigation/native';
import {
  type Allergy,
  BLOOD_TYPE_LABELS,
  type Condition,
  fetchIngredients,
  fetchProfileHealth,
  formatDecimal,
  type ProfileHealth,
  type ProfileSummary,
  sameName,
  SEVERITY_LABELS,
} from '@smart-clinic/shared';
import { useCallback } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { formatDate } from '../lib/format';
import { supabase } from '../lib/supabase';
import { useLoad } from '../lib/useLoad';
import { useProfiles } from '../profiles/ProfilesProvider';
import { ProfileSwitcher } from '../profiles/ProfileSwitcher';
import { fonts, radius, space } from '../theme';
import { themed, useColors } from '../themed';
import { WebLink } from '../ui/buttons';
import { Card, Rings, Screen, Section } from '../ui/Card';
import { EmptyState, LoadError } from '../ui/EmptyState';
import { Pill, type PillTone } from '../ui/StatusPill';
import { bySeverity } from './allergies';

const SEVERITY_TONES: Record<NonNullable<Allergy['severity']>, PillTone> = { MILD: 'plain', MODERATE: 'warn', SEVERE: 'danger' };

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
  if (!data) return <ActivityIndicator accessibilityLabel="Đang tải thông tin sức khỏe" color={colors.ink} style={styles.loading} />;
  const { health, ingredientNames } = data;

  return (
    <>
      <Section title="Dị ứng">
        {health.allergies.length ? (
          bySeverity(health.allergies).map((allergy) => (
            <AllergyCard key={allergy.id} allergy={allergy} ingredient={allergy.ingredientId ? ingredientNames.get(allergy.ingredientId) : undefined} />
          ))
        ) : (
          <Card style={styles.undeclared}>
            <Text maxFontSizeMultiplier={1.3} style={styles.undeclaredTitle}>
              Chưa khai báo.
            </Text>
            <Text style={styles.undeclaredText}>Không có nghĩa là không dị ứng.</Text>
          </Card>
        )}
      </Section>
      <Section title="Bệnh nền">
        {health.conditions.length ? (
          health.conditions.map((condition) => <ConditionCard key={condition.id} condition={condition} />)
        ) : (
          <EmptyState title="Chưa khai báo" />
        )}
      </Section>
      <Section title="Chỉ số">
        <Vitals health={health} />
      </Section>
      {profile.isOwner ? <WebLink label="Cập nhật trên trang web" path={`/patient/profiles/${profile.id}`} /> : null}
      <Section title="Đơn thuốc và xét nghiệm">
        <EmptyState title="Tính năng đang được xây dựng" />
      </Section>
    </>
  );
}

function AllergyCard({ allergy, ingredient }: { allergy: Allergy; ingredient?: string }) {
  const styles = useStyles();
  return (
    <View accessible style={styles.record}>
      <Text maxFontSizeMultiplier={1.3} style={styles.allergen}>
        {allergy.allergenText}
      </Text>
      {allergy.reaction ? <Text style={styles.reaction}>{allergy.reaction}</Text> : null}
      {ingredient && !sameName(ingredient, allergy.allergenText) ? <Text style={styles.detail}>Hoạt chất: {ingredient}</Text> : null}
      <View style={styles.pills}>
        {allergy.severity ? <Pill tone={SEVERITY_TONES[allergy.severity]} label={`Mức độ: ${SEVERITY_LABELS[allergy.severity]}`} /> : null}
        {allergy.ingredientId ? null : <Pill label="Chưa đối chiếu được" />}
        {allergy.source === 'DOCTOR' ? <Pill label="Bác sĩ ghi" /> : null}
      </View>
    </View>
  );
}

function ConditionCard({ condition }: { condition: Condition }) {
  const styles = useStyles();
  return (
    <View accessible style={styles.record}>
      <Text style={styles.condition}>{condition.conditionText}</Text>
      {condition.onsetDate ? <Text style={styles.detail}>Khởi phát {formatDate(condition.onsetDate)}</Text> : null}
      {condition.source === 'DOCTOR' ? <Pill label="Bác sĩ ghi" /> : null}
    </View>
  );
}

function Vitals({ health }: { health: ProfileHealth }) {
  const styles = useStyles();
  const known = health.bloodType !== 'UNKNOWN';
  return (
    <View style={styles.vitals}>
      <View accessible style={styles.blood}>
        <Rings />
        <Text style={styles.onDark}>Nhóm máu</Text>
        <Text maxFontSizeMultiplier={1.1} style={known ? styles.bloodType : styles.bloodUnknown}>
          {BLOOD_TYPE_LABELS[health.bloodType]}
        </Text>
      </View>
      <View style={styles.measures}>
        <Measure label="Chiều cao" value={health.heightCm} unit="cm" />
        <Measure label="Cân nặng" value={health.weightKg} unit="kg" />
      </View>
    </View>
  );
}

function Measure({ label, value, unit }: { label: string; value: number | null; unit: string }) {
  const styles = useStyles();
  return (
    <View accessible style={styles.measure}>
      <Text style={styles.detail}>{label}</Text>
      {value === null ? (
        <Text style={styles.missing}>Chưa khai báo</Text>
      ) : (
        <Text maxFontSizeMultiplier={1.1} style={styles.number}>
          {formatDecimal(value)}
          <Text style={styles.unit}> {unit}</Text>
        </Text>
      )}
    </View>
  );
}

const useStyles = themed((colors) => ({
  loading: { height: 240 },
  undeclared: { gap: 4, paddingVertical: 24, backgroundColor: colors.warnSoft },
  undeclaredTitle: { fontFamily: fonts.body, fontSize: 28, lineHeight: 38, letterSpacing: -1, color: colors.ink },
  undeclaredText: { fontFamily: fonts.medium, fontSize: 16, lineHeight: 24, color: colors.warn },
  record: { gap: 4, padding: 20, borderRadius: radius.card, backgroundColor: colors.card },
  allergen: { fontFamily: fonts.body, fontSize: 28, lineHeight: 38, letterSpacing: -1, color: colors.ink },
  reaction: { fontFamily: fonts.body, fontSize: 16, lineHeight: 24, color: colors.ink },
  detail: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.muted },
  pills: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 },
  condition: { fontFamily: fonts.medium, fontSize: 20, lineHeight: 28, letterSpacing: -0.4, color: colors.ink },
  vitals: { flexDirection: 'row', gap: space.gap },
  blood: { flex: 1, minHeight: 208, justifyContent: 'space-between', overflow: 'hidden', padding: 20, borderRadius: radius.card, backgroundColor: colors.deep },
  onDark: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.onDeepMuted },
  bloodType: { marginLeft: -4, fontFamily: fonts.light, fontSize: 80, lineHeight: 96, letterSpacing: -5, color: colors.mint },
  bloodUnknown: { fontFamily: fonts.light, fontSize: 32, lineHeight: 42, letterSpacing: -1, color: colors.onDeep },
  measures: { flex: 1, gap: space.gap },
  measure: { flex: 1, justifyContent: 'space-between', padding: 18, borderRadius: radius.card, backgroundColor: colors.card },
  number: { fontFamily: fonts.light, fontSize: 40, lineHeight: 50, letterSpacing: -2, color: colors.ink },
  unit: { fontFamily: fonts.medium, fontSize: 16, letterSpacing: 0, color: colors.muted },
  missing: { fontFamily: fonts.medium, fontSize: 16, lineHeight: 24, color: colors.ink },
}));
