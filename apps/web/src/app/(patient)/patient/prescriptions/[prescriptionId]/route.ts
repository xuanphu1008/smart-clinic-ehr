import { prescriptionResponse } from "@/lib/prescription-response";

export async function GET(
  _request: Request,
  { params }: RouteContext<"/patient/prescriptions/[prescriptionId]">,
) {
  return prescriptionResponse("patient", (await params).prescriptionId);
}
