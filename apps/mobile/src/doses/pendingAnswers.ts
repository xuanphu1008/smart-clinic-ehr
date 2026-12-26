import { confirmDoses } from '@smart-clinic/shared';
import * as SecureStore from 'expo-secure-store';

import { chunkedStorage } from '../auth/chunkedStorage';
import { supabase } from '../lib/supabase';
import { answerQueue } from './answerQueue';

export const pendingAnswers = answerQueue(chunkedStorage(SecureStore), (doseIds, answer) => confirmDoses(supabase, doseIds, answer));
