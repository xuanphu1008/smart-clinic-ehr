import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import type { Reminder } from './reminders';

const VISITS = 'reminders';
const DOSES = 'doses';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

const CHANNELS = { [VISITS]: 'Nhắc lịch khám', [DOSES]: 'Nhắc uống thuốc' };

async function prepare() {
  await Notifications.setNotificationCategoryAsync(DOSES, [
    { identifier: 'TAKEN', buttonTitle: 'Đã uống' },
    { identifier: 'SKIPPED', buttonTitle: 'Bỏ qua' },
  ]).catch(console.warn);
  if (Platform.OS !== 'android') return;
  for (const [id, name] of Object.entries(CHANNELS)) {
    await Notifications.setNotificationChannelAsync(id, { name, importance: Notifications.AndroidImportance.HIGH }).catch(console.warn);
  }
}

export async function allowReminders() {
  try {
    await prepare();
    if ((await Notifications.getPermissionsAsync()).granted) return true;
    return (await Notifications.requestPermissionsAsync()).granted;
  } catch (error) {
    console.warn(error);
    return false;
  }
}

export async function remindersAllowed() {
  try {
    return (await Notifications.getPermissionsAsync()).granted;
  } catch (error) {
    console.warn(error);
    return false;
  }
}

export async function exactTimesAllowed() {
  try {
    return Platform.OS !== 'android' || (await Notifications.getExactAlarmPermissionsAsync()).granted;
  } catch (error) {
    console.warn(error);
    return true;
  }
}

export async function allowExactTimes() {
  try {
    const { granted } = await Notifications.requestExactAlarmPermissionsAsync();
    if (granted) void syncReminders(latest);
    return granted;
  } catch (error) {
    console.warn(error);
    return false;
  }
}

let latest: Reminder[] = [];
let queue = Promise.resolve();

function enqueue(run: () => Promise<void>) {
  queue = queue.then(run).catch(console.warn);
  return queue;
}

export function syncReminders(list: Reminder[]) {
  latest = list;
  return enqueue(async () => {
    await prepare();
    await Notifications.cancelAllScheduledNotificationsAsync();
    for (const { at, body, ...data } of list) {
      const dose = 'doseIds' in data;
      await Notifications.scheduleNotificationAsync({
        content: { title: 'Smart Clinic', body, data, ...(dose && { categoryIdentifier: DOSES }) },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: dose ? DOSES : VISITS },
      });
    }
  });
}

export function clearReminders() {
  latest = [];
  return enqueue(async () => {
    Notifications.clearLastNotificationResponse();
    await Notifications.cancelAllScheduledNotificationsAsync();
    await Notifications.dismissAllNotificationsAsync();
  });
}
