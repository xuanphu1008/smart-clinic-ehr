import { fetchDoctors, fetchReceptionAppointments, todayInVietnam } from "@smart-clinic/shared";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/page-skeleton";
import { RefreshEvery } from "@/components/refresh-every";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Màn hình phòng chờ – Smart Clinic",
};

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <WaitingRoomPage />
    </Suspense>
  );
}

type RoomBoard = {
  doctorFullName: string;
  roomNumber: string | null;
  calling: number | null;
  next: number[];
};

async function WaitingRoomPage() {
  await requireRole("receptionist");
  const supabase = await createClient();
  const [appointments, doctors] = await Promise.all([
    fetchReceptionAppointments(supabase, todayInVietnam()),
    fetchDoctors(supabase),
  ]);

  const roomByDoctorId = new Map(doctors.map((doctor) => [doctor.id, doctor.roomNumber]));
  const boards = new Map<string, RoomBoard>();
  for (const appointment of appointments) {
    if (appointment.status !== "IN_CONSULTATION" && appointment.status !== "CHECKED_IN") continue;
    const board = boards.get(appointment.doctorId) ?? {
      doctorFullName: appointment.doctorFullName,
      roomNumber: roomByDoctorId.get(appointment.doctorId) ?? null,
      calling: null,
      next: [],
    };
    if (appointment.status === "IN_CONSULTATION") {
      board.calling = appointment.queueNumber;
    } else if (appointment.queueNumber !== null) {
      board.next.push(appointment.queueNumber);
    }
    boards.set(appointment.doctorId, board);
  }
  for (const board of boards.values()) board.next.sort((a, b) => a - b);
  const sorted = [...boards].sort(
    ([idA, a], [idB, b]) =>
      (a.roomNumber ?? "").localeCompare(b.roomNumber ?? "", "vi", { numeric: true }) ||
      a.doctorFullName.localeCompare(b.doctorFullName, "vi") ||
      idA.localeCompare(idB),
  );

  return (
    <div className="flex flex-col gap-8">
      <RefreshEvery seconds={5} />
      <Link href="/reception" className="inline-flex min-h-10 items-center self-end text-sm text-muted-foreground">
        Điều phối
      </Link>
      <h1 className="text-center text-title">Màn hình phòng chờ</h1>
      {sorted.length === 0 ? (
        <p className="flex min-h-[50dvh] items-center justify-center text-center text-title text-muted-foreground">
          Hôm nay chưa có lịch hẹn nào.
        </p>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(26rem,100%),1fr))] gap-6">
          {sorted.map(([doctorId, board]) => (
            <RoomCard key={doctorId} board={board} />
          ))}
        </div>
      )}
    </div>
  );
}

function RoomCard({ board }: { board: RoomBoard }) {
  const calling = board.calling !== null;
  const muted = calling ? "text-deep-muted" : "text-muted-foreground";

  return (
    <div
      className={`@container flex flex-col items-center gap-3 rounded-2xl p-6 text-center [overflow-wrap:anywhere] ${
        calling ? "bg-deep text-deep-foreground" : "border bg-card"
      }`}
    >
      {board.roomNumber && <p className="text-title">Phòng {board.roomNumber}</p>}
      <p className={`text-xl ${muted}`}>{board.doctorFullName}</p>
      <p className={muted}>Đang gọi</p>
      <p className={`text-board tabular-nums ${calling ? "text-mint" : "text-muted-foreground"}`}>
        {board.calling ?? "—"}
      </p>
      {board.next.length > 0 && <p className={`text-title ${muted}`}>Tiếp theo: {board.next.join(", ")}</p>}
    </div>
  );
}
