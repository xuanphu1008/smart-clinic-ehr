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
import { PageSkeleton } from "@/components/page-skeleton";
import { RowLink, RowList } from "@/components/row-list";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { bookAppointmentAction } from "./actions";

export const metadata: Metadata = {
  title: "Đặt lịch khám – Smart Clinic",
};

export default function Page({ searchParams }: PageProps<"/patient/appointments/new">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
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
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
        <h1 className="text-title">Đặt lịch khám</h1>
        <div className="flex flex-col gap-1">
          <p className="text-sm text-muted-foreground">Bước 1/3</p>
          <h2 className="text-xl font-semibold">Chọn chuyên khoa</h2>
        </div>
        <RowList>
          {specialties.map((specialty) => (
            <RowLink key={specialty.id} href={`/patient/appointments/new?specialty=${specialty.id}`}>
              {specialty.name}
            </RowLink>
          ))}
        </RowList>
      </div>
    );
  }

  if (!doctorId) {
    const doctors = await fetchDoctors(supabase, { specialtyId, activeOnly: true });
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
        <h1 className="text-title">Đặt lịch khám</h1>
        <div className="flex flex-col gap-1">
          <p className="text-sm text-muted-foreground">Bước 2/3</p>
          <h2 className="text-xl font-semibold">Chọn bác sĩ</h2>
        </div>
        {doctors.length === 0 ? (
          <p className="text-sm text-muted-foreground">Chuyên khoa này chưa có bác sĩ nhận lịch.</p>
        ) : (
          <RowList>
            {doctors.map((doctor) => (
              <RowLink key={doctor.id} href={`/patient/appointments/new?specialty=${specialtyId}&doctor=${doctor.id}`}>
                <span className="min-w-0 [overflow-wrap:anywhere]">
                  <span className="font-medium">{doctor.fullName}</span>
                  <br />
                  <span className="text-sm text-muted-foreground">
                    {doctor.degree && `${doctor.degree} · `}
                    {doctor.experienceYears} năm kinh nghiệm
                    {doctor.roomNumber && ` · Phòng ${doctor.roomNumber}`}
                  </span>
                </span>
                <span className="ml-auto text-sm">{doctor.consultationFee.toLocaleString("vi-VN")} đồng</span>
              </RowLink>
            ))}
          </RowList>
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
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-title">Đặt lịch khám — {doctor.fullName}</h1>
        <p className="text-sm text-muted-foreground">Bước 3/3</p>
      </div>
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
