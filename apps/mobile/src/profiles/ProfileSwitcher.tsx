import type { ProfileSummary } from '@smart-clinic/shared';
import { useRef } from 'react';
import { ScrollView, type ScrollViewInstance, Text, View } from 'react-native';

import { givenName } from '../lib/format';
import { fonts, radius, space } from '../theme';
import { themed, useColors } from '../themed';
import { Avatar } from '../ui/Avatar';
import { Icon } from '../ui/Icon';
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
  const colors = useColors();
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
              style={[styles.pill, active && styles.active]}
            >
              {id ? (
                <Avatar name={fullName} size={44} tone={active ? 'mint' : 'page'} />
              ) : (
                <View style={[styles.group, active && styles.activeGroup]}>
                  <Icon name="family" color={active ? colors.onMint : colors.ink} size={22} />
                </View>
              )}
              <Text style={[styles.label, active && styles.activeLabel]}>{label}</Text>
              {active ? <Icon name="check" color={colors.chosenAccent} size={18} /> : null}
            </PressScale>
          </View>
        );
      })}
    </ScrollView>
  );
}

const useStyles = themed((colors) => ({
  bleed: { flexGrow: 0, marginHorizontal: -space.edge },
  row: { gap: 8, paddingHorizontal: space.edge },
  pill: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 6, paddingRight: 20, borderRadius: radius.pill, backgroundColor: colors.card },
  active: { backgroundColor: colors.chosen },
  group: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.page },
  activeGroup: { backgroundColor: colors.mint },
  label: { fontFamily: fonts.medium, fontSize: 17, color: colors.ink },
  activeLabel: { fontFamily: fonts.bold, color: colors.onChosen },
}));
