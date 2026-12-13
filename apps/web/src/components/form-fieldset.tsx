"use client";

import { useEffect, useRef } from "react";
import { useFormStatus } from "react-dom";

export function FormFieldset({
  state,
  children,
}: {
  state: unknown;
  children: React.ReactNode;
}) {
  const { pending } = useFormStatus();
  const ref = useRef<HTMLFieldSetElement>(null);
  const initial = useRef(state);

  useEffect(() => {
    if (pending || state === initial.current) return;
    const invalid = ref.current?.querySelector<HTMLElement>(
      '[aria-invalid="true"]',
    );
    if (invalid) {
      invalid.focus();
      return;
    }
    const alert = ref.current
      ?.closest("form")
      ?.querySelector<HTMLElement>('[role="alert"]');
    if (alert?.textContent) {
      alert.tabIndex = -1;
      alert.focus();
    }
  }, [pending, state]);

  return (
    <fieldset
      ref={ref}
      disabled={pending}
      className="m-0 flex min-w-0 flex-col gap-4 border-0 p-0"
    >
      {children}
    </fieldset>
  );
}
