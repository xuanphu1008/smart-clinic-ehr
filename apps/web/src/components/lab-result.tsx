import { formatDecimal, formatVietnamTime, LAB_STATUS_LABELS, type LabOrder, metricReference } from "@smart-clinic/shared";
import { Badge } from "@/components/ui/badge";

const STATUS_TONES = { ORDERED: "warning", COMPLETED: "soft", CANCELLED: "neutral" } as const;

function Metric({ metric }: { metric: LabOrder["metrics"][number] }) {
  const { name, value, unit, flag } = metric;
  const reference = metricReference(metric);

  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
      <span className="min-w-0 [overflow-wrap:anywhere]">
        {name}:{" "}
        <span className="font-semibold">
          {typeof value === "number" ? formatDecimal(value) : value} {unit}
        </span>
      </span>
      {(flag === "LOW" || flag === "HIGH") && <Badge variant="warning">{flag === "LOW" ? "Thấp" : "Cao"}</Badge>}
      {reference && <span className="text-sm text-muted-foreground">{reference}</span>}
    </li>
  );
}

export function LabResult({
  order,
  fileHref,
  action,
  children,
}: {
  order: LabOrder;
  fileHref: string;
  action?: React.ReactNode;
  children?: React.ReactNode;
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
        {action}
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
          href={fileHref}
          target="_blank"
          rel="noreferrer"
          aria-label={`Mở tệp kết quả ${order.test_name} (tab mới)`}
          className="w-fit underline"
        >
          Mở tệp kết quả
        </a>
      )}
      {children}
    </li>
  );
}
