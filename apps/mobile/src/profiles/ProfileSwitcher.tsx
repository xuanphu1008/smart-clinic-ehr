import type { ProfileSummary } from '@smart-clinic/shared';
import { useRef } from 'react';
import { ScrollView, type ScrollViewInstance, Text, View } from 'react-native';

import { givenName } from '../lib/format';
import { fonts, radius, space, text } from '../theme';
import { themed } from '../themed';
import { Avatar } from '../ui/Avatar';
import { PressScale } from '../ui/PressScale';
import { useProfiles } from './ProfilesProvider';

export function ProfileSwitcher() {
  const { profiles, selected, select } = useProfiles();
  if (!profiles || !selected) return null;
  return <ProfilePills profiles={profiles} selectedId={selected.id} onSelect={select} describe={(name) => `Xem hồ sơ của ${name}`} />;
}

type ProfilePillsProps = {
  profiles: ProfileSummary[];
  selectedId: string;
  everyone?: string;
  disabled?: boolean;
  onSelect: (id: string) => void;
  describe: (name: string) => string;
};

export function ProfilePills({ profiles, selectedId, everyone, disabled, onSelect, describe }: ProfilePillsProps) {
  const { toneOf } = useProfiles();
  const styles = useStyles();
  const list = useRef<ScrollViewInstance>(null);
  const choices = profiles.map(({ id, fullName }) => ({ id, fullName, label: givenName(fullName), hint: describe(fullName) }));
  if (everyone) choices.unshift({ id: '', fullName: '', label: everyone, hint: everyone });

  return (
    <ScrollView ref={list} horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.row}>
      {choices.map(({ id, fullName, label, hint }) => {
        const active = id === selectedId;
        return (
          <View key={id} onLayout={({ nativeEvent }) => active && list.current?.scrollTo({ x: nativeEvent.layout.x - space.edge })}>
            <PressScale
              accessibilityLabel={hint}
              accessibilityState={{ selected: active, disabled }}
              disabled={disabled}
              onPress={() => onSelect(id)}
              style={[styles.pill, !id && styles.everyone, active && styles.active]}
            >
              {id ? <Avatar name={fullName} size={28} tone={toneOf(id)} /> : null}
              <Text style={[styles.label, active && styles.activeLabel]}>{label}</Text>
            </PressScale>
          </View>
        );
      })}
    </ScrollView>
  );
}

const useStyles = themed((colors) => ({
  bleed: { flexGrow: 0, marginHorizontal: -space.edge },
  row: { gap: space.sm, paddingHorizontal: space.edge },
  pill: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingLeft: space.sm, paddingRight: space.md, borderRadius: radius.pill, borderWidth: 2, borderColor: 'transparent', backgroundColor: colors.card },
  everyone: { paddingLeft: space.lg, paddingRight: space.lg, justifyContent: 'center' },
  active: { borderColor: colors.onSoft, backgroundColor: colors.soft },
  label: { ...text.body, fontFamily: fonts.medium, color: colors.ink },
  activeLabel: { fontFamily: fonts.bold, color: colors.onSoft },
}));
