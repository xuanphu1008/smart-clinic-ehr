import { fetchDoctorQueue, fetchMyDoctor, todayInVietnam, type DoctorQueueEntry } from "@smart-clinic/shared";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/page-skeleton";
import { RefreshEvery } from "@/components/refresh-every";
import { RowItem, RowList } from "@/components/row-list";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/lib/auth";
import { formatDate, formatTime } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import { CallBackButton, CallPatientButton, SendToTestingButton } from "./queue-actions";

export const metadata: Metadata = {
  title: "Cổng bác sĩ – Smart Clinic",
};

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <DoctorPage />
    </Suspense>
  );
}

function OpenEncounterLink({
  entry,
  label = "Mở ca khám",
  ...props
}: { entry: DoctorQueueEntry; label?: string } & Pick<React.ComponentProps<typeof Button>, "variant" | "size">) {
  return (
    <Button asChild {...props}>
      <Link href={`/doctor/encounters/${entry.id}`} aria-label={`${label} ${entry.profileFullName ?? entry.bookingCode}`}>
        {label}
      </Link>
    </Button>
  );
}

function ConsultationBlock({ entry }: { entry: DoctorQueueEntry }) {
  return (
    <div className="flex flex-col gap-4 rounded-2xl bg-deep p-6 text-deep-foreground [overflow-wrap:anywhere]">
      <div className="flex flex-col gap-1">
        <p className="text-sm text-deep-muted">Đang khám</p>
        {entry.queueNumber !== null && <p className="text-number text-mint">Số {entry.queueNumber}</p>}
        <p className="text-title">{entry.profileFullName ?? entry.bookingCode}</p>
        <p className="text-deep-muted">
          {formatTime(entry.slotStartTime)}
          {entry.profileFullName !== null && ` · ${entry.bookingCode}`}
        </p>
      </div>
      {entry.symptomsNote && (
        <div>
          <p className="text-sm text-deep-muted">Triệu chứng</p>
          <p className="text-base">{entry.symptomsNote}</p>
        </div>
      )}
      <div className="flex flex-wrap gap-3">
        <OpenEncounterLink entry={entry} variant="mint" />
        <SendToTestingButton appointmentId={entry.id} />
      </div>
    </div>
  );
}

function QueueRow({ entry, callVariant }: { entry: DoctorQueueEntry; callVariant?: "default" | "outline" }) {
  return (
    <RowItem className="justify-start">
      <span className="w-8 shrink-0 font-semibold tabular-nums">
        {entry.queueNumber !== null ? (
          <>
            <span className="sr-only">Số </span>
            {entry.queueNumber}
          </>
        ) : (
          <span aria-hidden>–</span>
        )}
      </span>
      <span className="w-12 shrink-0 tabular-nums">{formatTime(entry.slotStartTime)}</span>
      <span className="min-w-0 flex-1 basis-40 [overflow-wrap:anywhere]">
        <span className="block font-medium">{entry.profileFullName ?? entry.bookingCode}</span>
        {entry.profileFullName !== null && (
          <span className="block text-sm text-muted-foreground">{entry.bookingCode}</span>
        )}
        {entry.symptomsNote && <span className="block text-sm text-muted-foreground">{entry.symptomsNote}</span>}
      </span>
      {entry.status === "CHECKED_IN" && <CallPatientButton appointmentId={entry.id} variant={callVariant} />}
      {entry.status === "TESTING" && (
        <>
          <OpenEncounterLink entry={entry} variant="outline" size="sm" />
          <CallBackButton appointmentId={entry.id} />
        </>
      )}
      {entry.status === "COMPLETED" && <OpenEncounterLink entry={entry} label="Xem bệnh án" variant="outline" size="sm" />}
    </RowItem>
  );
}

async function DoctorPage() {
  const user = await requireRole("doctor");
  const supabase = await createClient();
  const doctor = await fetchMyDoctor(supabase, user.id);

  if (!doctor) {
    return (
      <div className="flex flex-col gap-6">
        <h1 className="text-title">Cổng bác sĩ</h1>
        <p className="text-sm text-muted-foreground">
          Tài khoản này chưa có hồ sơ bác sĩ. Vui lòng liên hệ quản trị viên để được lập hồ sơ và ca làm việc.
        </p>
      </div>
    );
  }

  const today = todayInVietnam();
  const entries = await fetchDoctorQueue(supabase, doctor.id, today);
  const queue = entries.filter((entry) => entry.appointmentDate === today);
  const earlier = entries.filter((entry) => entry.appointmentDate < today);
  const unsigned = earlier.filter((entry) => entry.status !== "COMPLETED");
  const justSigned = earlier.filter((entry) => entry.status === "COMPLETED");
  const consulting = queue.filter((entry) => entry.status === "IN_CONSULTATION");
  const waiting = queue.filter((entry) => entry.status === "CHECKED_IN");
  const testing = queue.filter((entry) => entry.status === "TESTING");
  const done = queue.filter((entry) => entry.status === "COMPLETED");

  return (
    <div className="flex flex-col gap-6">
      <RefreshEvery seconds={5} />
      <h1 className="text-title [overflow-wrap:anywhere]">Hàng đợi hôm nay — {doctor.fullName}</h1>
      {queue.length === 0 ? (
        <p className="text-sm text-muted-foreground">Hôm nay chưa có lịch hẹn nào.</p>
      ) : (
        <>
          {consulting.map((entry) => (
            <ConsultationBlock key={entry.id} entry={entry} />
          ))}
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] lg:items-start">
            <section className="flex flex-col gap-2">
              <div className="flex items-baseline gap-3">
                <h2 className="text-xl font-semibold">Chờ khám</h2>
                <span className="text-sm text-muted-foreground">{waiting.length} người</span>
              </div>
              {waiting.length === 0 && <p className="text-sm text-muted-foreground">Không có người chờ.</p>}
              <RowList>
                {waiting.map((entry, index) => (
                  <QueueRow
                    key={entry.id}
                    entry={entry}
                    callVariant={index === 0 && consulting.length === 0 ? "default" : "outline"}
                  />
                ))}
              </RowList>
            </section>
            <div className="flex flex-col gap-8">
              <QueueSection title="Xét nghiệm" entries={testing} />
              <QueueSection title="Đã xong" entries={done} />
            </div>
          </div>
        </>
      )}
      <EarlierSection title="Ca chưa ký của ngày trước" entries={unsigned} />
      <EarlierSection title="Ca của ngày trước, ký trong 24 giờ qua" entries={justSigned} />
    </div>
  );
}

function EarlierSection({ title, entries }: { title: string; entries: DoctorQueueEntry[] }) {
  if (entries.length === 0) return null;

  return (
    <section aria-label={title} className="flex flex-col gap-2">
      <h2 className="text-xl font-semibold">{title}</h2>
      <RowList>
        {entries.map((entry) => (
          <RowItem key={entry.id}>
            <span className="min-w-0 flex-1 basis-40 [overflow-wrap:anywhere]">
              <span className="block font-medium">{entry.profileFullName ?? entry.bookingCode}</span>
              <span className="block text-sm text-muted-foreground">
                {formatTime(entry.slotStartTime)} ngày {formatDate(entry.appointmentDate)}
                {entry.profileFullName !== null && ` · ${entry.bookingCode}`}
              </span>
            </span>
            <StatusBadge status={entry.status} />
            <OpenEncounterLink
              entry={entry}
              label={entry.status === "COMPLETED" ? "Xem bệnh án" : undefined}
              variant="outline"
              size="sm"
            />
          </RowItem>
        ))}
      </RowList>
    </section>
  );
}

function QueueSection({ title, entries }: { title: string; entries: DoctorQueueEntry[] }) {
  if (entries.length === 0) return null;

  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-xl font-semibold">{title}</h2>
      <RowList>
        {entries.map((entry) => (
          <QueueRow key={entry.id} entry={entry} />
        ))}
      </RowList>
    </section>
  );
}
