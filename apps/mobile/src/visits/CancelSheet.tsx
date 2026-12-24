import { type Appointment, cancelAppointment, errorMessage, todayInVietnam } from '@smart-clinic/shared';
import { useState } from 'react';

import { SheetLayout } from '../auth/SheetLayout';
import { formatTime } from '../lib/format';
import { supabase } from '../lib/supabase';
import { DangerButton, SecondaryButton } from '../ui/buttons';
import { Field } from '../ui/Field';
import { SheetModal, useShake } from '../ui/SheetModal';
import { dayLabel, doctorLabel } from './VisitsScreen';

const REASON_REQUIRED = errorMessage({ message: 'CANCEL_REASON_REQUIRED' });

export function CancelSheet({ visit, patient, onClose, onChanged, onCancelled }: { visit: Appointment; patient: string; onClose: () => void; onChanged: () => Promise<void>; onCancelled: () => void }) {
  const [reason, setReason] = useState('');
  const [missing, setMissing] = useState(false);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const { shakes, fail } = useShake();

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
    <SheetModal shakes={shakes} onClose={close}>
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
    </SheetModal>
  );
}
