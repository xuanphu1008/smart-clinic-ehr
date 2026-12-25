"use client";

import { createContext, useCallback, useContext, useEffect, useId, useState } from "react";
import { LeaveGuard } from "./leave-guard";

const EncounterState = createContext({
  revision: 0,
  refreshSafety: () => {},
  unsaved: [] as string[],
  reportUnsaved: (() => {}) as (id: string, label: string | null) => void,
});

export const useEncounterState = () => useContext(EncounterState);

export function useReportUnsaved(label: string, unsaved: boolean) {
  const id = useId();
  const { reportUnsaved } = useEncounterState();

  useEffect(() => {
    if (!unsaved) return;
    reportUnsaved(id, label);
    return () => reportUnsaved(id, null);
  }, [id, label, unsaved, reportUnsaved]);
}

export function EncounterStateProvider({ children }: { children: React.ReactNode }) {
  const [revision, setRevision] = useState(0);
  const [forms, setForms] = useState<{ id: string; label: string }[]>([]);
  const reportUnsaved = useCallback((id: string, label: string | null) => {
    setForms((current) => {
      const others = current.filter((form) => form.id !== id);
      return label === null ? others : [...others, { id, label }];
    });
  }, []);

  return (
    <EncounterState
      value={{
        revision,
        refreshSafety: () => setRevision((value) => value + 1),
        unsaved: [...new Set(forms.map(({ label }) => label))],
        reportUnsaved,
      }}
    >
      {children}
      <LeaveGuard active={forms.length > 0} />
    </EncounterState>
  );
}
