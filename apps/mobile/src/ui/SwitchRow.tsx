import { Switch, View } from 'react-native';

import { useColors } from '../themed';
import { Icon, type IconName } from './Icon';
import { ListRow } from './List';

type SwitchRowProps = { title: string; detail?: string; icon: IconName; value: boolean; onChange: (value: boolean) => void };

export function SwitchRow({ title, detail, icon, value, onChange }: SwitchRowProps) {
  const colors = useColors();
  return (
    <ListRow
      title={title}
      detail={detail}
      leading={<Icon name={icon} color={colors.ink} size={22} />}
      trailing={
        <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <Switch
            value={value}
            trackColor={{ false: colors.line, true: colors.soft }}
            thumbColor={value ? colors.primary : colors.muted}
            ios_backgroundColor={colors.line}
          />
        </View>
      }
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      onPress={() => onChange(!value)}
    />
  );
}
