import { confirmDoses } from '@smart-clinic/shared';
import { getLastNotificationResponse } from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';

import { chunkedStorage } from '../auth/chunkedStorage';
import { supabase } from '../lib/supabase';
import { openedDose } from '../settings/reminders';
import { answerQueue } from './answerQueue';

export const pendingAnswers = answerQueue(chunkedStorage(SecureStore), (doseIds, answer) => confirmDoses(supabase, doseIds, answer));

export async function keepOpenedAnswer() {
  try {
    const response = getLastNotificationResponse();
    const dose = response && openedDose(response.notification.request.content.data, response.actionIdentifier);
    if (!dose?.answer) return false;
    await pendingAnswers.add(dose.userId, dose.doseIds, dose.answer);
    return true;
  } catch (error) {
    console.warn(error);
    return false;
  }
}
