import {
  fetchAvailableSlots,
  fetchDoctor,
  fetchDoctors,
  fetchProfile,
  fetchRecentlyLinkedProfiles,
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
import { bookForPatientAction } from "./actions";
import { ProfileSearchForm } from "./profile-search";
import { RecentlyLinked } from "./recently-linked";
import { WalkInForm } from "./walk-in-form";

export const metadata: Metadata = {
  title: "Đặt lịch hộ – Smart Clinic",
};

export default function Page({ searchParams }: PageProps<"/reception/book">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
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
  const supabase = await createClient();

  if (!profileId) {
    return (
      <div className="flex flex-col gap-6">
        <h1 className="text-title">Đặt lịch hộ</h1>
        <div className="grid items-start gap-8 lg:grid-cols-2">
          <ProfileSearchForm />
          <WalkInForm />
        </div>
        <RecentlyLinked profiles={await fetchRecentlyLinkedProfiles(supabase)} />
      </div>
    );
  }

  const profile = await fetchProfile(supabase, "", profileId);
  if (!profile) notFound();

  if (!specialtyId) {
    const specialties = await fetchSpecialties(supabase);
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
        <h1 className="text-title">Đặt lịch hộ — {profile.fullName}</h1>
        <div className="flex flex-col gap-1">
          <p className="text-sm text-muted-foreground">Bước 1/3</p>
          <h2 className="text-xl font-semibold">Chọn chuyên khoa</h2>
        </div>
        {profile.isWalkIn && (
          <Link href={`/reception/link?profile=${profileId}`} className="text-sm underline">
            Gắn vào tài khoản
          </Link>
        )}
        <RowList>
          {specialties.map((specialty) => (
            <RowLink key={specialty.id} href={`/reception/book?profile=${profileId}&specialty=${specialty.id}`}>
              {specialty.name}
            </RowLink>
          ))}
        </RowList>
        <Link href="/reception/book" className="text-sm underline">
          Chọn lại hồ sơ
        </Link>
      </div>
    );
  }

  if (!doctorId) {
    const doctors = await fetchDoctors(supabase, { specialtyId, activeOnly: true });
    return (
      <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
        <h1 className="text-title">Đặt lịch hộ — {profile.fullName}</h1>
        <div className="flex flex-col gap-1">
          <p className="text-sm text-muted-foreground">Bước 2/3</p>
          <h2 className="text-xl font-semibold">Chọn bác sĩ</h2>
        </div>
        {doctors.length === 0 ? (
          <p className="text-sm text-muted-foreground">Chuyên khoa này chưa có bác sĩ nhận lịch.</p>
        ) : (
          <RowList>
            {doctors.map((doctor) => (
              <RowLink key={doctor.id} href={`/reception/book?profile=${profileId}&specialty=${specialtyId}&doctor=${doctor.id}`}>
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
        <Link href={`/reception/book?profile=${profileId}`} className="text-sm underline">
          Chọn lại chuyên khoa
        </Link>
      </div>
    );
  }

  const [doctor, slots] = await Promise.all([fetchDoctor(supabase, doctorId), fetchAvailableSlots(supabase, doctorId)]);
  if (!doctor) notFound();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-title">
          Đặt lịch hộ — {profile.fullName} — {doctor.fullName}
        </h1>
        <p className="text-sm text-muted-foreground">Bước 3/3</p>
      </div>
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
