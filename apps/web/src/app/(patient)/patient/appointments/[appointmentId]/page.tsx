import {
  fetchAppointment,
  fetchDoctor,
  fetchProfile,
  isProfileId,
  todayInVietnam,
} from "@smart-clinic/shared";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Row } from "@/components/detail-row";
import { PageSkeleton } from "@/components/page-skeleton";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/lib/auth";
import { formatDate, formatTime, weekdayOf } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { BookingCodeQr } from "../booking-code-qr";
import { CancelAppointmentButton } from "../cancel-appointment-button";
import { isUpcoming } from "../upcoming";

export const metadata: Metadata = {
  title: "Phiếu khám – Smart Clinic",
};

export default function Page({ params }: PageProps<"/patient/appointments/[appointmentId]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <AppointmentDetail params={params} />
    </Suspense>
  );
}

async function AppointmentDetail({
  params,
}: {
  params: PageProps<"/patient/appointments/[appointmentId]">["params"];
}) {
  const { appointmentId } = await params;
  const user = await requireRole("patient");
  if (!isProfileId(appointmentId)) notFound();

  const supabase = await createClient();
  const appointment = await fetchAppointment(supabase, appointmentId);
  if (!appointment) notFound();
  const [profile, doctor] = await Promise.all([
    fetchProfile(supabase, user.id, appointment.profileId),
    fetchDoctor(supabase, appointment.doctorId),
  ]);
  const upcoming = isUpcoming(appointment, todayInVietnam());
  const roomNumber = upcoming ? doctor?.roomNumber : null;

  return (
    <div className="flex flex-col gap-4">
      <Link href="/patient/appointments" className="w-fit underline">
        ← Lịch hẹn
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-title">Phiếu khám</h1>
        <StatusBadge status={appointment.status} />
      </div>
      <div
        className={
          upcoming
            ? "grid grid-cols-1 gap-4 lg:grid-cols-2 lg:grid-rows-[auto_auto_1fr] lg:items-start lg:gap-x-8"
            : "grid grid-cols-1 gap-4"
        }
      >
        <div className="flex flex-col gap-1 rounded-2xl bg-deep p-4 text-deep-foreground [overflow-wrap:anywhere] sm:p-6">
          <p className="font-semibold">
            {weekdayOf(appointment.appointmentDate)}, {formatDate(appointment.appointmentDate)}
          </p>
          <div className="flex flex-wrap items-baseline gap-x-3">
            <p className="text-number text-mint">{formatTime(appointment.slotStartTime)}</p>
            <p className="text-sm text-deep-muted">đến {formatTime(appointment.slotEndTime)}</p>
          </div>
          {roomNumber && <p className="text-xl">Phòng {roomNumber}</p>}
          {appointment.queueNumber !== null && (
            <p className="text-xl font-semibold text-mint">Số thứ tự {appointment.queueNumber}</p>
          )}
          {profile && <p className="font-medium">{profile.fullName}</p>}
        </div>
        {upcoming && (
          <div className="flex flex-col items-center gap-2 rounded-xl bg-white p-2 text-black lg:col-start-2 lg:row-span-3 lg:row-start-1">
            <BookingCodeQr bookingCode={appointment.bookingCode} />
            <p className="text-xl font-semibold tracking-widest">{appointment.bookingCode}</p>
          </div>
        )}
        <dl className="flex flex-col divide-y rounded-xl border bg-card px-4 py-1 *:py-3">
          {!upcoming && <Row label="Mã phiếu" value={appointment.bookingCode} />}
          <Row label="Bác sĩ" value={appointment.doctorFullName ?? "—"} />
          {appointment.specialtyName && <Row label="Chuyên khoa" value={appointment.specialtyName} />}
          <Row label="Ghi chú triệu chứng" value={appointment.symptomsNote || "Không có"} />
          {appointment.cancelReason && <Row label="Lý do hủy" value={appointment.cancelReason} />}
        </dl>
        {appointment.status === "COMPLETED" && (
          <Button asChild className="w-fit">
            <Link href={`/patient/appointments/${appointment.id}/result`}>Xem kết quả khám</Link>
          </Button>
        )}
        {upcoming && appointment.status === "CONFIRMED" && profile?.isOwner && (
          <div className="flex flex-col gap-2">
            <CancelAppointmentButton appointmentId={appointment.id} />
            <p className="text-sm text-muted-foreground">Hủy được khi còn hơn 2 giờ tới giờ hẹn.</p>
          </div>
        )}
      </div>
    </div>
  );
}
