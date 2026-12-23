import type { ReactNode } from 'react';
import { ScrollView, type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, fonts, radius, space } from '../theme';

export function Screen({ title, children }: { title: string; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView style={styles.page} contentContainerStyle={[styles.content, { paddingTop: insets.top + space.edge }]}>
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      {children}
    </ScrollView>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={styles.sectionTitle}>
        {title}
      </Text>
      {children}
    </View>
  );
}

export function Card({ dark, style, children }: { dark?: boolean; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  return <View style={[styles.card, dark && styles.dark, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.page },
  content: { gap: space.gap, paddingHorizontal: space.edge, paddingBottom: 24 },
  title: { marginBottom: 8, fontFamily: fonts.medium, fontSize: 32, lineHeight: 42, letterSpacing: -0.5, color: colors.ink },
  section: { gap: space.gap, marginTop: 12 },
  sectionTitle: { fontFamily: fonts.bold, fontSize: 18, lineHeight: 26, color: colors.ink },
  card: { gap: space.gap, padding: 20, borderRadius: radius.card, backgroundColor: colors.card },
  dark: { padding: 24, backgroundColor: colors.deep },
});
