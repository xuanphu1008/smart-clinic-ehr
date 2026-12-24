import { fetchDoctorQueue, fetchMyDoctor, todayInVietnam, type DoctorQueueEntry } from "@smart-clinic/shared";
import type { Metadata } from "next";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/page-skeleton";
import { RefreshEvery } from "@/components/refresh-every";
import { RowItem, RowList } from "@/components/row-list";
import { StatusBadge } from "@/components/status-badge";
import { requireRole } from "@/lib/auth";
import { formatTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { CallBackButton, CallPatientButton, CompleteAppointmentButton, SendToTestingButton } from "./queue-actions";

export const metadata: Metadata = {
  title: "Cổng bác sĩ – Smart Clinic",
};

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <DoctorPage />
    </Suspense>
  );
}

function QueueRow({ entry }: { entry: DoctorQueueEntry }) {
  return (
    <RowItem className="flex-col items-stretch gap-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="min-w-0 [overflow-wrap:anywhere]">
          <span className="font-medium">
            {entry.queueNumber !== null ? `Số ${entry.queueNumber} — ` : ""}
            {entry.profileFullName ?? "Bệnh nhân"}
          </span>
          <br />
          <span className="text-sm text-muted-foreground">
            {formatTime(entry.slotStartTime)} · {entry.bookingCode}
          </span>
        </span>
        <StatusBadge status={entry.status} />
      </div>
      {entry.symptomsNote && <p className="text-sm text-muted-foreground">{entry.symptomsNote}</p>}
      <div className="flex flex-wrap gap-2">
        {entry.status === "CHECKED_IN" && <CallPatientButton appointmentId={entry.id} />}
        {entry.status === "TESTING" && <CallBackButton appointmentId={entry.id} />}
        {entry.status === "IN_CONSULTATION" && (
          <>
            <SendToTestingButton appointmentId={entry.id} />
            <CompleteAppointmentButton appointmentId={entry.id} />
          </>
        )}
      </div>
    </RowItem>
  );
}

async function DoctorPage() {
  const user = await requireRole("doctor");
  const supabase = await createClient();
  const doctor = await fetchMyDoctor(supabase, user.id);

  if (!doctor) {
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
        <h1 className="text-title">Cổng bác sĩ</h1>
        <p className="text-sm text-muted-foreground">
          Tài khoản này chưa có hồ sơ bác sĩ. Vui lòng liên hệ quản trị viên để được lập hồ sơ và ca làm việc.
        </p>
      </div>
    );
  }

  const queue = await fetchDoctorQueue(supabase, doctor.id, todayInVietnam());

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <RefreshEvery seconds={5} />
      <h1 className="text-title">Hàng đợi hôm nay — {doctor.fullName}</h1>
      {queue.length === 0 ? (
        <p className="text-sm text-muted-foreground">Hôm nay chưa có lịch hẹn nào.</p>
      ) : (
        <RowList>
          {queue.map((entry) => (
            <QueueRow key={entry.id} entry={entry} />
          ))}
        </RowList>
      )}
    </div>
  );
}
