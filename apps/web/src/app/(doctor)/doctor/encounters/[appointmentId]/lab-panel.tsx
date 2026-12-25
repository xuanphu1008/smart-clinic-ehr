import {
  type Encounter,
  formatDecimal,
  formatVietnamTime,
  LAB_STATUS_LABELS,
  type LabOrder,
  type LabTest,
} from "@smart-clinic/shared";
import { RemovalHeading } from "@/components/focus-on-removal";
import { Badge } from "@/components/ui/badge";
import { CancelLabOrder, OrderLabTests, RecordLabResult } from "./lab-forms";
import { Panel } from "./summary";

const STATUS_TONES = { ORDERED: "warning", COMPLETED: "soft", CANCELLED: "neutral" } as const;

function referenceRange(low: number | null, high: number | null) {
  if (low !== null && high !== null) return `${formatDecimal(low)}–${formatDecimal(high)}`;
  if (high !== null) return `≤ ${formatDecimal(high)}`;
  return low === null ? null : `≥ ${formatDecimal(low)}`;
}

function Metric({ metric }: { metric: LabOrder["metrics"][number] }) {
  const { name, value, unit, flag } = metric;
  const range = referenceRange(metric.ref_low, metric.ref_high);

  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
      <span className="min-w-0 [overflow-wrap:anywhere]">
        {name}:{" "}
        <span className="font-semibold">
          {typeof value === "number" ? formatDecimal(value) : value} {unit}
        </span>
      </span>
      {(flag === "LOW" || flag === "HIGH") && <Badge variant="warning">{flag === "LOW" ? "Thấp" : "Cao"}</Badge>}
      {range && (
        <span className="text-sm text-muted-foreground">
          Tham chiếu {range}
          {flag === null && " · Không phải số nên chưa so được"}
        </span>
      )}
    </li>
  );
}

function OrderItem({
  order,
  appointmentId,
  profileId,
  editable,
}: {
  order: LabOrder;
  appointmentId: string;
  profileId: string;
  editable: boolean;
}) {
  return (
    <li className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-semibold [overflow-wrap:anywhere]">{order.test_name}</span>
            <Badge variant={STATUS_TONES[order.status]}>{LAB_STATUS_LABELS[order.status]}</Badge>
          </div>
          <span className="text-sm text-muted-foreground [overflow-wrap:anywhere]">
            {order.status === "CANCELLED"
              ? `Lý do hủy: ${order.cancelled_reason}`
              : order.performed_at
                ? `Có kết quả lúc ${formatVietnamTime(order.performed_at)}`
                : order.specimen}
          </span>
        </div>
        {editable && order.status === "ORDERED" && <CancelLabOrder appointmentId={appointmentId} order={order} />}
      </div>
      {order.metrics.length > 0 && (
        <ul className="flex flex-col divide-y">
          {order.metrics.map((metric) => (
            <Metric key={metric.code} metric={metric} />
          ))}
        </ul>
      )}
      {order.attachment_path && (
        <a
          href={`/doctor/encounters/${appointmentId}/labs/${order.id}`}
          target="_blank"
          rel="noreferrer"
          aria-label={`Mở tệp kết quả ${order.test_name} (tab mới)`}
          className="w-fit underline"
        >
          Mở tệp kết quả
        </a>
      )}
      {editable && order.status !== "CANCELLED" && (
        <RecordLabResult appointmentId={appointmentId} profileId={profileId} order={order} />
      )}
    </li>
  );
}

export function LabPanel({
  orders,
  tests,
  appointmentId,
  profileId,
}: {
  orders: Encounter["lab_orders"];
  tests?: LabTest[];
  appointmentId: string;
  profileId: string;
}) {
  const active = orders.filter(({ status }) => status !== "CANCELLED");

  return (
    <Panel title="Xét nghiệm">
      <RemovalHeading ids={active.map(({ id }) => id)} className="text-xl font-semibold">
        Xét nghiệm
      </RemovalHeading>
      {orders.length === 0 ? (
        <p>Chưa có chỉ định nào.</p>
      ) : (
        <ul className="flex flex-col divide-y">
          {orders.map((order) => (
            <OrderItem
              key={order.id}
              order={order}
              appointmentId={appointmentId}
              profileId={profileId}
              editable={tests !== undefined}
            />
          ))}
        </ul>
      )}
      {tests && (
        <OrderLabTests
          appointmentId={appointmentId}
          tests={tests}
          pendingIds={orders.filter(({ status }) => status === "ORDERED").map(({ lab_test_id }) => lab_test_id)}
        />
      )}
    </Panel>
  );
}
