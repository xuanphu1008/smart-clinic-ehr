import {
  type ProfileSummary,
  RELATIONSHIP_LABELS,
  fetchAppointments,
  fetchDoctor,
  fetchInvitations,
  fetchProfiles,
  todayInVietnam,
  APPOINTMENT_STATUS_LABELS,
  type Appointment,
} from "@smart-clinic/shared";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Avatar } from "@/components/avatar";
import { PageSkeleton } from "@/components/page-skeleton";
import { RowLink, RowList } from "@/components/row-list";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/lib/auth";
import { formatDate, formatTime, weekdayOf } from "@/lib/format";
import { personTone } from "@/lib/person-tone";
import { createClient } from "@/lib/supabase/server";
import { splitAppointments } from "./appointments/upcoming";
import { Invitations } from "./profiles/invitations";

export const metadata: Metadata = {
  title: "Hồ sơ gia đình – Smart Clinic",
};

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ProfileList />
    </Suspense>
  );
}

function ProfileLink({ profile, tone }: { profile: ProfileSummary; tone: string }) {
  return (
    <RowLink href={`/patient/profiles/${profile.id}`} className="justify-start">
      <Avatar name={profile.fullName} tone={tone} />
      <span className="min-w-0 flex-1 font-medium [overflow-wrap:anywhere]">
        {profile.fullName}
      </span>
      <span className="shrink-0 text-sm text-muted-foreground">
        {profile.isOwner ? RELATIONSHIP_LABELS[profile.relationship] : "chỉ xem"}
      </span>
    </RowLink>
  );
}

function NextVisit({
  appointment,
  roomNumber,
  profileName,
  tone,
}: {
  appointment: Appointment | undefined;
  roomNumber: string | null;
  profileName: string;
  tone: string;
}) {
  return (
    <section
      aria-label="Lịch khám gần nhất"
      className="flex flex-col items-start gap-4 rounded-2xl bg-deep p-6 text-deep-foreground [overflow-wrap:anywhere]"
    >
      {appointment ? (
        <>
          <div className="flex w-full flex-wrap items-baseline justify-between gap-2">
            <p className="font-semibold">
              {weekdayOf(appointment.appointmentDate)}, {formatDate(appointment.appointmentDate)}
            </p>
            <p className="text-sm text-deep-muted">{APPOINTMENT_STATUS_LABELS[appointment.status]}</p>
          </div>
          <div className="flex flex-wrap items-baseline gap-x-4">
            <p className="text-number text-mint">{formatTime(appointment.slotStartTime)}</p>
            {roomNumber && <p className="text-xl">Phòng {roomNumber}</p>}
          </div>
          <div className="flex items-center gap-3">
            <Avatar name={profileName} tone={tone} />
            <div className="min-w-0">
              <p className="font-medium">{profileName}</p>
              <p className="text-sm text-deep-muted">
                {appointment.doctorFullName ?? "Bác sĩ"}
                {appointment.specialtyName ? ` (${appointment.specialtyName})` : ""}
              </p>
            </div>
          </div>
          <Button asChild variant="mint">
            <Link href={`/patient/appointments/${appointment.id}`}>Mở phiếu khám</Link>
          </Button>
        </>
      ) : (
        <>
          <p className="text-xl font-semibold">Chưa có lịch khám sắp tới</p>
          <p className="text-deep-muted">Đặt lịch cho bạn hoặc người thân, lịch sẽ hiện ở đây.</p>
          <Button asChild variant="mint">
            <Link href="/patient/appointments/new">Đặt lịch khám</Link>
          </Button>
        </>
      )}
    </section>
  );
}

async function ProfileList() {
  const user = await requireRole("patient");
  const supabase = await createClient();
  const [profiles, invitations] = await Promise.all([
    fetchProfiles(supabase, user.id),
    fetchInvitations(supabase),
  ]);
  const ids = profiles.map((profile) => profile.id);
  const appointments = await fetchAppointments(supabase, ids);
  const next = splitAppointments(appointments, todayInVietnam()).upcoming[0];
  const doctor = next ? await fetchDoctor(supabase, next.doctorId) : null;
  const own = profiles.filter((profile) => profile.isOwner);
  const shared = profiles.filter((profile) => !profile.isOwner);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 id="patient-title" tabIndex={-1} className="text-title">
          Hồ sơ gia đình
        </h1>
        <Button asChild variant="outline">
          <Link href="/patient/profiles/new">Thêm hồ sơ</Link>
        </Button>
      </div>
      <Invitations invitations={invitations} />
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2 lg:items-start">
        <NextVisit
          appointment={next}
          roomNumber={doctor?.roomNumber ?? null}
          profileName={profiles.find((profile) => profile.id === next?.profileId)?.fullName ?? ""}
          tone={personTone(ids, next?.profileId ?? "")}
        />
        <div className="flex flex-col gap-6">
          <RowList>
            {own.map((profile) => (
              <ProfileLink key={profile.id} profile={profile} tone={personTone(ids, profile.id)} />
            ))}
          </RowList>
          {shared.length > 0 && (
            <section className="flex flex-col gap-2">
              <h2 className="text-xl font-semibold">Được chia sẻ với bạn</h2>
              <RowList>
                {shared.map((profile) => (
                  <ProfileLink key={profile.id} profile={profile} tone={personTone(ids, profile.id)} />
                ))}
              </RowList>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
