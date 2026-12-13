"use client";

import { useRouter } from "next/navigation";
import { Fragment } from "react";

export function FreshOnVisit({ children }: { children: React.ReactNode }) {
  const { bfcacheId } = useRouter();

  return <Fragment key={bfcacheId}>{children}</Fragment>;
}
