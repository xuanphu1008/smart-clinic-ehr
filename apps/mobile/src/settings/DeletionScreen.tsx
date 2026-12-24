import { cancelAccountDeletion, errorMessage, fetchMyDeletionRequest, formatVietnamTime, requestAccountDeletion } from '@smart-clinic/shared';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, AppState, type ScrollViewInstance, Text, View } from 'react-native';

import { supabase } from '../lib/supabase';
import { useLoad } from '../lib/useLoad';
import { useProfiles } from '../profiles/ProfilesProvider';
import { space, text } from '../theme';
import { themed, useColors } from '../themed';
import { BackButton, DangerButton, SecondaryButton } from '../ui/buttons';
import { Card, Screen, Section } from '../ui/Card';
import { CheckRow } from '../ui/CheckRow';
import { LoadError } from '../ui/EmptyState';
import { useFieldStyles } from '../ui/Field';
import { Icon, type IconName } from '../ui/Icon';
import { insetAfter, List, ListRow } from '../ui/List';
import { Notice } from '../ui/Notice';
import { SkeletonList } from '../ui/Skeleton';

const UNCONFIRMED = 'Vui lòng tích vào ô xác nhận trước khi gửi.';

export function DeletionScreen() {
  const colors = useColors();
  const styles = useStyles();
  const fieldStyles = useFieldStyles();
  const { user } = useProfiles();
  const { data, failed, reload } = useLoad(
    useCallback(async () => ({ request: await fetchMyDeletionRequest(supabase, user.id) }), [user.id]),
  );
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ text: string; danger?: boolean } | null>(null);
  const running = useRef(false);
  const page = useRef<ScrollViewInstance>(null);

  useEffect(() => {
    const foreground = AppState.addEventListener('change', (state) => {
      if (state === 'active') void reload();
    });
    return () => foreground.remove();
  }, [reload]);

  async function run(action: () => Promise<void>, success: string) {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setNotice(null);
    try {
      await action();
      await reload();
      setNotice({ text: success });
    } catch (failure) {
      console.warn(failure);
      await reload();
      const message = errorMessage(failure);
      setNotice({ text: message, danger: true });
      AccessibilityInfo.announceForAccessibility(message);
    }
    page.current?.scrollTo({ y: 0 });
    setAgreed(false);
    setBusy(false);
    running.current = false;
  }

  function send() {
    if (!agreed) {
      setError(UNCONFIRMED);
      AccessibilityInfo.announceForAccessibility(UNCONFIRMED);
      return;
    }
    void run(() => requestAccountDeletion(supabase), 'Đã gửi yêu cầu xóa tài khoản.');
  }

  function agree(checked: boolean) {
    setAgreed(checked);
    setError('');
  }

  const icon = (name: IconName) => <Icon name={name} color={colors.ink} size={22} />;

  function content() {
    if (failed) return <LoadError message="Không tải được yêu cầu xóa tài khoản." onRetry={reload} />;
    if (!data) return <SkeletonList label="Đang tải yêu cầu xóa tài khoản" />;
    const { request } = data;
    return (
      <>
        {request ? (
          <Card>
            <Text accessibilityRole="header" maxFontSizeMultiplier={1.4} style={styles.heading}>
              Yêu cầu đang chờ xử lý
            </Text>
            <Text style={styles.detail}>{`Gửi lúc ${formatVietnamTime(request.requestedAt)}. Trong lúc chờ, bạn vẫn dùng tài khoản bình thường.`}</Text>
            <SecondaryButton
              label={busy ? 'Đang rút lại…' : 'Rút lại yêu cầu'}
              disabled={busy}
              onPress={() => run(() => cancelAccountDeletion(supabase), 'Đã rút lại yêu cầu. Tài khoản giữ nguyên.')}
            />
          </Card>
        ) : null}
        <Section title="Khi phòng khám xử lý yêu cầu">
          <List inset={insetAfter(22)}>
            <ListRow title="Tài khoản bị khóa" detail="Bạn không đăng nhập được nữa, trên mọi thiết bị" leading={icon('lock')} />
            <ListRow
              title="Quyền xem bị thu hồi"
              detail="Người thân và liên kết chia sẻ không xem được hồ sơ của bạn. Bạn cũng không xem được hồ sơ người khác chia sẻ"
              leading={icon('family')}
            />
            <ListRow title="Lịch khám sắp tới bị hủy" detail="Của mọi hồ sơ bạn quản lý" leading={icon('calendar')} />
          </List>
        </Section>
        <Section title="Dữ liệu còn được giữ">
          <List>
            <ListRow title="Chưa bị xóa khỏi hệ thống" detail="Hồ sơ, dữ liệu sức khỏe và lịch sử khám" leading={icon('note')} />
          </List>
        </Section>
        {request ? null : (
          <View style={styles.confirm}>
            <View>
              <CheckRow label="Tôi hiểu tài khoản sẽ bị khóa và dữ liệu vẫn được giữ." checked={agreed} onChange={agree} disabled={busy} />
              {error ? <Text style={fieldStyles.error}>{error}</Text> : null}
            </View>
            <DangerButton label={busy ? 'Đang gửi…' : 'Gửi yêu cầu xóa'} disabled={busy} onPress={send} />
          </View>
        )}
      </>
    );
  }

  return (
    <Screen top={<BackButton label="Cài đặt" />} title="Xóa tài khoản" scroll={{ ref: page }}>
      {notice ? <Notice key={notice.text} text={notice.text} danger={notice.danger} /> : null}
      {content()}
    </Screen>
  );
}

const useStyles = themed((colors) => ({
  heading: { ...text.heading, color: colors.ink },
  detail: { ...text.body, color: colors.muted },
  confirm: { gap: space.md, marginTop: space.edge },
}));
