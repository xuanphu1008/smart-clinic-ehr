import type { Metadata } from "next";
import { SharedProfileView } from "./shared-profile";

export const metadata: Metadata = {
  title: "Hồ sơ sức khỏe được chia sẻ – Smart Clinic",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function Page() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-10 sm:px-6">
      <h1 className="text-2xl font-semibold">Hồ sơ sức khỏe được chia sẻ</h1>
      <SharedProfileView />
    </main>
  );
}
