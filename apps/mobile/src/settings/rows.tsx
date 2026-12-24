import type { ReactNode } from 'react';
import { Text, View } from 'react-native';

import { fonts } from '../theme';
import { themed, useColors } from '../themed';
import { Icon, type IconName } from '../ui/Icon';
import { PressScale } from '../ui/PressScale';

type RowProps = { icon: IconName; label: string; detail?: string };

export function Row({ icon, label, detail, children }: RowProps & { children?: ReactNode }) {
  const colors = useColors();
  const styles = useStyles();
  return (
    <View style={styles.row}>
      <View style={styles.badge}>
        <Icon name={icon} color={colors.ink} size={22} />
      </View>
      <View style={styles.text}>
        <Text style={styles.label}>{label}</Text>
        {detail ? <Text style={styles.detail}>{detail}</Text> : null}
      </View>
      {children}
    </View>
  );
}

export function LinkRow({ external, onPress, ...row }: RowProps & { external?: boolean; onPress: () => void }) {
  const colors = useColors();
  return (
    <PressScale accessibilityRole={external ? 'link' : 'button'} onPress={onPress}>
      <Row {...row}>
        <Icon name={external ? 'open' : 'next'} color={colors.muted} />
      </Row>
    </PressScale>
  );
}

const useStyles = themed((colors) => ({
  row: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 14 },
  badge: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.page },
  text: { flex: 1 },
  label: { fontFamily: fonts.medium, fontSize: 17, lineHeight: 25, color: colors.ink },
  detail: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.muted },
}));
