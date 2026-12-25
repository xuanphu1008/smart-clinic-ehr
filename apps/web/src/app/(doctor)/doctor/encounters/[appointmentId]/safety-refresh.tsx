"use client";

import { createContext, useContext, useState } from "react";

const SafetyRefresh = createContext({ revision: 0, refreshSafety: () => {} });

export const useSafetyRefresh = () => useContext(SafetyRefresh);

export function SafetyRefreshProvider({ children }: { children: React.ReactNode }) {
  const [revision, setRevision] = useState(0);

  return (
    <SafetyRefresh value={{ revision, refreshSafety: () => setRevision((value) => value + 1) }}>
      {children}
    </SafetyRefresh>
  );
}
