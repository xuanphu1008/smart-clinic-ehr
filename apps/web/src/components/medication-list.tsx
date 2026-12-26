import { medicationSummary, type SharedProfile } from "@smart-clinic/shared";

type Medication = SharedProfile["medications"][number] & { doctor_name?: string | null };

export function MedicationList({ medications }: { medications: Medication[] }) {
  return (
    <ul className="flex flex-col divide-y">
      {medications.map((item, index) => (
        <li key={index} className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0">
          <span className="font-medium [overflow-wrap:anywhere]">{item.drug_name}</span>
          <span className="text-sm text-muted-foreground [overflow-wrap:anywhere]">
            {medicationSummary(item)}
          </span>
        </li>
      ))}
    </ul>
  );
}
