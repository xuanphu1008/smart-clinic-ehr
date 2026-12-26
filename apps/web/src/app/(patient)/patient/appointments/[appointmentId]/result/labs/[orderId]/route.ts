import { openLabFile } from "@smart-clinic/shared";
import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { textResponse } from "@/lib/text-response";

export async function GET(
  _request: Request,
  { params }: RouteContext<"/patient/appointments/[appointmentId]/result/labs/[orderId]">,
) {
  const { orderId } = await params;
  await requireRole("patient");
  const url = await openLabFile(await createClient(), orderId);
  return url ? NextResponse.redirect(url) : textResponse("Không tìm thấy tệp kết quả.", 404);
}
