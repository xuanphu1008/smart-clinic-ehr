import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';

import { fonts, motion, radius, space, text } from '../theme';
import { themed, useColors } from '../themed';
import { Icon } from './Icon';

type SegmentsProps<T extends string> = { options: { value: T; label: string }[]; value: string; surface?: 'page' | 'card'; onChange: (value: T) => void };

export function Segments<T extends string>({ options, value, surface = 'page', onChange }: SegmentsProps<T>) {
  const colors = useColors();
  const styles = useStyles();
  const reduced = useReducedMotion();
  const [width, setWidth] = useState(0);
  const segment = Math.max(0, width - 8) / options.length;
  const selected = options.findIndex((option) => option.value === value);
  const position = useSharedValue(0);
  const indicator = useAnimatedStyle(() => ({ transform: [{ translateX: position.value }] }));

  useEffect(() => {
    if (selected < 0) return;
    position.value = reduced ? selected * segment : withSpring(selected * segment, motion.quick);
  }, [selected, segment, reduced, position]);

  return (
    <View accessibilityRole="radiogroup" onLayout={(event) => setWidth(event.nativeEvent.layout.width)} style={[styles.track, { backgroundColor: colors[surface] }]}>
      {selected >= 0 ? <Animated.View style={[styles.indicator, { width: segment }, indicator]} /> : null}
      {options.map((option) => (
        <Pressable
          key={option.value}
          accessibilityRole="radio"
          accessibilityState={{ checked: value === option.value }}
          onPress={() => onChange(option.value)}
          style={styles.segment}
        >
          {value === option.value ? <Icon name="check" color={colors.onSoft} size={16} /> : null}
          <Text adjustsFontSizeToFit numberOfLines={1} maxFontSizeMultiplier={1.3} style={[styles.text, value === option.value && styles.selected]}>
            {option.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const useStyles = themed((colors) => ({
  track: { minHeight: 56, flexDirection: 'row', padding: space.xs, borderRadius: radius.pill },
  indicator: { position: 'absolute', top: space.xs, bottom: space.xs, left: space.xs, borderRadius: radius.pill, backgroundColor: colors.soft },
  segment: { flex: 1, flexDirection: 'row', gap: space.xs, paddingHorizontal: space.sm, alignItems: 'center', justifyContent: 'center' },
  text: { ...text.body, flexShrink: 1, fontFamily: fonts.medium, color: colors.ink },
  selected: { fontFamily: fonts.bold, color: colors.onSoft },
}));
