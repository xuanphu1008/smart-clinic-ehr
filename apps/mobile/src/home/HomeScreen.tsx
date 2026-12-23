import { type CurrentUser, fetchProfiles, GENDER_LABELS, type ProfileSummary, RELATIONSHIP_LABELS } from '@smart-clinic/shared';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { supabase } from '../lib/supabase';
import { colors, fonts } from '../theme';
import { PrimaryButton, TextLink } from '../ui/buttons';
import { Stagger } from '../ui/Stagger';

const initial = (name: string) => name.trim().split(/\s+/).pop()?.[0]?.toUpperCase() ?? '';

export function HomeScreen({ user }: { user: CurrentUser }) {
  const insets = useSafeAreaInsets();
  const [profiles, setProfiles] = useState<ProfileSummary[] | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    setFailed(false);
    fetchProfiles(supabase, user.id).then(setProfiles, (error) => {
      console.warn(error);
      setFailed(true);
    });
  }, [user.id]);

  useEffect(load, [load]);

  return (
    <View style={[styles.content, { paddingTop: insets.top + 12, paddingBottom: insets.bottom }]}>
      <Stagger index={0} style={styles.header}>
        <View style={styles.top}>
          <Text style={styles.overline}>SMART CLINIC</Text>
          <TextLink label="Đăng xuất" onPress={() => supabase.auth.signOut({ scope: 'local' })} />
        </View>
        <View style={styles.hello}>
          <Text accessibilityRole="header" style={styles.greeting}>
            Chào, {user.fullName}
          </Text>
          <Avatar name={user.fullName} />
        </View>
      </Stagger>
      <ScrollView style={styles.scroll} contentContainerStyle={styles.list}>
        <Stagger index={1}>
          <Text style={styles.section}>Hồ sơ gia đình</Text>
        </Stagger>
        {failed ? (
          <View style={styles.state}>
            <Text style={styles.detail}>Không tải được hồ sơ.</Text>
            <PrimaryButton label="Thử lại" onPress={load} />
          </View>
        ) : !profiles ? (
          <ActivityIndicator accessibilityLabel="Đang tải hồ sơ" color={colors.ink} />
        ) : profiles.length === 0 ? (
          <Text style={styles.detail}>Chưa có hồ sơ nào.</Text>
        ) : (
          profiles.map((profile, index) => (
            <Stagger key={profile.id} index={2 + index}>
              <View accessible style={styles.card}>
                <Avatar name={profile.fullName} />
                <View style={styles.info}>
                  <Text style={styles.name}>{profile.fullName}</Text>
                  <View style={styles.meta}>
                    <Text style={styles.chip}>{RELATIONSHIP_LABELS[profile.relationship]}</Text>
                    <Text style={styles.detail}>
                      {GENDER_LABELS[profile.gender]} · {profile.dateOfBirth.split('-').reverse().join('/')}
                    </Text>
                  </View>
                </View>
              </View>
            </Stagger>
          ))
        )}
        <Stagger index={3 + (profiles?.length ?? 0)}>
          <View style={styles.note}>
            <Text style={styles.noteText}>Đặt lịch khám trên điện thoại đang được hoàn thiện. Hiện bạn có thể đặt lịch trên trang web.</Text>
          </View>
        </Stagger>
      </ScrollView>
    </View>
  );
}

function Avatar({ name }: { name: string }) {
  return (
    <View importantForAccessibility="no-hide-descendants" style={styles.avatar}>
      <Text maxFontSizeMultiplier={1.2} style={styles.initial}>
        {initial(name)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1, paddingHorizontal: 20, backgroundColor: colors.page },
  header: { gap: 4 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  overline: { fontFamily: fonts.medium, fontSize: 13, letterSpacing: 2.5, color: colors.muted },
  hello: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  greeting: { flex: 1, fontFamily: fonts.medium, fontSize: 32, lineHeight: 42, letterSpacing: -0.5, color: colors.ink },
  scroll: { marginHorizontal: -20 },
  list: { gap: 12, paddingHorizontal: 20, paddingTop: 28, paddingBottom: 24 },
  section: { fontFamily: fonts.bold, fontSize: 16, color: colors.ink },
  state: { gap: 12 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: 28,
    backgroundColor: colors.card,
  },
  avatar: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.mint },
  initial: { fontFamily: fonts.bold, fontSize: 18, color: colors.ink },
  info: { flex: 1, gap: 6 },
  name: { fontFamily: fonts.bold, fontSize: 17, color: colors.ink },
  meta: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 2,
    borderRadius: 10,
    overflow: 'hidden',
    backgroundColor: colors.page,
    fontFamily: fonts.medium,
    fontSize: 14,
    color: colors.ink,
  },
  detail: { fontFamily: fonts.body, fontSize: 16, color: colors.muted },
  note: { marginTop: 8, padding: 18, borderRadius: 28, borderWidth: 1, borderStyle: 'dashed', borderColor: colors.muted },
  noteText: { fontFamily: fonts.body, fontSize: 16, color: colors.muted, textAlign: 'center' },
});
