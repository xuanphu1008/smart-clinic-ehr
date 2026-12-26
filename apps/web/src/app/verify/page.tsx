import type { Metadata } from "next";
import { PrescriptionLookupView } from "./prescription-lookup";

export const metadata: Metadata = {
  title: "Kiểm tra đơn thuốc – Smart Clinic",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function Page() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-8 sm:px-6">
      <h1 className="text-title">Kiểm tra đơn thuốc</h1>
      <PrescriptionLookupView />
    </main>
  );
}
