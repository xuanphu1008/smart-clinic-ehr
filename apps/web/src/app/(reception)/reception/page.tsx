import { fetchReceptionAppointments, todayInVietnam, type ReceptionAppointment } from "@smart-clinic/shared";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/page-skeleton";
import { RefreshEvery } from "@/components/refresh-every";
import { RowItem, RowList } from "@/components/row-list";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/lib/auth";
import { formatTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { CallPatientButton, CancelAtDeskButton } from "./appointment-actions";
import { CheckInForm } from "./check-in-form";

export const metadata: Metadata = {
  title: "Cổng lễ tân – Smart Clinic",
};

export default function Page({ searchParams }: PageProps<"/reception">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ReceptionPage searchParams={searchParams} />
    </Suspense>
  );
}

function AppointmentRow({ appointment }: { appointment: ReceptionAppointment }) {
  return (
    <RowItem>
      <span className="min-w-0 [overflow-wrap:anywhere]">
        <span className="font-medium">
          {appointment.queueNumber !== null ? `Số ${appointment.queueNumber} — ` : ""}
          {appointment.profileFullName}
        </span>
        <br />
        <span className="text-sm text-muted-foreground">
          {formatTime(appointment.slotStartTime)} · {appointment.bookingCode}
        </span>
      </span>
      <span className="flex flex-wrap items-center gap-2">
        <StatusBadge status={appointment.status} />
        {appointment.status === "CHECKED_IN" && <CallPatientButton appointmentId={appointment.id} />}
        {(appointment.status === "CONFIRMED" || appointment.status === "CHECKED_IN") && (
          <CancelAtDeskButton appointmentId={appointment.id} />
        )}
      </span>
    </RowItem>
  );
}

async function ReceptionPage({
  searchParams,
}: {
  searchParams: PageProps<"/reception">["searchParams"];
}) {
  await requireRole("receptionist");
  const params = await searchParams;
  const code = typeof params.code === "string" ? params.code : undefined;
  const supabase = await createClient();
  const appointments = await fetchReceptionAppointments(supabase, todayInVietnam());

  const byDoctor = new Map<string, { doctorFullName: string; appointments: ReceptionAppointment[] }>();
  for (const appointment of appointments) {
    const group = byDoctor.get(appointment.doctorId) ?? { doctorFullName: appointment.doctorFullName, appointments: [] };
    group.appointments.push(appointment);
    byDoctor.set(appointment.doctorId, group);
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      <RefreshEvery seconds={5} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-title">Cổng lễ tân</h1>
        <div className="flex gap-2">
          <Button asChild variant="outline">
            <Link href="/reception/waiting-room">Màn hình phòng chờ</Link>
          </Button>
          <Button asChild>
            <Link href="/reception/book">Đặt lịch</Link>
          </Button>
        </div>
      </div>
      {code && (
        <div role="status" className="rounded-lg bg-muted p-3">
          Đã đặt lịch, mã phiếu khám: <span className="font-semibold">{code}</span>
        </div>
      )}
      <CheckInForm />
      {byDoctor.size === 0 ? (
        <p className="text-sm text-muted-foreground">Hôm nay chưa có lịch hẹn nào.</p>
      ) : (
        [...byDoctor.values()].map((group) => (
          <section key={group.doctorFullName} className="flex flex-col gap-2">
            <h2 className="text-xl font-semibold">{group.doctorFullName}</h2>
            <RowList>
              {group.appointments.map((appointment) => (
                <AppointmentRow key={appointment.id} appointment={appointment} />
              ))}
            </RowList>
          </section>
        ))
      )}
    </div>
  );
}
