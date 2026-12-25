import { type RouteProp, useRoute } from '@react-navigation/native';
import {
  doseInstruction,
  fetchVisitResult,
  formatDecimal,
  LAB_STATUS_LABELS,
  type LabOrder,
  metricReference,
  signLabFileUrl,
  type VisitResult,
  vitalSignRows,
} from '@smart-clinic/shared';
import { useCallback, useState } from 'react';
import { Linking, Text, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

import { formatDate } from '../lib/format';
import { supabase, webUrl } from '../lib/supabase';
import { useLoad } from '../lib/useLoad';
import type { RootParams } from '../nav/Tabs';
import { fonts, radius, space, text } from '../theme';
import { themed } from '../themed';
import { BackButton, SecondaryButton, WebLink } from '../ui/buttons';
import { Card, Screen, Section } from '../ui/Card';
import { EmptyState, LoadError } from '../ui/EmptyState';
import { List, ListRow, ValueRow } from '../ui/List';
import { SkeletonList } from '../ui/Skeleton';
import { Pill, type PillTone } from '../ui/StatusPill';

const LAB_TONES: Record<LabOrder['status'], PillTone> = { ORDERED: 'warn', COMPLETED: 'active', CANCELLED: 'plain' };

async function loadVisit(appointmentId: string) {
  return { visit: await fetchVisitResult(supabase, appointmentId) };
}

export function VisitResultScreen() {
  const { appointmentId } = useRoute<RouteProp<RootParams, 'VisitResult'>>().params;
  const { data, failed, reload } = useLoad(useCallback(() => loadVisit(appointmentId), [appointmentId]));

  return (
    <Screen top={<BackButton label="Kết quả khám" />}>
      {failed ? <LoadError message="Không tải được kết quả khám." onRetry={reload} /> : null}
      {!data && !failed ? <SkeletonList label="Đang tải kết quả khám" /> : null}
      {data && !data.visit ? (
        <EmptyState title="Chưa xem được kết quả" detail="Bác sĩ chưa ký bệnh án, hoặc hồ sơ này không còn được chia sẻ với bạn." />
      ) : null}
      {data?.visit ? <Result visit={data.visit} /> : null}
    </Screen>
  );
}

function Result({ visit }: { visit: VisitResult }) {
  const styles = useStyles();
  const { appointment, profile, doctor, record } = visit;
  const vitals = vitalSignRows(record.vital_signs);
  const code = (item: { code: string; name_vi: string }) => `${item.code} – ${item.name_vi}`;
  const notes = [
    ['Chẩn đoán', record.icd10_code ? code({ code: record.icd10_code, name_vi: record.icd10_name ?? '' }) : 'Không ghi'],
    ['Lời dặn', record.doctor_advice ?? 'Không ghi'],
    ['Ngày tái khám', record.re_exam_date ? formatDate(record.re_exam_date) : 'Không hẹn'],
    ['Bệnh kèm theo', record.secondary_icd10.map(code).join('; ')],
    ['Diễn giải của bác sĩ', record.diagnosis_text],
    ['Triệu chứng đã khai', record.subjective_symptoms],
    ['Bác sĩ khám thấy', record.objective_findings],
  ].filter(([, value]) => value);

  return (
    <>
      <View accessible style={styles.head}>
        <Text accessibilityRole="header" maxFontSizeMultiplier={1.3} style={styles.name}>
          {profile.full_name}
        </Text>
        <Text style={styles.caption}>
          Khám ngày {formatDate(appointment.appointment_date)} · {[doctor.degree, doctor.full_name].filter(Boolean).join(' ')} ({doctor.specialty_name})
        </Text>
      </View>
      <List>
        {notes.map(([label, value]) => (
          <View key={label} accessible style={styles.note}>
            <Text style={styles.caption}>{label}</Text>
            <Text style={styles.body}>{value}</Text>
          </View>
        ))}
      </List>
      <PrescriptionSection visit={visit} />
      <Section title="Xét nghiệm">
        {visit.lab_orders.length ? (
          visit.lab_orders.map((order) => <LabCard key={order.id} order={order} />)
        ) : (
          <List>
            <ListRow title="Không có xét nghiệm nào" />
          </List>
        )}
      </Section>
      {vitals.length ? (
        <Section title="Sinh hiệu">
          <List>
            {vitals.map(({ label, value }) => (
              <ValueRow key={label} label={label} value={value} />
            ))}
          </List>
        </Section>
      ) : null}
    </>
  );
}

function PrescriptionSection({ visit }: { visit: VisitResult }) {
  const styles = useStyles();
  const { prescription, cancelled_prescriptions: cancelled } = visit;

  return (
    <Section title="Đơn thuốc">
      {prescription ? (
        <>
          {prescription.start_date && prescription.end_date ? (
            <Text style={styles.body}>
              Đơn từ {formatDate(prescription.start_date)} đến {formatDate(prescription.end_date)}
            </Text>
          ) : null}
          <List>
            {prescription.items.map((item) => (
              <ListRow key={item.drug_id} title={item.drug_name}>
                <Text style={styles.body}>{doseInstruction(item)}</Text>
                <Text style={styles.caption}>
                  Tổng {formatDecimal(item.total_quantity)} {item.dose_unit}
                  {item.notes ? ` · ${item.notes}` : ''}
                </Text>
              </ListRow>
            ))}
          </List>
          <Card style={styles.pass}>
            <View accessible accessibilityRole="image" accessibilityLabel="Mã QR của đơn thuốc" style={styles.qr}>
              <QRCode
                value={`${webUrl}/verify#${prescription.prescription_code}.${prescription.verify_token}`}
                size={224}
                ecl="M"
                quietZone={16}
                color="#000000"
                backgroundColor="#FFFFFF"
              />
            </View>
            <Text style={styles.code}>{prescription.prescription_code}</Text>
            <Text style={styles.hint}>Đưa mã này cho nhà thuốc kiểm tra đơn. Ai quét mã đều thấy tên thuốc trong đơn.</Text>
          </Card>
          <WebLink label="Mở đơn PDF trên trang web" path={`/patient/prescriptions/${prescription.id}`} />
        </>
      ) : (
        <List>
          {cancelled.length ? (
            <ListRow title="Đơn đã bị hủy, chưa có đơn thay thế" detail="Hãy hỏi lại phòng khám trước khi dùng thuốc." />
          ) : (
            <ListRow title="Bác sĩ không kê đơn thuốc" />
          )}
        </List>
      )}
      {cancelled.length ? (
        <List>
          {cancelled.map((item) => (
            <ListRow
              key={item.id}
              title={item.items.map(({ drug_name }) => drug_name).join(', ')}
              detail={`Lý do hủy: ${item.cancelled_reason}`}
            >
              <Pill label="Đã hủy, không dùng nữa" tone="warn" />
            </ListRow>
          ))}
        </List>
      ) : null}
    </Section>
  );
}

function LabCard({ order }: { order: LabOrder }) {
  const styles = useStyles();
  const [opening, setOpening] = useState(false);
  const [failed, setFailed] = useState(false);

  async function open(path: string) {
    setOpening(true);
    setFailed(false);
    try {
      const url = await signLabFileUrl(supabase, path);
      if (!url) throw new Error('LAB_FILE_UNAVAILABLE');
      await Linking.openURL(url);
    } catch (error) {
      console.warn(error);
      setFailed(true);
    } finally {
      setOpening(false);
    }
  }

  return (
    <Card>
      <View accessible style={styles.labHead}>
        <Text style={styles.labName}>{order.test_name}</Text>
        <Pill label={LAB_STATUS_LABELS[order.status]} tone={LAB_TONES[order.status]} />
      </View>
      {order.cancelled_reason ? <Text style={styles.caption}>Lý do hủy: {order.cancelled_reason}</Text> : null}
      {order.metrics.map((metric) => {
        const reference = metricReference(metric);
        return (
          <View key={metric.code} accessible style={styles.metric}>
            <Text style={styles.body}>
              {metric.name}:{' '}
              <Text style={styles.strong}>
                {typeof metric.value === 'number' ? formatDecimal(metric.value) : metric.value} {metric.unit}
              </Text>
            </Text>
            {metric.flag === 'LOW' || metric.flag === 'HIGH' ? <Pill label={metric.flag === 'LOW' ? 'Thấp' : 'Cao'} tone="warn" /> : null}
            {reference ? <Text style={styles.caption}>{reference}</Text> : null}
          </View>
        );
      })}
      {order.attachment_path ? (
        <SecondaryButton
          compact
          icon="open"
          label={opening ? 'Đang mở' : 'Mở tệp kết quả'}
          accessibilityLabel={`Mở tệp kết quả ${order.test_name}`}
          disabled={opening}
          onPress={() => open(order.attachment_path!)}
        />
      ) : null}
      {failed ? (
        <Text accessibilityLiveRegion="polite" style={styles.error}>
          Chưa mở được tệp. Kiểm tra mạng rồi thử lại.
        </Text>
      ) : null}
    </Card>
  );
}

const useStyles = themed((colors) => ({
  head: { gap: space.xs, marginBottom: space.sm },
  name: { ...text.title, color: colors.ink },
  caption: { ...text.caption, color: colors.muted },
  body: { ...text.body, color: colors.ink },
  strong: { fontFamily: fonts.bold },
  note: { gap: space.xs, paddingHorizontal: space.lg, paddingVertical: space.md },
  pass: { alignItems: 'center' },
  qr: { borderRadius: radius.field, overflow: 'hidden' },
  code: { ...text.body, fontFamily: fonts.bold, color: colors.ink },
  hint: { ...text.caption, color: colors.muted, textAlign: 'center' },
  labHead: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  labName: { ...text.body, flexShrink: 1, fontFamily: fonts.bold, color: colors.ink },
  metric: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: space.sm, rowGap: space.xs },
  error: { ...text.body, fontFamily: fonts.medium, color: colors.danger },
}));
