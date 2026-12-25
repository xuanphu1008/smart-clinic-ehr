import { type PrescriptionSafety, WARNING_SEVERITY_LABELS } from "@smart-clinic/shared";
import { TriangleAlertIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

type Warning = PrescriptionSafety["warnings"][number];
type Notice = PrescriptionSafety["notices"][number];

const TITLES: Record<Warning["type"], string> = {
  DUPLICATE_INGREDIENT: "Trùng hoạt chất",
  INTERACTION: "Tương tác thuốc",
  ALLERGY: "Dị ứng",
  ALLERGY_CLASS: "Cùng nhóm với chất gây dị ứng",
  CONDITION: "Thận trọng với bệnh",
};
const TONES = { HIGH: "destructive", MODERATE: "warning", LOW: "neutral" } as const;

export const hasHighWarning = (safety: PrescriptionSafety | null | undefined) =>
  safety?.warnings.some(({ severity }) => severity === "HIGH") ?? false;

function describeWarning({ type, drug_names: drugs, ingredients, existing, subject }: Warning) {
  const names = drugs.map((name, index) => (existing && index > 0 ? `${name} (đang dùng theo đơn khác)` : name));
  const list = ingredients.join(", ");
  switch (type) {
    case "DUPLICATE_INGREDIENT":
      return `${names.join(" và ")} cùng có ${list}.`;
    case "INTERACTION":
      return `${names.join(" và ")}: ${ingredients.join(" với ")}.`;
    case "ALLERGY":
      return `${names[0]} có ${list}. Người bệnh dị ứng "${subject}".`;
    case "ALLERGY_CLASS":
      return `${names[0]} có ${list}, cùng nhóm thuốc với dị ứng "${subject}".`;
    case "CONDITION":
      return `${names[0]} có ${list}. Người bệnh có "${subject}".`;
  }
}

function describeNotice(notice: Notice) {
  switch (notice.type) {
    case "ALLERGY_TEXT_ONLY":
      return `Chưa đối chiếu được dị ứng "${notice.subject}" vì không gắn với hoạt chất nào.`;
    case "CONDITION_TEXT_ONLY":
      return `Chưa đối chiếu được bệnh nền "${notice.subject}" vì chưa có mã bệnh.`;
    case "NO_INTERACTION_DATA":
      return `Chưa có dữ liệu tương tác, không có nghĩa là an toàn: ${notice.ingredients
        .map((pair) => pair.join(" với "))
        .join("; ")}.`;
    case "EXTERNAL_DRUG_UNKNOWN":
      return `Chưa đối chiếu được "${notice.drug_name_raw}" trong đơn khác của người bệnh vì không có trong danh mục.`;
    case "DRUG_WITHOUT_INGREDIENTS":
      return `Chưa đối chiếu được ${notice.drug_name} vì danh mục chưa ghi hoạt chất.`;
  }
}

function WarningItem({ warning }: { warning: Warning }) {
  const { severity, mechanism, management, source } = warning;
  const high = severity === "HIGH";

  return (
    <li
      className={
        high
          ? "flex flex-col gap-1 rounded-lg border-2 border-destructive p-3"
          : "flex flex-col gap-1 rounded-lg border border-border p-3"
      }
    >
      <div className="flex flex-wrap items-center gap-2">
        {high && <TriangleAlertIcon className="size-5 shrink-0 text-destructive" aria-hidden />}
        <Badge variant={TONES[severity]}>{WARNING_SEVERITY_LABELS[severity]}</Badge>
        <span className="font-semibold">{TITLES[warning.type]}</span>
      </div>
      <p className="[overflow-wrap:anywhere]">{describeWarning(warning)}</p>
      {mechanism && <p className="[overflow-wrap:anywhere]">{mechanism}</p>}
      {management && <p className="[overflow-wrap:anywhere]">Xử trí: {management}</p>}
      {source && <p className="text-sm text-muted-foreground [overflow-wrap:anywhere]">Nguồn: {source}</p>}
    </li>
  );
}

export function SafetyReport({
  safety,
  checking,
  onRetry,
}: {
  safety: PrescriptionSafety | null;
  checking: boolean;
  onRetry: () => void;
}) {
  const highCount = safety?.warnings.filter(({ severity }) => severity === "HIGH").length ?? 0;
  let summary = "Chưa kiểm tra được cảnh báo. Không có nghĩa là đơn an toàn.";
  if (checking) summary = "Đang kiểm tra an toàn thuốc…";
  else if (safety?.warnings.length === 0) summary = "Không thấy cảnh báo nào trong dữ liệu hiện có.";
  else if (safety) {
    summary = `Có ${safety.warnings.length} cảnh báo${highCount > 0 ? `, trong đó ${highCount} mức cao` : ""}.`;
  }

  return (
    <section aria-label="Cảnh báo an toàn thuốc" className="flex flex-col gap-3">
      <h3 className="font-semibold">Cảnh báo an toàn thuốc</h3>
      <p role="status" className={highCount > 0 || (!checking && !safety) ? "font-semibold text-destructive" : undefined}>
        {summary}
      </p>
      {!checking && !safety && (
        <Button type="button" variant="outline" size="sm" className="w-fit" onClick={onRetry}>
          Kiểm tra lại
        </Button>
      )}
      {safety && safety.warnings.length > 0 && (
        <ul className="flex flex-col gap-3">
          {safety.warnings.map((warning, index) => (
            <WarningItem key={index} warning={warning} />
          ))}
        </ul>
      )}
      {safety && safety.notices.length > 0 && (
        <div className="flex flex-col gap-1 text-sm text-muted-foreground [overflow-wrap:anywhere]">
          {safety.notices.map((notice, index) => (
            <p key={index}>{describeNotice(notice)}</p>
          ))}
        </div>
      )}
    </section>
  );
}
