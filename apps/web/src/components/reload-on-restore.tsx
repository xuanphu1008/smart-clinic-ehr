"use client";

import { useLayoutEffect } from "react";

export function ReloadOnRestore() {
  useLayoutEffect(() => {
    const root = document.documentElement;
    const blank = () => {
      root.style.visibility = "hidden";
    };
    const restore = (event: PageTransitionEvent) => {
      if (event.persisted) window.location.reload();
      else root.style.visibility = "";
    };
    window.addEventListener("pagehide", blank);
    window.addEventListener("pageshow", restore);
    return () => {
      window.removeEventListener("pagehide", blank);
      window.removeEventListener("pageshow", restore);
      root.style.visibility = "";
    };
  }, []);

  return null;
}
