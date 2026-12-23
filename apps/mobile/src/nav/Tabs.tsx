import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HomeScreen } from '../home/HomeScreen';
import { FamilyScreen } from '../profiles/FamilyScreen';
import { useProfiles } from '../profiles/ProfilesProvider';
import { ProfileSwitcher } from '../profiles/ProfileSwitcher';
import { colors, dock, fonts, space } from '../theme';
import { Screen } from '../ui/Card';
import { EmptyState } from '../ui/EmptyState';
import { Icon, type IconName } from '../ui/Icon';

export type TabParams = { Home: undefined; Visits: undefined; Health: undefined; Family: undefined };

const Tab = createBottomTabNavigator<TabParams>();

const TABS: Record<keyof TabParams, { title: string; icon: IconName }> = {
  Home: { title: 'Trang chủ', icon: 'home' },
  Visits: { title: 'Lịch khám', icon: 'calendar' },
  Health: { title: 'Sức khỏe', icon: 'heart' },
  Family: { title: 'Gia đình', icon: 'family' },
};

const theme = { ...DefaultTheme, colors: { ...DefaultTheme.colors, background: colors.page } };

const BUILDING = 'Tính năng đang được xây dựng';

const viewing = (name?: string) => name && `Hồ sơ của ${name}`;

function VisitsScreen() {
  const { selected } = useProfiles();
  return (
    <Screen title="Lịch khám" caption={viewing(selected?.fullName)}>
      <ProfileSwitcher />
      <EmptyState title={BUILDING} detail="Hiện bạn có thể xem danh sách lịch khám trên trang web." />
    </Screen>
  );
}

function HealthScreen() {
  const { selected } = useProfiles();
  return (
    <Screen title="Sức khỏe" caption={viewing(selected?.fullName)}>
      <ProfileSwitcher />
      <EmptyState title={BUILDING} detail="Hiện bạn có thể xem dị ứng và bệnh nền trên trang web." />
    </Screen>
  );
}

export function Tabs() {
  const { bottom } = useSafeAreaInsets();
  return (
    <NavigationContainer theme={theme}>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          headerShown: false,
          title: TABS[route.name].title,
          tabBarStyle: [styles.dock, { bottom: bottom + dock.gap }],
          tabBarItemStyle: styles.item,
          tabBarActiveBackgroundColor: colors.mint,
          tabBarIconStyle: styles.iconBox,
          tabBarIcon: ({ focused }) => (
            <Icon name={TABS[route.name].icon} color={focused ? colors.ink : colors.muted} size={24} />
          ),
          tabBarLabel: ({ focused }) => (
            <Text allowFontScaling={false} numberOfLines={1} style={[styles.label, focused && styles.focusedLabel]}>
              {TABS[route.name].title}
            </Text>
          ),
        })}
      >
        <Tab.Screen name="Home" component={HomeScreen} />
        <Tab.Screen name="Visits" component={VisitsScreen} />
        <Tab.Screen name="Health" component={HealthScreen} />
        <Tab.Screen name="Family" component={FamilyScreen} />
      </Tab.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  dock: {
    position: 'absolute',
    height: dock.height,
    marginHorizontal: space.edge,
    paddingTop: 6,
    paddingBottom: 6,
    paddingHorizontal: 6,
    borderTopWidth: 0,
    borderRadius: 34,
    backgroundColor: colors.card,
    elevation: 0,
    boxShadow: '0px 8px 28px rgba(20,28,27,0.14)',
  },
  item: { borderRadius: 28, overflow: 'hidden' },
  iconBox: { width: 28, height: 28 },
  label: { marginTop: 2, fontFamily: fonts.medium, fontSize: 14, color: colors.muted },
  focusedLabel: { fontFamily: fonts.bold, color: colors.ink },
});
