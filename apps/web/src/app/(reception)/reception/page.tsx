import { APPOINTMENT_STATUS_LABELS, fetchReceptionAppointments, todayInVietnam, type ReceptionAppointment } from "@smart-clinic/shared";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { RefreshEvery } from "@/components/refresh-every";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { CallPatientButton, CancelAtDeskButton } from "./appointment-actions";
import { CheckInForm } from "./check-in-form";

export const metadata: Metadata = {
  title: "Cổng lễ tân – Smart Clinic",
};

export default function Page({ searchParams }: PageProps<"/reception">) {
  return (
    <Suspense fallback={<p>Đang tải…</p>}>
      <ReceptionPage searchParams={searchParams} />
    </Suspense>
  );
}

function AppointmentRow({ appointment }: { appointment: ReceptionAppointment }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-3">
      <span className="min-w-0 [overflow-wrap:anywhere]">
        <span className="font-medium">
          {appointment.queueNumber !== null ? `Số ${appointment.queueNumber} — ` : ""}
          {appointment.profileFullName}
        </span>
        <br />
        <span className="text-sm text-muted-foreground">
          {appointment.slotStartTime.slice(0, 5)} · {appointment.bookingCode}
        </span>
      </span>
      <span className="flex items-center gap-2">
        <Badge variant={appointment.status === "CANCELLED" || appointment.status === "NO_SHOW" ? "secondary" : "default"}>
          {APPOINTMENT_STATUS_LABELS[appointment.status]}
        </Badge>
        {appointment.status === "CHECKED_IN" && <CallPatientButton appointmentId={appointment.id} />}
        {(appointment.status === "CONFIRMED" || appointment.status === "CHECKED_IN") && (
          <CancelAtDeskButton appointmentId={appointment.id} />
        )}
      </span>
    </li>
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
        <h1 className="text-2xl font-semibold">Cổng lễ tân</h1>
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
        <div role="status" className="rounded-md bg-muted p-3 text-lg">
          Đã đặt lịch, mã phiếu khám: <span className="font-bold">{code}</span>
        </div>
      )}
      <CheckInForm />
      {byDoctor.size === 0 ? (
        <p className="text-sm text-muted-foreground">Hôm nay chưa có lịch hẹn nào.</p>
      ) : (
        [...byDoctor.values()].map((group) => (
          <section key={group.doctorFullName} className="flex flex-col gap-2">
            <h2 className="text-lg font-semibold">{group.doctorFullName}</h2>
            <ul className="flex flex-col gap-2">
              {group.appointments.map((appointment) => (
                <AppointmentRow key={appointment.id} appointment={appointment} />
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
