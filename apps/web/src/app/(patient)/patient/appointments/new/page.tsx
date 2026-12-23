import {
  fetchAvailableSlots,
  fetchDoctor,
  fetchDoctors,
  fetchProfiles,
  fetchSpecialties,
} from "@smart-clinic/shared";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BookingForm } from "@/components/booking-form";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { bookAppointmentAction } from "./actions";

export const metadata: Metadata = {
  title: "Đặt lịch khám – Smart Clinic",
};

export default function Page({ searchParams }: PageProps<"/patient/appointments/new">) {
  return (
    <Suspense fallback={<p>Đang tải…</p>}>
      <NewAppointmentPage searchParams={searchParams} />
    </Suspense>
  );
}

function queryValue(value: string | string[] | undefined): string | undefined {
  return typeof value === "string" && value !== "" ? value : undefined;
}

async function NewAppointmentPage({
  searchParams,
}: {
  searchParams: PageProps<"/patient/appointments/new">["searchParams"];
}) {
  const user = await requireRole("patient");
  const params = await searchParams;
  const specialtyId = queryValue(params.specialty);
  const doctorId = queryValue(params.doctor);
  const supabase = await createClient();

  if (!specialtyId) {
    const specialties = await fetchSpecialties(supabase);
    return (
      <div className="mx-auto flex w-full max-w-md flex-col gap-6">
        <h1 className="text-2xl font-semibold">Đặt lịch khám</h1>
        <h2 className="text-lg font-semibold">Chọn chuyên khoa</h2>
        <ul className="flex flex-col gap-2">
          {specialties.map((specialty) => (
            <li key={specialty.id}>
              <Link
                href={`/patient/appointments/new?specialty=${specialty.id}`}
                className="flex items-center justify-between gap-3 rounded-lg border bg-card p-4 hover:bg-muted"
              >
                {specialty.name}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  if (!doctorId) {
    const doctors = await fetchDoctors(supabase, { specialtyId, activeOnly: true });
    return (
      <div className="mx-auto flex w-full max-w-md flex-col gap-6">
        <h1 className="text-2xl font-semibold">Đặt lịch khám</h1>
        <h2 className="text-lg font-semibold">Chọn bác sĩ</h2>
        {doctors.length === 0 ? (
          <p className="text-sm text-muted-foreground">Chuyên khoa này chưa có bác sĩ nhận lịch.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {doctors.map((doctor) => (
              <li key={doctor.id}>
                <Link
                  href={`/patient/appointments/new?specialty=${specialtyId}&doctor=${doctor.id}`}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-4 hover:bg-muted"
                >
                  <span className="min-w-0 [overflow-wrap:anywhere]">
                    <span className="font-medium">{doctor.fullName}</span>
                    {doctor.degree && <span className="text-sm text-muted-foreground"> · {doctor.degree}</span>}
                    <br />
                    <span className="text-sm text-muted-foreground">
                      {doctor.experienceYears} năm kinh nghiệm
                      {doctor.roomNumber && ` · Phòng ${doctor.roomNumber}`} · {doctor.consultationFee.toLocaleString("vi-VN")} đồng
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <Link href="/patient/appointments/new" className="text-sm underline">
          Chọn lại chuyên khoa
        </Link>
      </div>
    );
  }

  const [doctor, slots, profiles] = await Promise.all([
    fetchDoctor(supabase, doctorId),
    fetchAvailableSlots(supabase, doctorId),
    fetchProfiles(supabase, user.id),
  ]);
  if (!doctor) notFound();
  const ownProfiles = profiles.filter((profile) => profile.isOwner);

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6">
      <h1 className="text-2xl font-semibold">Đặt lịch khám — {doctor.fullName}</h1>
      <BookingForm
        doctor={doctor}
        slots={slots}
        profiles={ownProfiles}
        action={bookAppointmentAction}
        emptyProfilesMessage="Chỉ chủ hồ sơ mới đặt được lịch. Vui lòng thêm hồ sơ trước."
      />
      <Link href={`/patient/appointments/new?specialty=${specialtyId}`} className="text-sm underline">
        Chọn lại bác sĩ
      </Link>
    </div>
  );
}
