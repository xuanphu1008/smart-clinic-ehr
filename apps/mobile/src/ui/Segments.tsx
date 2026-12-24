import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';

import { fonts, motion } from '../theme';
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
  track: { minHeight: 56, flexDirection: 'row', padding: 4, borderRadius: 28 },
  indicator: { position: 'absolute', top: 4, bottom: 4, left: 4, borderRadius: 24, backgroundColor: colors.soft },
  segment: { flex: 1, flexDirection: 'row', gap: 6, paddingHorizontal: 8, alignItems: 'center', justifyContent: 'center' },
  text: { flexShrink: 1, fontFamily: fonts.medium, fontSize: 16, color: colors.ink },
  selected: { fontFamily: fonts.bold, color: colors.onSoft },
}));
