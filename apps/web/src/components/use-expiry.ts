import { useEffect, useEffectEvent } from "react";

export function useExpiry(expiresAt: string | null, onExpire: () => void) {
  const expire = useEffectEvent(onExpire);

  useEffect(() => {
    if (!expiresAt) return;
    const at = Date.parse(expiresAt);
    let timer: ReturnType<typeof setTimeout> | undefined;

    const check = () => {
      clearTimeout(timer);
      const left = at - Date.now();
      if (left <= 0) expire();
      else timer = setTimeout(check, left);
    };

    check();
    document.addEventListener("visibilitychange", check);
    window.addEventListener("pageshow", check);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("pageshow", check);
    };
  }, [expiresAt]);
}
