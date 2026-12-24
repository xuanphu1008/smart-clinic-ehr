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

  return (
    <div className="flex flex-col gap-8 p-8">
      <RefreshEvery seconds={5} />
      <Link href="/reception" className="inline-flex min-h-10 items-center self-end text-sm text-muted-foreground">
        Điều phối
      </Link>
      <h1 className="text-center text-title">Màn hình phòng chờ</h1>
      {boards.size === 0 ? (
        <p className="text-center text-xl text-muted-foreground">Hôm nay chưa có lịch hẹn nào.</p>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[...boards.values()].map((board) => (
            <RoomCard key={board.doctorFullName} board={board} />
          ))}
        </div>
      )}
    </div>
  );
}

function RoomCard({ board }: { board: RoomBoard }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border-2 bg-card p-6 text-center">
      <p className="text-title">{board.doctorFullName}</p>
      {board.roomNumber && <p className="text-xl text-muted-foreground">Phòng {board.roomNumber}</p>}
      <p className="text-7xl font-semibold tabular-nums">{board.calling ?? "—"}</p>
      {board.next.length > 0 && (
        <p className="text-xl text-muted-foreground">Tiếp theo: {board.next.join(", ")}</p>
      )}
    </div>
  );
}
