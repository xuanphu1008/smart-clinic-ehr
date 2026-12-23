import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HomeScreen } from '../home/HomeScreen';
import { FamilyScreen } from '../profiles/FamilyScreen';
import { ProfileSwitcher } from '../profiles/ProfileSwitcher';
import { colors, fonts, radius } from '../theme';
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

function VisitsScreen() {
  return (
    <Screen title="Lịch khám">
      <ProfileSwitcher />
      <EmptyState title={BUILDING} detail="Hiện bạn có thể xem danh sách lịch khám trên trang web." />
    </Screen>
  );
}

function HealthScreen() {
  return (
    <Screen title="Sức khỏe">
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
          tabBarStyle: { height: 76 + bottom, paddingTop: 8, borderTopWidth: 0, elevation: 0, backgroundColor: colors.card },
          tabBarIconStyle: styles.iconBox,
          tabBarIcon: ({ focused }) => (
            <View style={[styles.icon, focused && styles.focusedIcon]}>
              <Icon name={TABS[route.name].icon} color={focused ? colors.ink : colors.muted} size={22} />
            </View>
          ),
          tabBarLabel: ({ focused }) => (
            <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={[styles.label, focused && styles.focusedLabel]}>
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
  iconBox: { width: 60, height: 34 },
  icon: { width: 60, height: 34, alignItems: 'center', justifyContent: 'center', borderRadius: radius.pill },
  focusedIcon: { backgroundColor: colors.mint },
  label: { marginTop: 2, fontFamily: fonts.medium, fontSize: 14, color: colors.muted },
  focusedLabel: { fontFamily: fonts.bold, color: colors.ink },
});
