import { APPOINTMENT_STATUS_LABELS, fetchDoctorQueue, fetchMyDoctor, todayInVietnam, type DoctorQueueEntry } from "@smart-clinic/shared";
import type { Metadata } from "next";
import { Suspense } from "react";
import { RefreshEvery } from "@/components/refresh-every";
import { Badge } from "@/components/ui/badge";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { CallBackButton, CallPatientButton, CompleteAppointmentButton, SendToTestingButton } from "./queue-actions";

export const metadata: Metadata = {
  title: "Cổng bác sĩ – Smart Clinic",
};

export default function Page() {
  return (
    <Suspense fallback={<p>Đang tải…</p>}>
      <DoctorPage />
    </Suspense>
  );
}

function QueueRow({ entry }: { entry: DoctorQueueEntry }) {
  return (
    <li className="flex flex-col gap-2 rounded-lg border bg-card p-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="min-w-0 [overflow-wrap:anywhere]">
          <span className="font-medium">
            {entry.queueNumber !== null ? `Số ${entry.queueNumber} — ` : ""}
            {entry.profileFullName ?? "Bệnh nhân"}
          </span>
          <br />
          <span className="text-sm text-muted-foreground">
            {entry.slotStartTime.slice(0, 5)} · {entry.bookingCode}
          </span>
        </span>
        <Badge variant={entry.status === "CANCELLED" || entry.status === "NO_SHOW" ? "secondary" : "default"}>
          {APPOINTMENT_STATUS_LABELS[entry.status]}
        </Badge>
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
    </li>
  );
}

async function DoctorPage() {
  const user = await requireRole("doctor");
  const supabase = await createClient();
  const doctor = await fetchMyDoctor(supabase, user.id);

  if (!doctor) {
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
        <h1 className="text-2xl font-semibold">Cổng bác sĩ</h1>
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
      <h1 className="text-2xl font-semibold">Hàng đợi hôm nay — {doctor.fullName}</h1>
      {queue.length === 0 ? (
        <p className="text-sm text-muted-foreground">Hôm nay chưa có lịch hẹn nào.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {queue.map((entry) => (
            <QueueRow key={entry.id} entry={entry} />
          ))}
        </ul>
      )}
    </div>
  );
}
