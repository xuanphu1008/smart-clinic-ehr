import { type CurrentUser, fetchProfiles, GENDER_LABELS, type ProfileSummary, RELATIONSHIP_LABELS } from '@smart-clinic/shared';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { supabase } from '../lib/supabase';
import { colors, fonts } from '../theme';

export function HomePage({ user }: { user: CurrentUser }) {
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
    <View style={styles.page}>
      <Text accessibilityRole="header" style={styles.greeting}>
        Chào, {user.fullName}
      </Text>
      <Text style={styles.section}>Hồ sơ gia đình</Text>
      <ScrollView style={styles.list} contentContainerStyle={styles.rows}>
        {failed ? (
          <>
            <Text style={styles.text}>Không tải được hồ sơ.</Text>
            <Pressable accessibilityRole="button" onPress={load} style={styles.button}>
              <Text style={styles.buttonText}>Thử lại</Text>
            </Pressable>
          </>
        ) : !profiles ? (
          <ActivityIndicator accessibilityLabel="Đang tải hồ sơ" color={colors.cover} />
        ) : profiles.length === 0 ? (
          <Text style={styles.text}>Chưa có hồ sơ nào.</Text>
        ) : (
          profiles.map((profile) => (
            <View key={profile.id} accessible style={styles.row}>
              <Text style={styles.name}>{profile.fullName}</Text>
              <Text style={styles.text}>
                {RELATIONSHIP_LABELS[profile.relationship]} · {GENDER_LABELS[profile.gender]} ·{' '}
                {profile.dateOfBirth.split('-').reverse().join('/')}
              </Text>
            </View>
          ))
        )}
      </ScrollView>
      <Pressable accessibilityRole="button" onPress={() => supabase.auth.signOut({ scope: 'local' })} style={styles.button}>
        <Text style={styles.buttonText}>Đăng xuất</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, gap: 12, paddingLeft: 34, paddingRight: 20, paddingVertical: 24 },
  greeting: { fontFamily: fonts.display, fontSize: 22, color: colors.ink },
  section: { fontFamily: fonts.bold, fontSize: 16, color: colors.cover },
  list: { flex: 1 },
  rows: { gap: 4 },
  row: { paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: colors.paperEdge },
  name: { fontFamily: fonts.medium, fontSize: 17, color: colors.ink },
  text: { fontFamily: fonts.body, fontSize: 16, color: colors.ink },
  button: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.cover,
  },
  buttonText: { fontFamily: fonts.medium, fontSize: 16, color: colors.cover },
});
