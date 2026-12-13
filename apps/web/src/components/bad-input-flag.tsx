"use client";

import { useEffect, useRef } from "react";

const EVENTS = ["input", "change", "keyup", "blur"] as const;

export function BadInputFlag({ name }: { name: string }) {
  const flag = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const target = flag.current?.form?.elements.namedItem(name);
    if (!(target instanceof HTMLInputElement)) return;
    const sync = () => {
      if (flag.current) flag.current.value = target.validity.badInput ? "1" : "";
    };
    for (const event of EVENTS) target.addEventListener(event, sync);
    return () => {
      for (const event of EVENTS) target.removeEventListener(event, sync);
    };
  }, [name]);

  return <input ref={flag} type="hidden" name={`badInput:${name}`} defaultValue="" />;
}
