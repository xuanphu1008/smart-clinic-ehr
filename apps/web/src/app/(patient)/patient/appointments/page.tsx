import {
  fetchAppointments,
  fetchProfiles,
  type Appointment,
} from "@smart-clinic/shared";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/page-skeleton";
import { RowLink, RowList } from "@/components/row-list";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/lib/auth";
import { formatDate, formatTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Lịch hẹn – Smart Clinic",
};

const UPCOMING_STATUSES = new Set(["CONFIRMED", "CHECKED_IN", "IN_CONSULTATION", "TESTING"]);

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AppointmentsPage />
    </Suspense>
  );
}

function AppointmentRow({ appointment, profileName }: { appointment: Appointment; profileName: string }) {
  return (
    <RowLink href={`/patient/appointments/${appointment.id}`}>
      <span className="min-w-0 [overflow-wrap:anywhere]">
        <span className="font-medium">
          {appointment.doctorFullName ?? "Bác sĩ"}
          {appointment.specialtyName ? ` (${appointment.specialtyName})` : ""}
        </span>
        <br />
        <span className="text-sm text-muted-foreground">
          {profileName} · {formatDate(appointment.appointmentDate)} {formatTime(appointment.slotStartTime)} · {appointment.bookingCode}
        </span>
      </span>
      <StatusBadge status={appointment.status} />
    </RowLink>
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
        <h1 id="appointments-title" tabIndex={-1} className="text-title">
          Lịch hẹn
        </h1>
        <Button asChild>
          <Link href="/patient/appointments/new">Đặt lịch khám</Link>
        </Button>
      </div>
      <section className="flex flex-col gap-2">
        <h2 className="text-xl font-semibold">Sắp tới</h2>
        {upcoming.length === 0 ? (
          <p className="text-sm text-muted-foreground">Chưa có lịch hẹn nào sắp tới.</p>
        ) : (
          <RowList>
            {upcoming.map((appointment) => (
              <AppointmentRow
                key={appointment.id}
                appointment={appointment}
                profileName={nameByProfileId.get(appointment.profileId) ?? ""}
              />
            ))}
          </RowList>
        )}
      </section>
      {past.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="text-xl font-semibold">Đã qua</h2>
          <RowList>
            {past.map((appointment) => (
              <AppointmentRow
                key={appointment.id}
                appointment={appointment}
                profileName={nameByProfileId.get(appointment.profileId) ?? ""}
              />
            ))}
          </RowList>
        </section>
      )}
    </div>
  );
}
