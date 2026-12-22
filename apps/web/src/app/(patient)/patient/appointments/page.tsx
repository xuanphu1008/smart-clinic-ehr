import {
  APPOINTMENT_STATUS_LABELS,
  fetchAppointments,
  fetchProfiles,
  type Appointment,
} from "@smart-clinic/shared";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Lịch hẹn – Smart Clinic",
};

const UPCOMING_STATUSES = new Set(["CONFIRMED", "CHECKED_IN", "IN_CONSULTATION", "TESTING"]);

export default function Page() {
  return (
    <Suspense fallback={<p>Đang tải…</p>}>
      <AppointmentsPage />
    </Suspense>
  );
}

function AppointmentRow({ appointment, profileName }: { appointment: Appointment; profileName: string }) {
  return (
    <li>
      <Link
        href={`/patient/appointments/${appointment.id}`}
        className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-4 hover:bg-muted"
      >
        <span className="min-w-0 [overflow-wrap:anywhere]">
          <span className="font-medium">
            {appointment.doctorFullName ?? "Bác sĩ"}
            {appointment.specialtyName ? ` (${appointment.specialtyName})` : ""}
          </span>
          <br />
          <span className="text-sm text-muted-foreground">
            {profileName} · {appointment.appointmentDate} {appointment.slotStartTime.slice(0, 5)} · {appointment.bookingCode}
          </span>
        </span>
        <Badge variant={appointment.status === "CANCELLED" || appointment.status === "NO_SHOW" ? "secondary" : "default"}>
          {APPOINTMENT_STATUS_LABELS[appointment.status]}
        </Badge>
      </Link>
    </li>
  );
}

async function AppointmentsPage() {
  const user = await requireRole("patient");
  const supabase = await createClient();
  const profiles = await fetchProfiles(supabase, user.id);
  const appointments = await fetchAppointments(
    supabase,
    profiles.map((profile) => profile.id),
  );
  const nameByProfileId = new Map(profiles.map((profile) => [profile.id, profile.fullName]));

  const upcoming = appointments.filter((a) => UPCOMING_STATUSES.has(a.status)).reverse();
  const past = appointments.filter((a) => !UPCOMING_STATUSES.has(a.status));

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 id="appointments-title" tabIndex={-1} className="text-2xl font-semibold">
          Lịch hẹn
        </h1>
        <Button asChild>
          <Link href="/patient/appointments/new">Đặt lịch khám</Link>
        </Button>
      </div>
      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">Sắp tới</h2>
        {upcoming.length === 0 ? (
          <p className="text-sm text-muted-foreground">Chưa có lịch hẹn nào sắp tới.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {upcoming.map((appointment) => (
              <AppointmentRow
                key={appointment.id}
                appointment={appointment}
                profileName={nameByProfileId.get(appointment.profileId) ?? ""}
              />
            ))}
          </ul>
        )}
      </section>
      {past.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-lg font-semibold">Đã qua</h2>
          <ul className="flex flex-col gap-2">
            {past.map((appointment) => (
              <AppointmentRow
                key={appointment.id}
                appointment={appointment}
                profileName={nameByProfileId.get(appointment.profileId) ?? ""}
              />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
