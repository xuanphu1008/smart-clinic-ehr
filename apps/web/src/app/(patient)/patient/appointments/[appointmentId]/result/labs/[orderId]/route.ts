import { fetchVisitResult, signLabFileUrl } from "@smart-clinic/shared";
import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { textResponse } from "@/lib/text-response";

export async function GET(
  _request: Request,
  { params }: RouteContext<"/patient/appointments/[appointmentId]/result/labs/[orderId]">,
) {
  const { appointmentId, orderId } = await params;
  await requireRole("patient");
  const supabase = await createClient();
  const visit = await fetchVisitResult(supabase, appointmentId);
  const path = visit?.lab_orders.find(({ id }) => id === orderId)?.attachment_path;
  const url = path && (await signLabFileUrl(supabase, path));
  return url ? NextResponse.redirect(url) : textResponse("Không tìm thấy tệp kết quả.", 404);
}
