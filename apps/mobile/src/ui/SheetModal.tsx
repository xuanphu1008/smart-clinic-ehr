import * as Haptics from 'expo-haptics';
import { type ReactNode, useState } from 'react';
import { AccessibilityInfo, KeyboardAvoidingView, Modal, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Sheet } from '../auth/Sheet';
import { useLock } from '../settings/LockProvider';
import { themed } from '../themed';

export function useShake() {
  const [shakes, setShakes] = useState(0);

  function fail(text: string) {
    setShakes((count) => count + 1);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
    AccessibilityInfo.announceForAccessibility(text);
  }

  return { shakes, fail };
}

export function SheetModal({ shakes, onClose, children }: { shakes: number; onClose: () => void; children: ReactNode }) {
  const styles = useStyles();
  const insets = useSafeAreaInsets();
  const { locked } = useLock();
  if (locked) return null;
  return (
    <Modal transparent statusBarTranslucent navigationBarTranslucent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior="padding" style={styles.veil}>
        <View style={[styles.frame, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
          <Sheet shakes={shakes}>{children}</Sheet>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const useStyles = themed((colors) => ({
  veil: { flex: 1, backgroundColor: colors.veil },
  frame: { flex: 1, justifyContent: 'flex-end' },
}));
