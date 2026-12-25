import { type Encounter, vitalSignRows } from "@smart-clinic/shared";
import { Row } from "@/components/detail-row";

export function VitalSigns({ vitals }: { vitals: Encounter["record"]["vital_signs"] }) {
  const rows = vitalSignRows(vitals);
  if (rows.length === 0) return <p>Không ghi.</p>;

  return (
    <dl className="flex flex-col divide-y *:py-2 *:first:pt-0 *:last:pb-0">
      {rows.map(({ label, value }) => (
        <Row key={label} label={label} value={value} />
      ))}
    </dl>
  );
}
