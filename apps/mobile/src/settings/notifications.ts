import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import type { Reminder } from './reminders';

const CHANNEL = 'reminders';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

async function ensureChannel() {
  if (Platform.OS !== 'android') return;
  try {
    await Notifications.setNotificationChannelAsync(CHANNEL, { name: 'Nhắc lịch khám', importance: Notifications.AndroidImportance.HIGH });
  } catch (error) {
    console.warn(error);
  }
}

export async function allowReminders() {
  try {
    await ensureChannel();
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
    await ensureChannel();
    await Notifications.cancelAllScheduledNotificationsAsync();
    for (const { appointmentId, at, body } of list) {
      await Notifications.scheduleNotificationAsync({
        content: { title: 'Smart Clinic', body, data: { appointmentId } },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: CHANNEL },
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
