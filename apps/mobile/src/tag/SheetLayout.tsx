import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '../theme';
import { Icon } from '../ui/Icon';
import { PressScale } from '../ui/PressScale';
import { Stagger } from '../ui/Stagger';

type SheetLayoutProps = {
  title: string;
  subtitle: string;
  message?: string;
  footer: ReactNode;
  onClose: () => void;
  onBack?: () => void;
  children?: ReactNode;
};

export function SheetLayout({ title, subtitle, message, footer, onClose, onBack, children }: SheetLayoutProps) {
  return (
    <View style={styles.layout}>
      <Stagger index={0} style={styles.header}>
        {onBack ? (
          <View style={styles.bar}>
            <PressScale onPress={onBack} style={styles.back}>
              <Icon name="back" color={colors.muted} />
              <Text style={styles.backText}>Quay lại</Text>
            </PressScale>
          </View>
        ) : null}
        <Text accessibilityRole="header" style={styles.title}>
          {title}
        </Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
        <View style={styles.closeSpot}>
          <PressScale accessibilityLabel="Đóng" onPress={onClose} style={styles.close}>
            <Icon name="close" color={colors.muted} />
          </PressScale>
        </View>
      </Stagger>
      {children ? (
        <ScrollView style={styles.scroll} contentContainerStyle={styles.fields} keyboardShouldPersistTaps="handled">
          <Stagger index={1} style={styles.fields}>
            {children}
          </Stagger>
        </ScrollView>
      ) : null}
      <Stagger index={2} style={styles.footer}>
        {message ? (
          <Text accessibilityLiveRegion="assertive" style={styles.message}>
            {message}
          </Text>
        ) : null}
        {footer}
      </Stagger>
    </View>
  );
}

const styles = StyleSheet.create({
  layout: { flexShrink: 1, paddingHorizontal: 20, paddingTop: 4, paddingBottom: 12, gap: 14 },
  header: { gap: 2, paddingTop: 10 },
  bar: { flexDirection: 'row' },
  back: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6 },
  backText: { fontFamily: fonts.medium, fontSize: 16, color: colors.muted },
  closeSpot: { position: 'absolute', top: 6, right: -12 },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: fonts.display, fontSize: 26, color: colors.ink },
  subtitle: { fontFamily: fonts.body, fontSize: 16, color: colors.muted },
  scroll: { flexGrow: 0, flexShrink: 1, marginHorizontal: -4 },
  fields: { gap: 14, padding: 4 },
  footer: { gap: 8 },
  message: { fontFamily: fonts.medium, fontSize: 16, color: colors.error },
});
