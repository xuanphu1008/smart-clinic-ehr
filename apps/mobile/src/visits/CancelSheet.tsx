import { type Appointment, cancelAppointment, errorMessage, todayInVietnam } from '@smart-clinic/shared';
import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import { AccessibilityInfo, KeyboardAvoidingView, Modal, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Sheet } from '../auth/Sheet';
import { SheetLayout } from '../auth/SheetLayout';
import { formatTime } from '../lib/format';
import { supabase } from '../lib/supabase';
import { themed } from '../themed';
import { DangerButton, SecondaryButton } from '../ui/buttons';
import { Field } from '../ui/Field';
import { dayLabel, doctorLabel } from './VisitsScreen';

const REASON_REQUIRED = errorMessage({ message: 'CANCEL_REASON_REQUIRED' });

export function CancelSheet({ visit, patient, onClose, onChanged, onCancelled }: { visit: Appointment; patient: string; onClose: () => void; onChanged: () => Promise<void>; onCancelled: () => void }) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const [reason, setReason] = useState('');
  const [missing, setMissing] = useState(false);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [shakes, setShakes] = useState(0);

  function fail(text: string) {
    setShakes((count) => count + 1);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
    AccessibilityInfo.announceForAccessibility(text);
  }

  async function submit() {
    if (sending) return;
    if (!reason.trim()) {
      setMissing(true);
      return fail(REASON_REQUIRED);
    }
    setSending(true);
    setMessage('');
    try {
      await cancelAppointment(supabase, visit.id, reason.trim());
    } catch (error) {
      console.warn(error);
      const text = errorMessage(error);
      setMessage(text);
      setSending(false);
      fail(text);
      void onChanged();
      return;
    }
    await onChanged();
    onCancelled();
    onClose();
  }

  const close = () => {
    if (!sending) onClose();
  };

  const day = dayLabel(visit.appointmentDate, todayInVietnam());
  const doctor = visit.doctorFullName ? ` với ${doctorLabel(visit.doctorFullName)}` : '';

  return (
    <Modal transparent statusBarTranslucent navigationBarTranslucent animationType="fade" onRequestClose={close}>
      <KeyboardAvoidingView behavior="padding" style={styles.veil}>
        <View style={[styles.frame, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
          <Sheet shakes={shakes}>
            <SheetLayout
              title="Hủy lịch khám?"
              subtitle={`${patient} khám${doctor}, ${formatTime(visit.slotStartTime)} ${day.charAt(0).toLocaleLowerCase('vi')}${day.slice(1)}. Hủy rồi không khôi phục được.`}
              message={message}
              onClose={close}
              footer={
                <>
                  <DangerButton label={sending ? 'Đang hủy…' : 'Hủy lịch khám'} disabled={sending} onPress={submit} />
                  <SecondaryButton label="Giữ lịch khám" disabled={sending} onPress={close} />
                </>
              }
            >
              <Field
                label="Lý do hủy"
                icon="note"
                placeholder="Ví dụ: bận việc đột xuất"
                value={reason}
                onChangeText={(text) => {
                  setReason(text);
                  setMissing(false);
                }}
                error={missing ? REASON_REQUIRED : undefined}
                editable={!sending}
                maxLength={200}
                returnKeyType="done"
              />
            </SheetLayout>
          </Sheet>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const useStyles = themed((colors) => ({
  veil: { flex: 1, backgroundColor: colors.veil },
  frame: { flex: 1, justifyContent: 'flex-end' },
}));
