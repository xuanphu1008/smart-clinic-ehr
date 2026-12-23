import {
  fetchAvailableSlots,
  fetchDoctor,
  fetchDoctors,
  fetchProfile,
  fetchSpecialties,
  searchProfilesForReception,
} from "@smart-clinic/shared";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BookingForm } from "@/components/booking-form";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { bookForPatientAction } from "./actions";
import { ProfileSearchForm } from "./profile-search";
import { WalkInForm } from "./walk-in-form";

export const metadata: Metadata = {
  title: "Đặt lịch hộ – Smart Clinic",
};

export default function Page({ searchParams }: PageProps<"/reception/book">) {
  return (
    <Suspense fallback={<p>Đang tải…</p>}>
      <ReceptionBookPage searchParams={searchParams} />
    </Suspense>
  );
}

function queryValue(value: string | string[] | undefined): string | undefined {
  return typeof value === "string" && value !== "" ? value : undefined;
}

async function ReceptionBookPage({
  searchParams,
}: {
  searchParams: PageProps<"/reception/book">["searchParams"];
}) {
  await requireRole("receptionist");
  const params = await searchParams;
  const profileId = queryValue(params.profile);
  const specialtyId = queryValue(params.specialty);
  const doctorId = queryValue(params.doctor);
  const query = queryValue(params.q);
  const supabase = await createClient();

  if (!profileId) {
    const results = query ? await searchProfilesForReception(supabase, query) : [];
    return (
      <div className="mx-auto flex w-full max-w-md flex-col gap-6">
        <h1 className="text-2xl font-semibold">Đặt lịch hộ</h1>
        <ProfileSearchForm query={query ?? ""} results={results} />
        <WalkInForm />
      </div>
    );
  }

  const profile = await fetchProfile(supabase, "", profileId);
  if (!profile) notFound();

  if (!specialtyId) {
    const specialties = await fetchSpecialties(supabase);
    return (
      <div className="mx-auto flex w-full max-w-md flex-col gap-6">
        <h1 className="text-2xl font-semibold">Đặt lịch hộ — {profile.fullName}</h1>
        <h2 className="text-lg font-semibold">Chọn chuyên khoa</h2>
        <ul className="flex flex-col gap-2">
          {specialties.map((specialty) => (
            <li key={specialty.id}>
              <Link
                href={`/reception/book?profile=${profileId}&specialty=${specialty.id}`}
                className="flex items-center justify-between gap-3 rounded-lg border bg-card p-4 hover:bg-muted"
              >
                {specialty.name}
              </Link>
            </li>
          ))}
        </ul>
        <Link href="/reception/book" className="text-sm underline">
          Chọn lại hồ sơ
        </Link>
      </div>
    );
  }

  if (!doctorId) {
    const doctors = await fetchDoctors(supabase, { specialtyId, activeOnly: true });
    return (
      <div className="mx-auto flex w-full max-w-md flex-col gap-6">
        <h1 className="text-2xl font-semibold">Đặt lịch hộ — {profile.fullName}</h1>
        <h2 className="text-lg font-semibold">Chọn bác sĩ</h2>
        {doctors.length === 0 ? (
          <p className="text-sm text-muted-foreground">Chuyên khoa này chưa có bác sĩ nhận lịch.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {doctors.map((doctor) => (
              <li key={doctor.id}>
                <Link
                  href={`/reception/book?profile=${profileId}&specialty=${specialtyId}&doctor=${doctor.id}`}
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
        <Link href={`/reception/book?profile=${profileId}`} className="text-sm underline">
          Chọn lại chuyên khoa
        </Link>
      </div>
    );
  }

  const [doctor, slots] = await Promise.all([fetchDoctor(supabase, doctorId), fetchAvailableSlots(supabase, doctorId)]);
  if (!doctor) notFound();

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6">
      <h1 className="text-2xl font-semibold">
        Đặt lịch hộ — {profile.fullName} — {doctor.fullName}
      </h1>
      <BookingForm
        doctor={doctor}
        slots={slots}
        profiles={[profile]}
        action={bookForPatientAction}
        emptyProfilesMessage=""
      />
      <Link href={`/reception/book?profile=${profileId}&specialty=${specialtyId}`} className="text-sm underline">
        Chọn lại bác sĩ
      </Link>
    </div>
  );
}
