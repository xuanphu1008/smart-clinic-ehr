import { useRef } from 'react';
import { ScrollView, type ScrollViewInstance, StyleSheet, Text, View } from 'react-native';

import { givenName } from '../lib/format';
import { colors, fonts, radius, space } from '../theme';
import { Avatar } from '../ui/Avatar';
import { Icon } from '../ui/Icon';
import { PressScale } from '../ui/PressScale';
import { useProfiles } from './ProfilesProvider';

export function ProfileSwitcher() {
  const { profiles, selected, select } = useProfiles();
  const list = useRef<ScrollViewInstance>(null);
  if (!profiles || !selected) return null;

  return (
    <ScrollView ref={list} horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.row}>
      {profiles.map((profile) => {
        const active = profile.id === selected.id;
        return (
          <View key={profile.id} onLayout={({ nativeEvent }) => active && list.current?.scrollTo({ x: nativeEvent.layout.x - space.edge })}>
            <PressScale
              accessibilityLabel={`Xem hồ sơ của ${profile.fullName}`}
              accessibilityState={{ selected: active }}
              onPress={() => select(profile.id)}
              style={[styles.pill, active && styles.active]}
            >
              <Avatar name={profile.fullName} size={44} tone={active ? 'mint' : 'page'} />
              <Text style={[styles.label, active && styles.activeLabel]}>{givenName(profile.fullName)}</Text>
              {active ? <Icon name="check" color={colors.mint} size={18} /> : null}
            </PressScale>
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  bleed: { flexGrow: 0, marginHorizontal: -space.edge },
  row: { gap: 8, paddingHorizontal: space.edge },
  pill: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 6, paddingRight: 20, borderRadius: radius.pill, backgroundColor: colors.card },
  active: { backgroundColor: colors.ink },
  label: { fontFamily: fonts.medium, fontSize: 17, color: colors.ink },
  activeLabel: { fontFamily: fonts.bold, color: colors.onDeep },
});
