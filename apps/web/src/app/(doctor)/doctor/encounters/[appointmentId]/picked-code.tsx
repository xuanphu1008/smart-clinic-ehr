"use client";

import type { Icd10Code, Icd10Match } from "@smart-clinic/shared";
import { Button } from "@/components/ui/button";

export function PickedCode({
  name,
  code,
  onRemove,
}: {
  name: string;
  code: Icd10Code;
  onRemove: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg bg-muted py-1 pr-1 pl-3">
      <input type="hidden" name={name} value={code.code} />
      <span className="min-w-0 [overflow-wrap:anywhere]">{codeLabel(code)}</span>
      <Button type="button" variant="ghost" size="sm" aria-label={`Bỏ ${code.code}`} onClick={onRemove}>
        Bỏ
      </Button>
    </div>
  );
}

export const codeLabel = ({ code, name_vi }: Icd10Code) => `${code} – ${name_vi}`;

export const describeCode = (match: Icd10Match, blocked?: string) => ({
  key: match.code,
  label: codeLabel(match),
  blocked,
});
