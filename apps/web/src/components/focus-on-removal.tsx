"use client";

import { useEffect, useEffectEvent, useRef } from "react";

const split = (key: string) => (key ? key.split(",") : []);

export function useFocusOnRemoval(ids: string[], focus: () => void) {
  const key = ids.join(",");
  const previous = useRef(key);
  const onRemoved = useEffectEvent(focus);

  useEffect(() => {
    const current = new Set(split(key));
    if (split(previous.current).some((id) => !current.has(id))) onRemoved();
    previous.current = key;
  }, [key]);
}

export function RemovalHeading({
  ids,
  className,
  children,
}: {
  ids: string[];
  className?: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLHeadingElement>(null);
  useFocusOnRemoval(ids, () => ref.current?.focus());

  return (
    <h2 ref={ref} tabIndex={-1} className={className}>
      {children}
    </h2>
  );
}
