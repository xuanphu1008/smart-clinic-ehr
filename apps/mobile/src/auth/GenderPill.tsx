import { Constants, GENDER_LABELS } from '@smart-clinic/shared';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';

import { colors, fonts, motion } from '../theme';
import { Icon } from '../ui/Icon';

const GENDERS = Constants.public.Enums.gender;

export function GenderPill({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  const reduced = useReducedMotion();
  const [width, setWidth] = useState(0);
  const segment = Math.max(0, width - 8) / GENDERS.length;
  const selected = GENDERS.findIndex((gender) => gender === value);
  const position = useSharedValue(0);
  const indicator = useAnimatedStyle(() => ({ transform: [{ translateX: position.value }] }));

  useEffect(() => {
    if (selected < 0) return;
    position.value = reduced ? selected * segment : withSpring(selected * segment, motion.quick);
  }, [selected, segment, reduced, position]);

  return (
    <View accessibilityRole="radiogroup" onLayout={(event) => setWidth(event.nativeEvent.layout.width)} style={styles.track}>
      {selected >= 0 ? <Animated.View style={[styles.indicator, { width: segment }, indicator]} /> : null}
      {GENDERS.map((gender) => (
        <Pressable
          key={gender}
          accessibilityRole="radio"
          accessibilityState={{ checked: value === gender }}
          onPress={() => onChange(gender)}
          style={styles.segment}
        >
          {value === gender ? <Icon name="check" color={colors.ink} size={16} /> : null}
          <Text style={[styles.text, value === gender && styles.selected]}>{GENDER_LABELS[gender]}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { height: 56, flexDirection: 'row', padding: 4, borderRadius: 28, backgroundColor: colors.page },
  indicator: { position: 'absolute', top: 4, bottom: 4, left: 4, borderRadius: 24, backgroundColor: colors.mint },
  segment: { flex: 1, flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center' },
  text: { fontFamily: fonts.medium, fontSize: 16, color: colors.ink },
  selected: { fontFamily: fonts.bold },
});
