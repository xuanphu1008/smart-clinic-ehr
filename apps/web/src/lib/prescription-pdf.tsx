import path from "node:path";
import {
  doseInstruction,
  formatDecimal,
  formatVietnamTime,
  GENDER_LABELS,
  type PrescriptionDocument,
} from "@smart-clinic/shared";
import { Document, Font, Image as Picture, Page, renderToBuffer, StyleSheet, Text, View } from "@react-pdf/renderer";
import QRCode from "qrcode";
import { formatDate } from "@/lib/format";

const CLINIC = {
  name: "Phòng khám Smart Clinic",
  address: "Địa chỉ giả lập: 1 Đường Thử Nghiệm, Hà Nội",
  phone: "Điện thoại giả lập: 024 0000 0000",
};

const FONT_DIR = path.join(process.cwd(), "src/assets/fonts");

Font.register({
  family: "Be Vietnam Pro",
  fonts: [
    { src: path.join(FONT_DIR, "BeVietnamPro_400Regular.ttf") },
    { src: path.join(FONT_DIR, "BeVietnamPro_700Bold.ttf"), fontWeight: 700 },
  ],
});
Font.registerHyphenationCallback((word) => (word.length > 40 ? (word.match(/.{1,20}/gu) ?? [word]) : [word]));

const styles = StyleSheet.create({
  page: { fontFamily: "Be Vietnam Pro", fontSize: 10.5, lineHeight: 1.45, color: "#0f2f2e", padding: 40, paddingBottom: 56 },
  bold: { fontWeight: 700 },
  muted: { fontSize: 9, color: "#4a6664" },
  header: { flexDirection: "row", justifyContent: "space-between", gap: 24, paddingBottom: 12, borderBottom: "1pt solid #0f766e" },
  title: { fontSize: 18, lineHeight: 1.3, fontWeight: 700, textAlign: "center", marginTop: 16, marginBottom: 12 },
  field: { flexDirection: "row", marginBottom: 3 },
  label: { width: 96, color: "#4a6664" },
  value: { flex: 1 },
  section: { fontSize: 12, fontWeight: 700, marginTop: 12, marginBottom: 4 },
  drug: { flexDirection: "row", gap: 12, paddingVertical: 7, borderTop: "0.5pt solid #c4d6d4" },
  number: { width: 16 },
  quantity: { width: 84, textAlign: "right", fontWeight: 700 },
  closing: { flexDirection: "row", justifyContent: "space-between", gap: 24, marginTop: 20 },
  qr: { width: 112, height: 112, marginLeft: -8 },
  signature: { flex: 1, textAlign: "center" },
  footer: { position: "absolute", top: 796, left: 40, fontSize: 9, color: "#4a6664" },
  pageNumber: { position: "absolute", top: 796, right: 40, fontSize: 9, color: "#4a6664" },
});

function Field({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value}</Text>
    </View>
  );
}

export async function renderPrescriptionPdf(data: PrescriptionDocument, lookupUrl: string): Promise<Buffer> {
  const { profile, doctor, record, prescription } = data;
  const diagnosis = [
    record.icd10_code && `${record.icd10_code} – ${record.icd10_name ?? ""}`,
    ...record.secondary_icd10.map(({ code, name_vi }) => `${code} – ${name_vi}`),
    record.diagnosis_text,
  ].filter(Boolean);
  const qr = await QRCode.toDataURL(lookupUrl, { errorCorrectionLevel: "M", margin: 4, width: 448 });

  return renderToBuffer(
    <Document title={`Đơn thuốc ${prescription.prescription_code}`} author={CLINIC.name} language="vi">
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View style={styles.value}>
            <Text style={styles.bold}>{CLINIC.name}</Text>
            <Text style={styles.muted}>{CLINIC.address}</Text>
            <Text style={styles.muted}>{CLINIC.phone}</Text>
          </View>
          <View>
            <Text>Mã đơn: {prescription.prescription_code}</Text>
          </View>
        </View>
        <Text style={styles.title}>ĐƠN THUỐC</Text>
        <Field label="Họ tên" value={profile.full_name} />
        <Field label="Năm sinh" value={`${profile.birth_year} · ${GENDER_LABELS[profile.gender]}`} />
        <Field label="Chẩn đoán" value={diagnosis.join("; ")} />
        <Text style={styles.section}>Thuốc ({prescription.items.length})</Text>
        {prescription.items.map((item, index) => (
          <View key={item.drug_id} style={styles.drug} wrap={false}>
            <Text style={styles.number}>{index + 1}.</Text>
            <View style={styles.value}>
              <Text style={styles.bold}>{item.drug_name}</Text>
              <Text>{doseInstruction(item)}</Text>
              {item.notes && <Text style={styles.muted}>{item.notes}</Text>}
            </View>
            <Text style={styles.quantity}>
              {formatDecimal(item.total_quantity)} {item.dose_unit}
            </Text>
          </View>
        ))}
        {record.doctor_advice && (
          <View>
            <Text style={styles.section}>Lời dặn</Text>
            <Text>{record.doctor_advice}</Text>
          </View>
        )}
        {record.re_exam_date && (
          <View style={{ marginTop: 8 }}>
            <Field label="Ngày tái khám" value={formatDate(record.re_exam_date)} />
          </View>
        )}
        <View style={styles.closing} wrap={false}>
          <View style={{ width: 200 }}>
            <Picture src={qr} style={styles.qr} />
            <Text style={styles.muted}>Quét mã để kiểm tra tình trạng đơn</Text>
          </View>
          <View style={styles.signature}>
            <Text style={styles.muted}>Ký lúc {formatVietnamTime(prescription.signed_at)}</Text>
            <Text style={styles.bold}>Bác sĩ kê đơn</Text>
            <Text style={[styles.bold, { marginTop: 40 }]}>
              {[doctor.degree, doctor.full_name].filter(Boolean).join(" ")}
            </Text>
            <Text style={styles.muted}>{doctor.specialty_name}</Text>
          </View>
        </View>
        <Text style={styles.footer} fixed>
          Đơn chưa có chữ ký số CA. Dữ liệu giả lập, không dùng để mua thuốc.
        </Text>
        <Text style={styles.pageNumber} fixed render={({ pageNumber, totalPages }) => `Trang ${pageNumber}/${totalPages}`} />
      </Page>
    </Document>,
  );
}
