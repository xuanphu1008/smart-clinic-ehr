"use client";

import {
  formatDecimal,
  isPrescriptionLookup,
  lookupPrescription,
  type PrescriptionLookup,
} from "@smart-clinic/shared";
import { useEffect, useRef } from "react";
import { Row } from "@/components/detail-row";
import { HashLookup } from "@/components/hash-lookup";
import { Panel } from "@/components/panel";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/format";

const STATUSES = {
  VALID: { label: "Còn hiệu lực", tone: "soft", note: "Đơn do phòng khám Smart Clinic phát hành và chưa bị hủy." },
  CANCELLED: { label: "Đã hủy", tone: "destructive", note: "Bác sĩ đã hủy đơn này. Không cấp thuốc theo đơn." },
  EXPIRED: { label: "Hết hạn", tone: "warning", note: "Đã qua ngày dùng thuốc cuối cùng ghi trong đơn." },
} as const;

const lookup = (hash: string) => {
  const [code = "", token = ""] = hash.split(".");
  return lookupPrescription({
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL!,
    publishableKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    code,
    token,
  });
};

export function PrescriptionLookupView() {
  return (
    <HashLookup
      isValid={isPrescriptionLookup}
      lookup={lookup}
      invalidMessage="Không tra cứu được đơn này. Hãy quét lại mã QR trên đơn, hoặc liên hệ phòng khám để hỏi."
      intro="Trang này cho biết đơn thuốc còn hiệu lực hay đã hủy, để đối chiếu với tờ đơn. Mỗi lần kiểm tra được ghi lại."
      buttonLabel="Kiểm tra đơn"
    >
      {({ prescription }) => <Result prescription={prescription} />}
    </HashLookup>
  );
}

function Result({ prescription }: { prescription: PrescriptionLookup }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  const { label, tone, note } = STATUSES[prescription.status];

  return (
    <>
      <Panel title="Tình trạng đơn">
        <h2 ref={heading} tabIndex={-1} className="flex flex-wrap items-center gap-2 text-xl font-semibold outline-none">
          Tình trạng: <Badge variant={tone}>{label}</Badge>
        </h2>
        <p>{note}</p>
        <dl className="flex flex-col divide-y *:py-2 *:first:pt-0 *:last:pb-0">
          <Row label="Ngày kê" value={formatDate(prescription.issued_on)} />
          <Row label="Bác sĩ" value={prescription.doctor_name} />
          <Row label="Người bệnh" value={`${prescription.patient_initials} · sinh năm ${prescription.birth_year}`} />
        </dl>
      </Panel>
      <Panel title="Thuốc trong đơn">
        <h2 className="text-xl font-semibold">Thuốc trong đơn</h2>
        <ul className="flex flex-col divide-y">
          {prescription.items.map((item, index) => (
            <li key={index} className="flex justify-between gap-4 py-3 first:pt-0 last:pb-0">
              <span className="min-w-0 [overflow-wrap:anywhere]">{item.drug_name}</span>
              <span className="shrink-0 font-semibold">
                {formatDecimal(item.total_quantity)} {item.unit}
              </span>
            </li>
          ))}
        </ul>
      </Panel>
    </>
  );
}
