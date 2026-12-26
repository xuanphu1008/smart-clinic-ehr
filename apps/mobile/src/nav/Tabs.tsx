import { type BottomTabNavigationProp, createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { type CompositeNavigationProp, DefaultTheme, NavigationContainer, type NavigatorScreenParams, useNavigation } from '@react-navigation/native';
import { createNativeStackNavigator, type NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { DoctorDirectoryEntry, Specialty } from '@smart-clinic/shared';
import { clearLastNotificationResponse, dismissNotificationAsync, useLastNotificationResponse } from 'expo-notifications';
import { useEffect } from 'react';
import { Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { DoctorScreen } from '../booking/DoctorScreen';
import { ReviewScreen } from '../booking/ReviewScreen';
import { SlotScreen } from '../booking/SlotScreen';
import { SpecialtyScreen } from '../booking/SpecialtyScreen';
import { useDoses } from '../doses/DosesProvider';
import { MedicationsScreen } from '../doses/MedicationsScreen';
import { pendingAnswers } from '../doses/pendingAnswers';
import { HealthScreen } from '../health/HealthScreen';
import { VisitResultScreen } from '../health/VisitResultScreen';
import { HomeScreen } from '../home/HomeScreen';
import { FamilyScreen } from '../profiles/FamilyScreen';
import { useProfiles } from '../profiles/ProfilesProvider';
import { AccessScreen } from '../settings/AccessScreen';
import { DeletionScreen } from '../settings/DeletionScreen';
import { useLock } from '../settings/LockProvider';
import { openedDose } from '../settings/reminders';
import { SettingsScreen } from '../settings/SettingsScreen';
import { fonts, motion, radius, space, text } from '../theme';
import { themed, useColors } from '../themed';
import { Icon, type IconName } from '../ui/Icon';
import { TicketScreen } from '../visits/TicketScreen';
import { VisitsScreen } from '../visits/VisitsScreen';

export type TabParams = { Home: undefined; Visits: { profileId?: string } | undefined; Health: undefined; Family: undefined };

export type RootParams = {
  Main: NavigatorScreenParams<TabParams>;
  Ticket: { appointmentId: string; notice?: string };
  VisitResult: { appointmentId: string };
  Medications: { profileId: string; date?: string; openedAt?: number };
  Specialties: undefined;
  Doctors: { specialty: Specialty };
  Slots: { doctor: DoctorDirectoryEntry; again?: boolean; date?: string; start?: string; changing?: boolean; message?: string };
  Review: { doctor: DoctorDirectoryEntry; date: string; start: string; again?: boolean };
  Settings: undefined;
  Access: undefined;
  Deletion: undefined;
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

function TabIcon({ name, active }: { name: IconName; active: boolean }) {
  const colors = useColors();
  const styles = useStyles();
  const reduced = useReducedMotion();
  const progress = useSharedValue(active ? 1 : 0);
  const pill = useAnimatedStyle(() => ({ opacity: progress.value, transform: [{ scaleX: reduced ? 1 : 0.4 + 0.6 * progress.value }] }));

  useEffect(() => {
    progress.value = withTiming(active ? 1 : 0, { duration: motion.fade });
  }, [active, progress]);

  return (
    <View style={styles.icon}>
      <Animated.View style={[styles.pill, pill]} />
      <Icon name={name} color={active ? colors.onSoft : colors.muted} size={24} />
    </View>
  );
}

function TabBar() {
  const styles = useStyles();
  const { bottom } = useSafeAreaInsets();
  const { navigate } = useNavigation<AppNavigation>();
  const { reload } = useDoses();
  const { locked } = useLock();
  const userId = useProfiles().user.id;
  const response = useLastNotificationResponse();

  useEffect(() => {
    if (!response || locked) return;
    const { identifier, content } = response.notification.request;
    const dose = openedDose(content.data, response.actionIdentifier);
    const appointmentId = content.data?.appointmentId;
    if (dose) {
      clearLastNotificationResponse();
      if (dose.userId !== userId) return;
      if (dose.answer) {
        void pendingAnswers.add(userId, dose.doseIds, dose.answer);
        void dismissNotificationAsync(identifier).catch(console.warn);
        void reload();
      }
      navigate('Medications', { profileId: dose.profileId, date: dose.date, openedAt: Date.now() });
    } else if (typeof appointmentId === 'string') {
      clearLastNotificationResponse();
      navigate('Ticket', { appointmentId });
    }
  }, [response, locked, userId, navigate, reload]);

  return (
    <Tab.Navigator
      screenOptions={({ route, navigation }) => {
        const state = navigation.getState();
        const active = state.routes[state.index].key === route.key;
        return {
          headerShown: false,
          animation: 'fade',
          transitionSpec: { animation: 'timing', config: { duration: motion.fade } },
          title: TABS[route.name].title,
          tabBarStyle: [styles.bar, { height: 64 + bottom, paddingBottom: bottom }],
          tabBarItemStyle: styles.item,
          tabBarIconStyle: styles.icon,
          tabBarIcon: () => <TabIcon name={TABS[route.name].icon} active={active} />,
          tabBarLabel: ({ focused }) => (
            <Text allowFontScaling={false} numberOfLines={1} style={[styles.label, focused && styles.focusedLabel]}>
              {TABS[route.name].title}
            </Text>
          ),
        };
      }}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen
        name="Visits"
        component={VisitsScreen}
        listeners={({ navigation }) => ({
          tabPress: (event) => {
            event.preventDefault();
            navigation.navigate('Visits', { profileId: undefined });
          },
        })}
      />
      <Tab.Screen name="Health" component={HealthScreen} />
      <Tab.Screen name="Family" component={FamilyScreen} />
    </Tab.Navigator>
  );
}

export function Tabs() {
  const colors = useColors();
  const reduced = useReducedMotion();
  const theme = { ...DefaultTheme, colors: { ...DefaultTheme.colors, background: colors.page } };

  return (
    <NavigationContainer theme={theme}>
      <Stack.Navigator screenOptions={{ headerShown: false, animation: reduced ? 'fade' : 'ios_from_right' }}>
        <Stack.Screen name="Main" component={TabBar} />
        <Stack.Screen name="Ticket" component={TicketScreen} getId={({ params }) => params.appointmentId} />
        <Stack.Screen name="VisitResult" component={VisitResultScreen} getId={({ params }) => params.appointmentId} />
        <Stack.Screen name="Medications" component={MedicationsScreen} getId={({ params }) => params.profileId} />
        <Stack.Screen name="Specialties" component={SpecialtyScreen} />
        <Stack.Screen name="Doctors" component={DoctorScreen} />
        <Stack.Screen name="Slots" component={SlotScreen} />
        <Stack.Screen name="Review" component={ReviewScreen} />
        <Stack.Screen name="Settings" component={SettingsScreen} />
        <Stack.Screen name="Access" component={AccessScreen} />
        <Stack.Screen name="Deletion" component={DeletionScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const useStyles = themed((colors) => ({
  bar: { paddingTop: space.xs, borderTopWidth: 1, borderTopColor: colors.line, backgroundColor: colors.raised, elevation: 0 },
  item: { padding: 0 },
  icon: { width: 60, height: 32, alignItems: 'center', justifyContent: 'center' },
  pill: { position: 'absolute', width: 60, height: 32, borderRadius: radius.pill, backgroundColor: colors.soft },
  label: { ...text.caption, marginTop: space.xs, fontFamily: fonts.medium, color: colors.muted },
  focusedLabel: { fontFamily: fonts.bold, color: colors.onSoft },
}));
