import {
  BLOOD_TYPE_LABELS,
  formatDecimal,
  sameName,
  SEVERITY_LABELS,
  type Allergy,
  type Condition,
  type ProfileHealth,
} from "@smart-clinic/shared";
import Link from "next/link";
import { useId } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Row } from "@/components/detail-row";
import { formatDate } from "@/lib/format";

const UNDECLARED = "Chưa khai báo";

const decimal = (value: number, unit: string) =>
  `${formatDecimal(value)} ${unit}`;

function Section({
  title,
  action,
  children,
}: {
  title: string;
  action?: { href: string; label: string; text: string };
  children: React.ReactNode;
}) {
  const titleId = useId();

  return (
    <Card role="region" aria-labelledby={titleId}>
      <CardHeader className="flex flex-row items-center justify-between gap-3">
        <CardTitle>
          <h2 id={titleId}>{title}</h2>
        </CardTitle>
        {action && (
          <Button asChild variant="outline" size="sm">
            <Link href={action.href} aria-label={action.label}>
              {action.text}
            </Link>
          </Button>
        )}
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

function Item({
  editHref,
  editLabel,
  isDoctor,
  children,
}: {
  editHref: string;
  editLabel: string;
  isDoctor: boolean;
  children: React.ReactNode;
}) {
  return (
    <li className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
      <div className="flex min-w-0 flex-col gap-1">{children}</div>
      {!isDoctor && editHref && (
        <Button asChild variant="outline" size="sm">
          <Link href={editHref} aria-label={editLabel}>
            Sửa
          </Link>
        </Button>
      )}
    </li>
  );
}

function AllergyItem({
  allergy,
  ingredientName,
  base,
}: {
  allergy: Allergy;
  ingredientName: string | undefined;
  base: string | null;
}) {
  return (
    <Item
      editHref={base ? `${base}/allergies/${allergy.id}` : ""}
      editLabel={`Sửa dị ứng ${allergy.allergenText}`}
      isDoctor={allergy.source === "DOCTOR"}
    >
      <span className="[overflow-wrap:anywhere]">{allergy.allergenText}</span>
      <div className="flex flex-wrap gap-1">
        {allergy.severity && (
          <Badge variant={allergy.severity === "SEVERE" ? "warning" : "neutral"}>
            {SEVERITY_LABELS[allergy.severity]}
          </Badge>
        )}
        {ingredientName !== undefined &&
          !sameName(ingredientName, allergy.allergenText) && (
          <Badge
            variant="neutral"
            className="whitespace-normal text-left [overflow-wrap:anywhere]"
          >
            Hoạt chất: {ingredientName}
          </Badge>
        )}
        {allergy.ingredientId === null && (
          <Badge variant="neutral">Chưa đối chiếu được</Badge>
        )}
        {allergy.source === "DOCTOR" && <Badge variant="neutral">Bác sĩ ghi</Badge>}
      </div>
      {allergy.reaction && (
        <span className="text-muted-foreground [overflow-wrap:anywhere]">
          {allergy.reaction}
        </span>
      )}
    </Item>
  );
}

function ConditionItem({
  condition,
  base,
}: {
  condition: Condition;
  base: string | null;
}) {
  return (
    <Item
      editHref={base ? `${base}/conditions/${condition.id}` : ""}
      editLabel={`Sửa bệnh nền ${condition.conditionText}`}
      isDoctor={condition.source === "DOCTOR"}
    >
      <span className="[overflow-wrap:anywhere]">{condition.conditionText}</span>
      <div className="flex flex-wrap gap-1">
        {condition.onsetDate && (
          <Badge variant="neutral">
            Khởi phát {formatDate(condition.onsetDate)}
          </Badge>
        )}
        {condition.source === "DOCTOR" && <Badge variant="neutral">Bác sĩ ghi</Badge>}
      </div>
    </Item>
  );
}

export function HealthSections({
  health,
  ingredientNames,
  profileId,
  canEdit,
  children,
}: {
  health: ProfileHealth;
  ingredientNames: Record<string, string>;
  profileId: string;
  canEdit: boolean;
  children: React.ReactNode;
}) {
  const base = canEdit ? `/patient/profiles/${profileId}` : null;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-start">
      <div className="flex min-w-0 flex-col gap-6">
        <Section
          title="Dị ứng"
          action={
            base
              ? { href: `${base}/allergies/new`, label: "Thêm dị ứng", text: "Thêm" }
              : undefined
          }
        >
          {health.allergies.length === 0 ? (
            <p>Chưa khai báo. Không có nghĩa là không dị ứng.</p>
          ) : (
            <ul className="flex flex-col divide-y">
              {health.allergies.map((allergy) => (
                <AllergyItem
                  key={allergy.id}
                  allergy={allergy}
                  ingredientName={
                    allergy.ingredientId ? ingredientNames[allergy.ingredientId] : undefined
                  }
                  base={base}
                />
              ))}
            </ul>
          )}
        </Section>
        <Section
          title="Bệnh nền"
          action={
            base
              ? { href: `${base}/conditions/new`, label: "Thêm bệnh nền", text: "Thêm" }
              : undefined
          }
        >
          {health.conditions.length === 0 ? (
            <p>Chưa khai báo.</p>
          ) : (
            <ul className="flex flex-col divide-y">
              {health.conditions.map((condition) => (
                <ConditionItem key={condition.id} condition={condition} base={base} />
              ))}
            </ul>
          )}
        </Section>
      </div>
      <div className="flex min-w-0 flex-col gap-6">
        <Section
          title="Chỉ số"
          action={
            base
              ? { href: `${base}/health`, label: "Sửa chỉ số", text: "Sửa" }
              : undefined
          }
        >
          <dl className="flex flex-col divide-y *:py-2 *:first:pt-0 *:last:pb-0">
            <Row label="Nhóm máu" value={BLOOD_TYPE_LABELS[health.bloodType]} />
            <Row
              label="Chiều cao"
              value={health.heightCm === null ? UNDECLARED : decimal(health.heightCm, "cm")}
            />
            <Row
              label="Cân nặng"
              value={health.weightKg === null ? UNDECLARED : decimal(health.weightKg, "kg")}
            />
          </dl>
        </Section>
        {children}
      </div>
    </div>
  );
}
