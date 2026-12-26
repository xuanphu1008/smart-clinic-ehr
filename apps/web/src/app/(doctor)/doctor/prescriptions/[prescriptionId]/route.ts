import { prescriptionResponse } from "@/lib/prescription-response";

export async function GET(
  _request: Request,
  { params }: RouteContext<"/doctor/prescriptions/[prescriptionId]">,
) {
  return prescriptionResponse("doctor", (await params).prescriptionId);
}
