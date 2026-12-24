import type { ReactNode } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { fonts, space } from '../theme';
import { themed, useColors } from '../themed';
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
  const colors = useColors();
  const styles = useStyles();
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
            <Icon name="close" color={colors.ink} />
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

const useStyles = themed((colors) => ({
  layout: { flexShrink: 1, paddingHorizontal: space.edge, paddingTop: 12, paddingBottom: 12, gap: 14 },
  header: { gap: 2, paddingTop: 10 },
  bar: { flexDirection: 'row' },
  back: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 6 },
  backText: { fontFamily: fonts.medium, fontSize: 16, color: colors.muted },
  closeSpot: { position: 'absolute', top: 4, right: 0 },
  close: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.page },
  title: { paddingRight: 56, fontFamily: fonts.medium, fontSize: 28, lineHeight: 38, letterSpacing: -0.5, color: colors.ink },
  subtitle: { paddingRight: 56, fontFamily: fonts.body, fontSize: 16, color: colors.muted },
  scroll: { flexGrow: 0, flexShrink: 1, marginHorizontal: -4 },
  fields: { gap: 14, padding: 4 },
  footer: { gap: 8 },
  message: { padding: 12, borderRadius: 16, overflow: 'hidden', backgroundColor: colors.dangerSoft, fontFamily: fonts.medium, fontSize: 16, color: colors.danger },
}));
