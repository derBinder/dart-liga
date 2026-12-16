"use client";

import { useSyncExternalStore } from "react";

// Single place where the client reads the clock. Cached so getSnapshot is stable between ticks.
let current: Date | null = null;
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | undefined;

function subscribe(cb: () => void) {
  listeners.add(cb);
  if (listeners.size === 1) {
    current = new Date();
    timer = setInterval(() => {
      current = new Date();
      listeners.forEach((l) => l());
    }, 60_000);
  }
  return () => {
    listeners.delete(cb);
    if (listeners.size === 0) clearInterval(timer);
  };
}

const getSnapshot = () => current ?? (current = new Date());

export const useNow = (): Date | null => useSyncExternalStore(subscribe, getSnapshot, () => null);
