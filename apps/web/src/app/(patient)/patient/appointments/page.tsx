import {
  fetchAppointments,
  fetchProfiles,
  todayInVietnam,
  type Appointment,
} from "@smart-clinic/shared";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Avatar } from "@/components/avatar";
import { PageSkeleton } from "@/components/page-skeleton";
import { RowLink, RowList } from "@/components/row-list";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/lib/auth";
import { formatDate, formatTime, weekdayOf } from "@/lib/format";
import { personTone } from "@/lib/person-tone";
import { createClient } from "@/lib/supabase/server";
import { splitAppointments } from "./upcoming";

export const metadata: Metadata = {
  title: "Lịch hẹn – Smart Clinic",
};

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AppointmentsPage />
    </Suspense>
  );
}

function AppointmentRow({
  appointment,
  profileName,
  tone,
}: {
  appointment: Appointment;
  profileName: string;
  tone: string;
}) {
  return (
    <RowLink href={`/patient/appointments/${appointment.id}`} className="justify-start">
      <Avatar name={profileName} tone={tone} />
      <span className="min-w-0 flex-1 basis-48 [overflow-wrap:anywhere]">
        <span className="block font-medium">
          {weekdayOf(appointment.appointmentDate)}, {formatDate(appointment.appointmentDate)} ·{" "}
          {formatTime(appointment.slotStartTime)}
        </span>
        <span className="block text-sm text-muted-foreground">
          {profileName} · {appointment.doctorFullName ?? "Bác sĩ"}
          {appointment.specialtyName ? ` (${appointment.specialtyName})` : ""} · {appointment.bookingCode}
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
  const ids = profiles.map((profile) => profile.id);
  const appointments = await fetchAppointments(supabase, ids);
  const nameByProfileId = new Map(profiles.map((profile) => [profile.id, profile.fullName]));
  const { upcoming, past } = splitAppointments(appointments, todayInVietnam());
  const rows = (list: Appointment[]) => (
    <RowList>
      {list.map((appointment) => (
        <AppointmentRow
          key={appointment.id}
          appointment={appointment}
          profileName={nameByProfileId.get(appointment.profileId) ?? ""}
          tone={personTone(ids, appointment.profileId)}
        />
      ))}
    </RowList>
  );

  return (
    <div className={past.length > 0 ? "flex flex-col gap-6" : "mx-auto flex w-full max-w-2xl flex-col gap-6"}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 id="appointments-title" tabIndex={-1} className="text-title">
          Lịch hẹn
        </h1>
        <Button asChild>
          <Link href="/patient/appointments/new">Đặt lịch khám</Link>
        </Button>
      </div>
      <div className={past.length > 0 ? "grid grid-cols-1 gap-8 lg:grid-cols-2 lg:items-start" : "grid grid-cols-1"}>
        <section className="flex flex-col gap-2">
          <h2 className="text-xl font-semibold">Sắp tới</h2>
          {upcoming.length === 0 ? (
            <p className="text-sm text-muted-foreground">Chưa có lịch hẹn nào sắp tới.</p>
          ) : (
            rows(upcoming)
          )}
        </section>
        {past.length > 0 && (
          <section className="flex flex-col gap-2">
            <h2 className="text-xl font-semibold">Đã qua</h2>
            {rows(past)}
          </section>
        )}
      </div>
    </div>
  );
}
