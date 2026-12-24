import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { fonts, space, text } from '../theme';
import { themed } from '../themed';
import { PrimaryButton } from './buttons';

type BottomBarProps = { label: string; message?: string; disabled?: boolean; onPress: () => void };

export function BottomBar({ label, message, disabled, onPress }: BottomBarProps) {
  const styles = useStyles();
  const { bottom } = useSafeAreaInsets();
  return (
    <View accessibilityLiveRegion="polite" style={[styles.bar, { paddingBottom: space.lg + bottom }]}>
      {message ? (
        <Text accessibilityLiveRegion="assertive" style={styles.message}>
          {message}
        </Text>
      ) : null}
      <PrimaryButton label={label} disabled={disabled} onPress={onPress} />
    </View>
  );
}

const useStyles = themed((colors) => ({
  bar: { gap: space.md, paddingHorizontal: space.edge, paddingTop: space.lg, borderTopWidth: 1, borderTopColor: colors.line, backgroundColor: colors.raised },
  message: { ...text.body, fontFamily: fonts.medium, color: colors.danger },
}));
