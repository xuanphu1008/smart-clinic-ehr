import type { Metadata } from "next";
import { Suspense } from "react";
import { requireRole } from "@/lib/auth";
import { ProfileForm } from "../profile-form";

export const metadata: Metadata = {
  title: "Thêm hồ sơ – Smart Clinic",
};

export default function Page() {
  return (
    <Suspense fallback={<p>Đang tải…</p>}>
      <NewProfile />
    </Suspense>
  );
}

async function NewProfile() {
  await requireRole("patient");

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6">
      <h1 className="text-2xl font-semibold">Thêm hồ sơ</h1>
      <ProfileForm
        isSelf={false}
        cancelHref="/patient"
        initial={{
          fullName: "",
          dateOfBirth: "",
          gender: "",
          relationship: "",
          phone: "",
          insuranceNumber: "",
        }}
      />
    </div>
  );
}
