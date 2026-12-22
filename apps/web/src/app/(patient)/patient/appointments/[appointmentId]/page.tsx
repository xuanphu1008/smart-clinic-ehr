import { APPOINTMENT_STATUS_LABELS, fetchAppointment, isProfileId } from "@smart-clinic/shared";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Row } from "@/components/detail-row";
import { Badge } from "@/components/ui/badge";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { BookingCodeQr } from "../booking-code-qr";
import { CancelAppointmentButton } from "../cancel-appointment-button";

export const metadata: Metadata = {
  title: "Phiếu khám – Smart Clinic",
};

export default function Page({ params }: PageProps<"/patient/appointments/[appointmentId]">) {
  return (
    <Suspense fallback={<p>Đang tải…</p>}>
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
  await requireRole("patient");
  if (!isProfileId(appointmentId)) notFound();

  const appointment = await fetchAppointment(await createClient(), appointmentId);
  if (!appointment) notFound();

  const inactive = appointment.status === "CANCELLED" || appointment.status === "NO_SHOW";

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Phiếu khám</h1>
        <Badge variant={inactive ? "secondary" : "default"}>{APPOINTMENT_STATUS_LABELS[appointment.status]}</Badge>
      </div>
      <div className="flex justify-center">
        <BookingCodeQr bookingCode={appointment.bookingCode} />
      </div>
      <dl className="flex flex-col gap-2">
        <Row label="Mã phiếu" value={appointment.bookingCode} />
        <Row label="Bác sĩ" value={appointment.doctorFullName ?? "—"} />
        {appointment.specialtyName && <Row label="Chuyên khoa" value={appointment.specialtyName} />}
        <Row label="Ngày khám" value={appointment.appointmentDate} />
        <Row
          label="Giờ hẹn"
          value={`${appointment.slotStartTime.slice(0, 5)}–${appointment.slotEndTime.slice(0, 5)}`}
        />
        {appointment.queueNumber !== null && <Row label="Số thứ tự" value={String(appointment.queueNumber)} />}
        <Row label="Ghi chú triệu chứng" value={appointment.symptomsNote || "Không có"} />
        {appointment.cancelReason && <Row label="Lý do hủy" value={appointment.cancelReason} />}
      </dl>
      {appointment.status === "CONFIRMED" && <CancelAppointmentButton appointmentId={appointment.id} />}
    </div>
  );
}
