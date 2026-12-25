import type { Prescription } from "@smart-clinic/shared";
import { Button } from "@/components/ui/button";

export function PrescriptionPdfLink({
  portal,
  prescription,
}: {
  portal: "patient" | "doctor";
  prescription: Pick<Prescription, "id" | "prescription_code">;
}) {
  return (
    <Button asChild variant={portal === "patient" ? "default" : "outline"} className="w-fit">
      <a
        href={`/${portal}/prescriptions/${prescription.id}`}
        target="_blank"
        rel="noreferrer"
        aria-label={`Mở đơn thuốc ${prescription.prescription_code} dạng PDF (tab mới)`}
      >
        Mở đơn thuốc (PDF)
      </a>
    </Button>
  );
}
