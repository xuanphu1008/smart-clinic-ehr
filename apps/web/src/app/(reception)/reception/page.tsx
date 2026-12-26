import { fetchDoctors, fetchLeftoverCheckIns, fetchReceptionAppointments, todayInVietnam, type ReceptionAppointment } from "@smart-clinic/shared";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/page-skeleton";
import { RefreshEvery } from "@/components/refresh-every";
import { RowItem, RowList } from "@/components/row-list";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { requireRole } from "@/lib/auth";
import { formatDate, formatTime } from "@/lib/format";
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

const STATUS_ORDER: Record<ReceptionAppointment["status"], number> = {
  IN_CONSULTATION: 0,
  CHECKED_IN: 1,
  TESTING: 2,
  PENDING: 3,
  CONFIRMED: 3,
  COMPLETED: 4,
  NO_SHOW: 4,
  CANCELLED: 4,
};

function isDate(value: string): boolean {
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value && value >= "1900";
}

function AppointmentRow({
  appointment,
  callVariant,
  className,
}: {
  appointment: ReceptionAppointment;
  callVariant?: "default" | "outline";
  className?: string;
}) {
  return (
    <RowItem className={`justify-start ${className ?? ""}`}>
      <span className="w-8 shrink-0 font-semibold tabular-nums">
        {appointment.queueNumber !== null ? (
          <>
            <span className="sr-only">Số </span>
            {appointment.queueNumber}
          </>
        ) : (
          <span aria-hidden>–</span>
        )}
      </span>
      <span className="w-12 shrink-0 tabular-nums">{formatTime(appointment.slotStartTime)}</span>
      <span className="min-w-0 flex-1 basis-40 [overflow-wrap:anywhere]">
        <span className="block font-medium">{appointment.profileFullName}</span>
        <span className="block text-sm text-muted-foreground">{appointment.bookingCode}</span>
      </span>
      <span className="flex w-full flex-wrap items-center gap-1 sm:w-auto sm:gap-2">
        <StatusBadge status={appointment.status} />
        {appointment.status === "CHECKED_IN" && callVariant && (
          <CallPatientButton appointmentId={appointment.id} variant={callVariant} />
        )}
        {(appointment.status === "CONFIRMED" || appointment.status === "CHECKED_IN") && (
          <CancelAtDeskButton appointmentId={appointment.id} />
        )}
      </span>
    </RowItem>
  );
}

function DoctorSection({
  doctorId,
  doctorFullName,
  roomNumber,
  appointments,
  isToday,
}: {
  doctorId: string;
  doctorFullName: string;
  roomNumber: string | null;
  appointments: ReceptionAppointment[];
  isToday: boolean;
}) {
  const sorted = [...appointments].sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status]);
  const active = sorted.filter((appointment) => STATUS_ORDER[appointment.status] < STATUS_ORDER.COMPLETED);
  const done = sorted.filter((appointment) => STATUS_ORDER[appointment.status] === STATUS_ORDER.COMPLETED);
  const waiting = active.filter((appointment) => appointment.status === "CHECKED_IN");
  const headingId = `doctor-${doctorId}`;

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-2">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 id={headingId} className="text-xl font-semibold [overflow-wrap:anywhere]">
          {doctorFullName}
        </h2>
        {roomNumber && <span className="text-sm text-muted-foreground">Phòng {roomNumber}</span>}
        <span className="text-sm text-muted-foreground">
          {!isToday ? `${active.length} lịch` : waiting.length > 0 ? `${waiting.length} người chờ` : "Không có người chờ"}
        </span>
      </div>
      <RowList>
        {active.map((appointment) => (
          <AppointmentRow
            key={appointment.id}
            appointment={appointment}
            callVariant={isToday ? (appointment.id === waiting[0]?.id ? "default" : "outline") : undefined}
          />
        ))}
      </RowList>
      {done.length > 0 && (
        <>
          <h3 className="mt-2 text-sm font-medium text-muted-foreground">Đã xong</h3>
          <RowList>
            {done.map((appointment) => (
              <AppointmentRow key={appointment.id} appointment={appointment} className="text-muted-foreground" />
            ))}
          </RowList>
        </>
      )}
    </section>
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
  const today = todayInVietnam();
  const date = typeof params.date === "string" && isDate(params.date) ? params.date : today;
  const isToday = date === today;
  const [appointments, leftovers, doctors] = await Promise.all([
    fetchReceptionAppointments(supabase, date),
    isToday ? fetchLeftoverCheckIns(supabase, today) : [],
    fetchDoctors(supabase),
  ]);

  const roomByDoctorId = new Map(doctors.map((doctor) => [doctor.id, doctor.roomNumber]));
  const byDoctor = new Map<string, { doctorId: string; doctorFullName: string; appointments: ReceptionAppointment[] }>();
  for (const appointment of appointments) {
    const { doctorId, doctorFullName } = appointment;
    const group = byDoctor.get(doctorId) ?? { doctorId, doctorFullName, appointments: [] };
    group.appointments.push(appointment);
    byDoctor.set(doctorId, group);
  }
  const groups = [...byDoctor.values()].sort(
    (a, b) => a.doctorFullName.localeCompare(b.doctorFullName, "vi") || a.doctorId.localeCompare(b.doctorId),
  );

  return (
    <div className="flex flex-col gap-6">
      <RefreshEvery seconds={5} />
      <h1 className="text-title">{isToday ? "Cổng lễ tân" : `Cổng lễ tân – lịch ngày ${formatDate(date)}`}</h1>
      <form key={date} action="/reception" className="flex flex-wrap items-end gap-3">
        <Field className="w-auto">
          <Label htmlFor="reception-date">Ngày</Label>
          <Input id="reception-date" name="date" type="date" required defaultValue={date} />
        </Field>
        <Button type="submit" variant="outline">
          Xem
        </Button>
        {!isToday && (
          <Button asChild variant="ghost">
            <Link href="/reception">Hôm nay</Link>
          </Button>
        )}
      </form>
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <div className="flex flex-col gap-4 lg:sticky lg:top-4 lg:max-h-[calc(100dvh-2rem)] lg:self-start lg:overflow-y-auto">
          {code && (
            <div role="status" className="rounded-lg bg-secondary p-3 text-secondary-foreground">
              Đã đặt lịch, mã phiếu khám: <span className="font-semibold">{code}</span>
            </div>
          )}
          <CheckInForm />
        </div>
        <div className="flex min-w-0 flex-col gap-8">
          {groups.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {isToday ? "Hôm nay" : "Ngày này"} chưa có lịch hẹn nào.
            </p>
          ) : (
            groups.map((group) => (
              <DoctorSection
                key={group.doctorId}
                {...group}
                roomNumber={roomByDoctorId.get(group.doctorId) ?? null}
                isToday={isToday}
              />
            ))
          )}
          {leftovers.length > 0 && (
            <section aria-labelledby="leftovers" className="flex flex-col gap-2">
              <h2 id="leftovers" className="text-xl font-semibold">
                Đã check-in từ ngày trước, chưa khám
              </h2>
              <RowList>
                {leftovers.map((appointment) => (
                  <RowItem key={appointment.id}>
                    <span className="min-w-0 flex-1 basis-40 [overflow-wrap:anywhere]">
                      <span className="block font-medium">{appointment.profileFullName}</span>
                      <span className="block text-sm text-muted-foreground">
                        {formatTime(appointment.slotStartTime)} ngày {formatDate(appointment.appointmentDate)} ·{" "}
                        {appointment.doctorFullName} · {appointment.bookingCode}
                      </span>
                    </span>
                    <CancelAtDeskButton appointmentId={appointment.id} />
                  </RowItem>
                ))}
              </RowList>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
