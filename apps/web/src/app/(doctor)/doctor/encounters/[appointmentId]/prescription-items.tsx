import { formatDecimal, MEAL_RELATION_LABELS, type Prescription } from "@smart-clinic/shared";

export function PrescriptionItems({ items }: { items: Prescription["items"] }) {
  return (
    <ul className="flex flex-col divide-y">
      {items.map((item) => (
        <li key={item.drug_id} className="flex flex-col gap-1 py-3 [overflow-wrap:anywhere] first:pt-0 last:pb-0">
          <span className="font-medium">{item.drug_name}</span>
          <span>
            Mỗi lần {formatDecimal(item.dose_quantity)} {item.dose_unit}, lúc {item.time_slots.join(", ")} ·{" "}
            {MEAL_RELATION_LABELS[item.meal_relation]} · {item.duration_days} ngày
          </span>
          <span className="text-sm text-muted-foreground">
            Tổng {formatDecimal(item.total_quantity)} {item.dose_unit}
            {item.notes && ` · ${item.notes}`}
          </span>
        </li>
      ))}
    </ul>
  );
}
