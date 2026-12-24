import { useState } from 'react';

import { SheetLayout } from '../auth/SheetLayout';
import { DangerButton, PrimaryButton, SecondaryButton } from './buttons';
import { SheetModal, useShake } from './SheetModal';

export type ConfirmProps = {
  title: string;
  detail: string;
  action: string;
  busy: string;
  danger?: boolean;
  cancel: string;
  run: () => Promise<string | void>;
  onClose: () => void;
};

const UNAVAILABLE = 'Chưa thực hiện được lúc này. Vui lòng thử lại.';

export function ConfirmSheet({ title, detail, action, busy, danger, cancel, run, onClose }: ConfirmProps) {
  const [message, setMessage] = useState('');
  const [running, setRunning] = useState(false);
  const { shakes, fail } = useShake();

  async function submit() {
    if (running) return;
    setRunning(true);
    setMessage('');
    let error: string | void;
    try {
      error = await run();
    } catch (thrown) {
      console.warn(thrown);
      error = UNAVAILABLE;
    }
    if (!error) return onClose();
    setMessage(error);
    setRunning(false);
    fail(error);
  }

  const close = () => {
    if (!running) onClose();
  };

  const Confirm = danger ? DangerButton : PrimaryButton;

  return (
    <SheetModal shakes={shakes} onClose={close}>
      <SheetLayout
        title={title}
        subtitle={detail}
        message={message}
        onClose={close}
        footer={
          <>
            <Confirm label={running ? busy : action} disabled={running} onPress={submit} />
            <SecondaryButton label={cancel} disabled={running} onPress={close} />
          </>
        }
      />
    </SheetModal>
  );
}
