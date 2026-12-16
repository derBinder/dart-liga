"use client";

import { useCallback, useSyncExternalStore } from "react";

const KEY = "liga.team";
const listeners = new Set<() => void>();

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener("storage", cb); // other tabs
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}

function getSnapshot(): string {
  try {
    return localStorage.getItem(KEY) || "alle";
  } catch {
    return "alle";
  }
}

export function useTeamChoice(): [string | "alle", (v: string | "alle") => void] {
  const value = useSyncExternalStore(subscribe, getSnapshot, () => "alle");
  const set = useCallback((v: string) => {
    try {
      localStorage.setItem(KEY, v);
    } catch {}
    listeners.forEach((l) => l());
  }, []);
  return [value, set];
}
