import { fetchProfile, fetchRecentlyLinkedProfiles, type LinkedProfile, RELATIONSHIP_LABELS } from "@smart-clinic/shared";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/page-skeleton";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { LinkForm } from "./link-form";

export const metadata: Metadata = {
  title: "Gắn hồ sơ vào tài khoản – Smart Clinic",
};

export default function Page({ searchParams }: PageProps<"/reception/link">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ReceptionLinkPage searchParams={searchParams} />
    </Suspense>
  );
}

function outcome({ fullName, accountName, relationship }: LinkedProfile, asked: string): string {
  if (relationship === "self") return `Đã gắn hồ sơ ${fullName} làm hồ sơ “Bản thân” của tài khoản.`;
  if (asked === "self") {
    return `Tài khoản ${accountName} đã có dữ liệu ở hồ sơ “Bản thân”, nên hồ sơ ${fullName} được gắn với quan hệ “Khác”. Tài khoản này giờ có hai hồ sơ của cùng một người: dị ứng ghi ở hồ sơ này không hiện khi khám bằng hồ sơ kia.`;
  }
  return `Đã gắn hồ sơ ${fullName} vào tài khoản ${accountName} với quan hệ “${RELATIONSHIP_LABELS[relationship]}”.`;
}

async function ReceptionLinkPage({ searchParams }: { searchParams: PageProps<"/reception/link">["searchParams"] }) {
  await requireRole("receptionist");
  const params = await searchParams;
  const profileId = typeof params.profile === "string" ? params.profile : "";
  const asked = typeof params.asked === "string" ? params.asked : "";
  const supabase = await createClient();
  const profile = await fetchProfile(supabase, "", profileId);
  const linked =
    asked && profile && !profile.isWalkIn
      ? (await fetchRecentlyLinkedProfiles(supabase)).find(({ id }) => id === profile.id)
      : undefined;

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <h1 className="text-title">Gắn hồ sơ vào tài khoản</h1>
      {profile?.isWalkIn ? (
        <LinkForm walkIn={profile} />
      ) : linked ? (
        <p role="status" className="rounded-lg bg-secondary p-3 text-secondary-foreground [overflow-wrap:anywhere]">
          {outcome(linked, asked)}
        </p>
      ) : (
        <p role="alert">
          {profile ? "Hồ sơ này đã thuộc một tài khoản nên không gắn được." : "Không tìm thấy hồ sơ vãng lai này."}
        </p>
      )}
      <Link href="/reception/book" className="text-sm underline">
        Về trang đặt lịch hộ
      </Link>
    </div>
  );
}
