import { type RouteProp, useFocusEffect, useRoute } from '@react-navigation/native';
import { fetchDoctors, todayInVietnam } from '@smart-clinic/shared';
import { useCallback, useState } from 'react';
import { ActivityIndicator, AppState, StyleSheet, Text, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

import { supabase } from '../lib/supabase';
import { useLoad } from '../lib/useLoad';
import type { RootParams } from '../nav/Tabs';
import { useProfiles } from '../profiles/ProfilesProvider';
import { colors, fonts, radius } from '../theme';
import { BackButton, SecondaryButton } from '../ui/buttons';
import { Screen } from '../ui/Card';
import { EmptyState, LoadError } from '../ui/EmptyState';
import { StatusPill } from '../ui/StatusPill';
import { CancelSheet } from './CancelSheet';
import { isUpcoming } from './visits';
import { NO_DOCTOR, PersonRow, VisitWhen } from './VisitsScreen';

const POLL_MS = 5000;

const loadDoctors = () => fetchDoctors(supabase);

export function TicketScreen() {
  const { params } = useRoute<RouteProp<RootParams, 'Ticket'>>();
  const { profiles, visits, failed, reload } = useProfiles();
  const [cancelling, setCancelling] = useState(false);
  const { data: doctors } = useLoad(loadDoctors);

  const visit = visits?.find(({ id }) => id === params.appointmentId);
  const patient = profiles?.find(({ id }) => id === visit?.profileId);
  const today = todayInVietnam();
  const upcoming = !!visit && isUpcoming(visit, today);
  const live = upcoming && visit.appointmentDate === today;
  const room = upcoming ? doctors?.find(({ id }) => id === visit.doctorId)?.roomNumber : null;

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
          <BackButton />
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
            {room ? (
              <View accessible style={styles.room}>
                <Text style={styles.label}>Nơi khám</Text>
                <Text style={styles.roomNumber}>Phòng {room}</Text>
              </View>
            ) : null}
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
      {visit && cancelling ? <CancelSheet visit={visit} patient={patient?.fullName ?? ''} onClose={() => setCancelling(false)} onChanged={reload} /> : null}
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
  room: { minHeight: 56, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', alignContent: 'center', justifyContent: 'space-between', columnGap: 12, paddingHorizontal: 20, paddingVertical: 8, borderRadius: 32, backgroundColor: colors.page },
  roomNumber: { fontFamily: fonts.medium, fontSize: 20, lineHeight: 28, letterSpacing: -0.4, color: colors.ink },
  note: { paddingHorizontal: 12, paddingTop: 8 },
  text: { fontFamily: fonts.body, fontSize: 16, lineHeight: 24, color: colors.ink },
  cancel: { gap: 8, marginTop: 4 },
});
