import { Pressable, Text, View } from 'react-native';

import { radius, space, text } from '../theme';
import { themed, useColors } from '../themed';
import { Icon } from './Icon';

type CheckRowProps = { label: string; checked: boolean; onChange: (checked: boolean) => void; disabled?: boolean };

export function CheckRow({ label, checked, onChange, disabled }: CheckRowProps) {
  const colors = useColors();
  const styles = useStyles();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked, disabled }}
      disabled={disabled}
      onPress={() => onChange(!checked)}
      style={styles.row}
    >
      <View style={[styles.check, checked && styles.checked]}>
        {checked ? <Icon name="check" color={colors.onPrimary} size={16} /> : null}
      </View>
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

const useStyles = themed((colors) => ({
  row: { flexDirection: 'row', gap: space.md, minHeight: 48 },
  check: {
    width: 24,
    height: 24,
    borderRadius: radius.field / 2,
    borderWidth: 1,
    borderColor: colors.muted,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checked: { borderColor: colors.primary, backgroundColor: colors.primary },
  label: { ...text.body, flex: 1, color: colors.ink },
}));
