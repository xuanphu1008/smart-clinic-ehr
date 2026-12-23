import { type BottomTabNavigationProp, createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { type CompositeNavigationProp, DefaultTheme, NavigationContainer, type NavigatorScreenParams } from '@react-navigation/native';
import { createNativeStackNavigator, type NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { DoctorDirectoryEntry, Specialty } from '@smart-clinic/shared';
import { StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DoctorScreen } from '../booking/DoctorScreen';
import { SlotScreen } from '../booking/SlotScreen';
import { SpecialtyScreen } from '../booking/SpecialtyScreen';
import { HomeScreen } from '../home/HomeScreen';
import { FamilyScreen } from '../profiles/FamilyScreen';
import { useProfiles } from '../profiles/ProfilesProvider';
import { ProfileSwitcher } from '../profiles/ProfileSwitcher';
import { colors, dock, fonts, space } from '../theme';
import { Screen } from '../ui/Card';
import { EmptyState } from '../ui/EmptyState';
import { Icon, type IconName } from '../ui/Icon';
import { TicketScreen } from '../visits/TicketScreen';
import { VisitsScreen } from '../visits/VisitsScreen';

export type TabParams = { Home: undefined; Visits: undefined; Health: undefined; Family: undefined };

export type RootParams = {
  Main: NavigatorScreenParams<TabParams>;
  Ticket: { appointmentId: string };
  Specialties: undefined;
  Doctors: { specialty: Specialty };
  Slots: { doctor: DoctorDirectoryEntry };
};

export type AppNavigation = CompositeNavigationProp<BottomTabNavigationProp<TabParams>, NativeStackNavigationProp<RootParams>>;

const Tab = createBottomTabNavigator<TabParams>();
const Stack = createNativeStackNavigator<RootParams>();

const TABS: Record<keyof TabParams, { title: string; icon: IconName }> = {
  Home: { title: 'Trang chủ', icon: 'home' },
  Visits: { title: 'Lịch khám', icon: 'calendar' },
  Health: { title: 'Sức khỏe', icon: 'heart' },
  Family: { title: 'Gia đình', icon: 'family' },
};

const theme = { ...DefaultTheme, colors: { ...DefaultTheme.colors, background: colors.page } };

function HealthScreen() {
  const { selected } = useProfiles();
  return (
    <Screen title="Sức khỏe" caption={selected && `Hồ sơ của ${selected.fullName}`}>
      <ProfileSwitcher />
      <EmptyState title="Tính năng đang được xây dựng" detail="Hiện bạn có thể xem dị ứng và bệnh nền trên trang web." />
    </Screen>
  );
}

function TabBar() {
  const { bottom } = useSafeAreaInsets();
  return (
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
  );
}

export function Tabs() {
  return (
    <NavigationContainer theme={theme}>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Main" component={TabBar} />
        <Stack.Screen name="Ticket" component={TicketScreen} />
        <Stack.Screen name="Specialties" component={SpecialtyScreen} />
        <Stack.Screen name="Doctors" component={DoctorScreen} />
        <Stack.Screen name="Slots" component={SlotScreen} />
      </Stack.Navigator>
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
