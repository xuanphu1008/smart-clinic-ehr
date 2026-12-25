import { exportPrescription, isProfileId } from "@smart-clinic/shared";
import { requireRole } from "@/lib/auth";
import { renderPrescriptionPdf } from "@/lib/prescription-pdf";
import { createClient } from "@/lib/supabase/server";
import { textResponse } from "@/lib/text-response";

const FAILURES: Record<string, [string, number]> = {
  PRESCRIPTION_NOT_FOUND: ["Không tìm thấy đơn thuốc.", 404],
  PRESCRIPTION_NOT_ACTIVE: ["Đơn thuốc này đã bị hủy nên không mở được.", 409],
};

export async function prescriptionResponse(role: "patient" | "doctor", prescriptionId: string) {
  await requireRole(role);
  if (!isProfileId(prescriptionId)) return textResponse(...FAILURES.PRESCRIPTION_NOT_FOUND);
  const siteUrl = process.env.SITE_URL;
  if (!siteUrl) throw new Error("SITE_URL_MISSING");

  let data;
  try {
    data = await exportPrescription(await createClient(), prescriptionId);
  } catch (error) {
    const failure = FAILURES[(error as { message?: string }).message ?? ""];
    if (failure) return textResponse(...failure);
    throw error;
  }

  const { prescription_code: code, verify_token: token } = data.prescription;
  const pdf = await renderPrescriptionPdf(data, new URL(`/verify#${code}.${token}`, siteUrl).href);
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="don-thuoc-${code}.pdf"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
