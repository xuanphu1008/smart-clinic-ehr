"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export function LeaveGuard({ active }: { active: boolean }) {
  const [target, setTarget] = useState<HTMLElement | null>(null);
  const confirmed = useRef(false);

  useEffect(() => {
    if (!active) return;
    confirmed.current = false;
    const onUnload = (event: BeforeUnloadEvent) => {
      if (!confirmed.current) event.preventDefault();
    };
    const onClick = (event: MouseEvent) => {
      if (confirmed.current || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      const leaving = (event.target as Element).closest<HTMLElement>("a[href]:not([target]), [data-leaves-page]");
      if (!leaving) return;
      event.preventDefault();
      setTarget(leaving);
    };
    window.addEventListener("beforeunload", onUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [active]);

  return (
    <AlertDialog open={target !== null} onOpenChange={(open) => !open && setTarget(null)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Rời trang?</AlertDialogTitle>
          <AlertDialogDescription>Còn phần chưa lưu. Rời trang thì phần đó sẽ mất.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Ở lại</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={() => {
              confirmed.current = true;
              target?.click();
            }}
          >
            Rời trang
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
