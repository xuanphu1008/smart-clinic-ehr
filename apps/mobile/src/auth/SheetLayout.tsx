import type { ReactNode } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { fonts, radius, space, text } from '../theme';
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
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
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
          <Stagger index={1} style={styles.fields}>
            {children}
          </Stagger>
        ) : null}
      </ScrollView>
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
  layout: { flexShrink: 1, paddingHorizontal: space.edge, paddingVertical: space.md, gap: space.md },
  header: { gap: space.xs, paddingTop: space.sm },
  bar: { flexDirection: 'row' },
  back: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: space.xs },
  backText: { ...text.body, fontFamily: fonts.medium, color: colors.muted },
  closeSpot: { position: 'absolute', top: space.xs, right: 0 },
  close: { width: 48, height: 48, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.page },
  title: { ...text.title, paddingRight: 48 + space.sm, color: colors.ink },
  subtitle: { ...text.body, paddingRight: 48 + space.sm, color: colors.muted },
  scroll: { flexGrow: 0, flexShrink: 1, marginHorizontal: -space.xs },
  content: { gap: space.md, padding: space.xs },
  fields: { gap: space.md },
  footer: { gap: space.sm },
  message: { ...text.body, padding: space.md, borderRadius: radius.field, overflow: 'hidden', backgroundColor: colors.dangerSoft, fontFamily: fonts.medium, color: colors.danger },
}));
