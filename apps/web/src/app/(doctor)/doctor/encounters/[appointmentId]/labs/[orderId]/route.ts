import { fetchEncounter, signLabFileUrl } from "@smart-clinic/shared";
import { NextResponse } from "next/server";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export async function GET(
  _request: Request,
  { params }: RouteContext<"/doctor/encounters/[appointmentId]/labs/[orderId]">,
) {
  const { appointmentId, orderId } = await params;
  await requireRole("doctor");
  const supabase = await createClient();
  const encounter = await fetchEncounter(supabase, appointmentId);
  const path = encounter?.lab_orders.find(({ id }) => id === orderId)?.attachment_path;
  const url = path && (await signLabFileUrl(supabase, path));
  if (!url) {
    return new Response("Không tìm thấy tệp kết quả.", {
      status: 404,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
  return NextResponse.redirect(url);
}
