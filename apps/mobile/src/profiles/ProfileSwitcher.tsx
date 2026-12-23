import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { givenName } from '../lib/format';
import { colors, fonts, radius, space } from '../theme';
import { Icon } from '../ui/Icon';
import { PressScale } from '../ui/PressScale';
import { useProfiles } from './ProfilesProvider';

export function ProfileSwitcher() {
  const { profiles, selected, select } = useProfiles();
  if (!profiles || !selected) return null;

  return (
    <View style={styles.wrap}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.row}>
        {profiles.map((profile) => {
          const active = profile.id === selected.id;
          return (
            <PressScale
              key={profile.id}
              accessibilityLabel={`Xem hồ sơ của ${profile.fullName}`}
              accessibilityState={{ selected: active }}
              onPress={() => select(profile.id)}
              style={[styles.pill, active && styles.active]}
            >
              {active ? <Icon name="check" color={colors.ink} size={16} /> : null}
              <Text style={[styles.label, active && styles.activeLabel]}>{givenName(profile.fullName)}</Text>
            </PressScale>
          );
        })}
      </ScrollView>
      <Text accessibilityLiveRegion="polite" style={styles.viewing}>
        Đang xem hồ sơ của <Text style={styles.viewingName}>{selected.fullName}</Text>
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: space.gap },
  bleed: { marginHorizontal: -space.edge },
  row: { gap: 8, paddingHorizontal: space.edge },
  pill: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 20, borderRadius: radius.pill, backgroundColor: colors.card },
  active: { backgroundColor: colors.mint },
  label: { fontFamily: fonts.body, fontSize: 16, color: colors.ink },
  activeLabel: { fontFamily: fonts.bold },
  viewing: { fontFamily: fonts.body, fontSize: 16, lineHeight: 24, color: colors.muted },
  viewingName: { fontFamily: fonts.bold, color: colors.ink },
});
