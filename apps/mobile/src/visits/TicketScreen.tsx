import { type RouteProp, useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { todayInVietnam } from '@smart-clinic/shared';
import { useCallback, useState } from 'react';
import { ActivityIndicator, AppState, StyleSheet, Text, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

import type { AppNavigation, RootParams } from '../nav/Tabs';
import { useProfiles } from '../profiles/ProfilesProvider';
import { colors, fonts, radius } from '../theme';
import { SecondaryButton } from '../ui/buttons';
import { Screen } from '../ui/Card';
import { EmptyState, LoadError } from '../ui/EmptyState';
import { Icon } from '../ui/Icon';
import { PressScale } from '../ui/PressScale';
import { StatusPill } from '../ui/StatusPill';
import { CancelSheet } from './CancelSheet';
import { isUpcoming } from './visits';
import { NO_DOCTOR, PersonRow, VisitWhen } from './VisitsScreen';

const POLL_MS = 5000;

export function TicketScreen() {
  const { params } = useRoute<RouteProp<RootParams, 'Ticket'>>();
  const { goBack } = useNavigation<AppNavigation>();
  const { profiles, visits, failed, reload } = useProfiles();
  const [cancelling, setCancelling] = useState(false);

  const visit = visits?.find(({ id }) => id === params.appointmentId);
  const patient = profiles?.find(({ id }) => id === visit?.profileId);
  const today = todayInVietnam();
  const live = !!visit && visit.appointmentDate === today && isUpcoming(visit, today);

  useFocusEffect(
    useCallback(() => {
      let timer: ReturnType<typeof setTimeout>;
      let focused = true;
      async function refresh() {
        if (AppState.currentState === 'active') await reload();
        if (focused && live) timer = setTimeout(refresh, POLL_MS);
      }
      void refresh();
      return () => {
        focused = false;
        clearTimeout(timer);
      };
    }, [reload, live]),
  );

  return (
    <Screen
      title="Phiếu khám"
      top={
        <View style={styles.top}>
          <PressScale accessibilityLabel="Quay lại" onPress={goBack} style={styles.back}>
            <Icon name="back" color={colors.ink} size={24} />
          </PressScale>
          <View>{visit ? <StatusPill status={visit.status} /> : null}</View>
        </View>
      }
    >
      {failed ? <LoadError message="Không cập nhật được phiếu khám." onRetry={reload} /> : null}
      {!visits && !failed ? <ActivityIndicator accessibilityLabel="Đang tải phiếu khám" color={colors.ink} style={styles.loading} /> : null}
      {visits && !visit ? <EmptyState title="Không tìm thấy phiếu khám" detail="Phiếu không còn, hoặc hồ sơ này không còn được chia sẻ với bạn." /> : null}
      {visit ? (
        <View style={styles.ticket}>
          <View style={styles.stub}>
            {visit.queueNumber !== null ? (
              <View accessible accessibilityLiveRegion="polite" style={styles.queue}>
                <Text style={styles.label}>Số thứ tự</Text>
                <Text maxFontSizeMultiplier={1.1} style={styles.number}>
                  {visit.queueNumber}
                </Text>
              </View>
            ) : visit.status === 'CONFIRMED' ? (
              <View accessible accessibilityRole="image" accessibilityLabel="Mã QR của phiếu khám">
                <QRCode value={visit.bookingCode} size={208} ecl="M" quietZone={16} color="#000000" backgroundColor={colors.card} />
              </View>
            ) : null}
            <View accessible accessibilityLabel={`Mã phiếu ${visit.bookingCode.split('').join(' ')}`} style={styles.codeBox}>
              <Text style={styles.label}>Mã phiếu</Text>
              <Text maxFontSizeMultiplier={1.2} style={styles.code}>
                {visit.bookingCode}
              </Text>
            </View>
            {visit.status === 'CONFIRMED' ? <Text style={styles.hint}>Đưa mã này cho lễ tân khi đến khám.</Text> : null}
          </View>
          <View style={styles.tear}>
            <View style={[styles.hole, styles.left]} />
            <View style={styles.dash} />
            <View style={[styles.hole, styles.right]} />
          </View>
          <View style={styles.body}>
            <VisitWhen visit={visit} range />
            <PersonRow name={patient?.fullName ?? ''} detail="Người khám" patient />
            <PersonRow name={visit.doctorFullName ?? NO_DOCTOR} detail={visit.specialtyName ?? 'Bác sĩ'} />
            <Note label="Ghi chú triệu chứng" text={visit.symptomsNote || 'Không có'} />
            {visit.cancelReason ? <Note label="Lý do hủy" text={visit.cancelReason} /> : null}
          </View>
        </View>
      ) : null}
      {visit?.status === 'CONFIRMED' && patient?.isOwner ? (
        <View style={styles.cancel}>
          <SecondaryButton label="Hủy lịch khám" onPress={() => setCancelling(true)} />
          <Text style={styles.hint}>Hủy được khi còn hơn 2 giờ tới giờ hẹn.</Text>
        </View>
      ) : null}
      {visit && cancelling ? <CancelSheet visit={visit} onClose={() => setCancelling(false)} onChanged={reload} /> : null}
    </Screen>
  );
}

function Note({ label, text }: { label: string; text: string }) {
  return (
    <View accessible style={styles.note}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.text}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  back: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.card },
  loading: { height: 240 },
  ticket: { overflow: 'hidden', borderRadius: 36, backgroundColor: colors.card },
  stub: { alignItems: 'center', gap: 8, paddingHorizontal: 20, paddingTop: 20, paddingBottom: 12 },
  queue: { alignItems: 'center', paddingTop: 8 },
  number: { fontFamily: fonts.light, fontSize: 132, lineHeight: 146, letterSpacing: -6, color: colors.ink },
  codeBox: { alignItems: 'center' },
  code: { fontFamily: fonts.medium, fontSize: 32, lineHeight: 42, letterSpacing: 4, color: colors.ink },
  label: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.muted },
  hint: { fontFamily: fonts.body, fontSize: 16, lineHeight: 24, color: colors.muted, textAlign: 'center' },
  tear: { height: 32, justifyContent: 'center' },
  hole: { position: 'absolute', width: 32, height: 32, borderRadius: radius.pill, backgroundColor: colors.page },
  left: { left: -16 },
  right: { right: -16 },
  dash: { marginHorizontal: 28, borderTopWidth: 2, borderStyle: 'dashed', borderColor: colors.muted },
  body: { gap: 8, padding: 12, paddingTop: 4, paddingBottom: 20 },
  note: { paddingHorizontal: 12, paddingTop: 8 },
  text: { fontFamily: fonts.body, fontSize: 16, lineHeight: 24, color: colors.ink },
  cancel: { gap: 8, marginTop: 4 },
});
