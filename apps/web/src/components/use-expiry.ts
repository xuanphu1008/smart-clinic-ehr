import { useEffect, useEffectEvent } from "react";

export type Countdown = { seconds: number };

export function useExpiry(countdown: Countdown | null, onExpire: () => void) {
  const expire = useEffectEvent(onExpire);

  useEffect(() => {
    if (!countdown) return;
    const deadline = Date.now() + countdown.seconds * 1000;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const check = () => {
      clearTimeout(timer);
      const left = deadline - Date.now();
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
  }, [countdown]);
}
