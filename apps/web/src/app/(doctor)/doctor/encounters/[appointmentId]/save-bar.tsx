"use client";

import { useState } from "react";
import { SubmitButton } from "@/components/submit-button";
import type { SaveState } from "./actions";
import { useReportUnsaved } from "./encounter-state";

export function useUnsaved<V>(state: SaveState<V>) {
  const [editedOn, setEditedOn] = useState<SaveState<V> | null>(null);
  return { unsaved: editedOn === state || state.message !== "", markEdited: () => setEditedOn(state) };
}

export function SaveBar({ label, unsaved, saved }: { label: string; unsaved: boolean; saved: boolean }) {
  useReportUnsaved(label, unsaved);

  return (
    <div className="flex flex-wrap items-center gap-3">
      <SubmitButton variant="secondary">{label}</SubmitButton>
      <p role="status" className={unsaved ? "text-sm text-warning" : "text-sm text-muted-foreground"}>
        {unsaved ? "Có thay đổi chưa lưu." : saved ? "Đã lưu." : ""}
      </p>
    </div>
  );
}
