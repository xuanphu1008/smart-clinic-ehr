import type { Encounter, LabOrder, LabTest } from "@smart-clinic/shared";
import { RemovalHeading } from "@/components/focus-on-removal";
import { LabResult } from "@/components/lab-result";
import { Panel } from "@/components/panel";
import { CancelLabOrder, OrderLabTests, RecordLabResult } from "./lab-forms";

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
    <LabResult
      order={order}
      fileHref={`/doctor/encounters/${appointmentId}/labs/${order.id}`}
      action={
        editable && order.status === "ORDERED" && <CancelLabOrder appointmentId={appointmentId} order={order} />
      }
    >
      {editable && order.status !== "CANCELLED" && (
        <RecordLabResult appointmentId={appointmentId} profileId={profileId} order={order} />
      )}
    </LabResult>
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
