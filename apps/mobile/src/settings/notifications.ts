import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import type { Reminder } from './reminders';

const VISITS = 'reminders';
const DOSES = 'doses';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

async function prepare() {
  try {
    await Notifications.setNotificationCategoryAsync(DOSES, [
      { identifier: 'TAKEN', buttonTitle: 'Đã uống' },
      { identifier: 'SKIPPED', buttonTitle: 'Bỏ qua' },
    ]);
    if (Platform.OS !== 'android') return;
    await Notifications.setNotificationChannelAsync(VISITS, { name: 'Nhắc lịch khám', importance: Notifications.AndroidImportance.HIGH });
    await Notifications.setNotificationChannelAsync(DOSES, { name: 'Nhắc uống thuốc', importance: Notifications.AndroidImportance.HIGH });
  } catch (error) {
    console.warn(error);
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

let queue = Promise.resolve();

function enqueue(run: () => Promise<void>) {
  queue = queue.then(run).catch(console.warn);
  return queue;
}

export function syncReminders(list: Reminder[]) {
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
  return enqueue(async () => {
    Notifications.clearLastNotificationResponse();
    await Notifications.cancelAllScheduledNotificationsAsync();
    await Notifications.dismissAllNotificationsAsync();
  });
}
