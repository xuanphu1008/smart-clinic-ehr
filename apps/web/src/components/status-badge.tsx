import { APPOINTMENT_STATUS_LABELS, type Appointment } from "@smart-clinic/shared";
import { Badge } from "@/components/ui/badge";

const VARIANTS: Record<Appointment["status"], React.ComponentProps<typeof Badge>["variant"]> = {
  PENDING: "warning",
  CONFIRMED: "soft",
  CHECKED_IN: "soft",
  IN_CONSULTATION: "now",
  TESTING: "warning",
  COMPLETED: "neutral",
  CANCELLED: "neutral",
  NO_SHOW: "warning",
};

export function StatusBadge({ status }: { status: Appointment["status"] }) {
  return <Badge variant={VARIANTS[status]}>{APPOINTMENT_STATUS_LABELS[status]}</Badge>;
}
