"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { PageSkeleton } from "@/components/page-skeleton";
import { Button } from "@/components/ui/button";

type Failure = "INVALID" | "RATE_LIMITED" | "UNAVAILABLE";
type Result = { status: "OK" } | { status: Failure };

type Props<R extends Result> = {
  isValid: (hash: string) => boolean;
  lookup: (hash: string) => Promise<R>;
  invalidMessage: string;
  intro: string;
  buttonLabel: string;
  children: (result: Extract<R, { status: "OK" }>, invalidate: () => void) => React.ReactNode;
};

const subscribe = (onChange: () => void) => {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
};
const readHash = () => window.location.hash.slice(1);
const beforeHydration = () => null;

export function HashLookup<R extends Result>(props: Props<R>) {
  const hash = useSyncExternalStore(subscribe, readHash, beforeHydration);

  if (hash === null) return <PageSkeleton />;
  return <Viewer key={hash} hash={hash} {...props} />;
}

function Viewer<R extends Result>({
  hash,
  isValid,
  lookup,
  invalidMessage,
  intro,
  buttonLabel,
  children,
}: Props<R> & { hash: string }) {
  const [result, setResult] = useState<R | { status: Failure } | null>(null);
  const [pending, setPending] = useState(false);
  const busy = useRef(false);
  const messageRef = useRef<HTMLParagraphElement>(null);
  const generation = useRef(0);

  useEffect(() => {
    const clear = () => {
      generation.current += 1;
      busy.current = false;
      flushSync(() => {
        setResult(null);
        setPending(false);
      });
    };
    window.addEventListener("pagehide", clear);
    return () => window.removeEventListener("pagehide", clear);
  }, []);

  useEffect(() => {
    if (result && result.status !== "OK") messageRef.current?.focus();
  }, [result]);

  async function load() {
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    const mine = generation.current;
    const answer = await lookup(hash);
    if (mine !== generation.current) return;
    setResult(answer);
    setPending(false);
    busy.current = false;
  }

  if (result?.status === "OK") {
    return children(result as Extract<R, { status: "OK" }>, () => setResult({ status: "INVALID" }));
  }

  const status = isValid(hash) ? (result?.status as Failure | undefined) : "INVALID";
  const message = status
    ? {
        INVALID: invalidMessage,
        RATE_LIMITED: "Mạng của bạn đã thử sai quá nhiều lần. Vui lòng thử lại sau 15 phút.",
        UNAVAILABLE: "Chưa tải được lúc này. Vui lòng thử lại.",
      }[status]
    : "";

  return (
    <div className="flex flex-col gap-4">
      {message && (
        <p ref={messageRef} tabIndex={-1} role="alert" className="text-destructive outline-none">
          {message}
        </p>
      )}
      {status !== "INVALID" && (
        <>
          {!message && <p>{intro}</p>}
          <div>
            <Button size="lg" onClick={load} disabled={pending}>
              {buttonLabel}
            </Button>
          </div>
          <p role="status" className="text-sm text-muted-foreground">
            {pending && "Đang tải…"}
          </p>
        </>
      )}
    </div>
  );
}
