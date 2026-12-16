"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { standLabel } from "@/lib/liga/client";
import { cn } from "@/lib/utils";
import { useNow } from "./use-now";

export function PageHeader({ title, fetchedAt }: { title: string; fetchedAt?: string }) {
  return (
    <header className="px-4 pt-5 pb-3">
      <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
      <Stand fetchedAt={fetchedAt} className="h-5 text-sm" />
    </header>
  );
}

/** 'Stand HH:MM' of the page's main source. Fixed height (via className) keeps the layout still until the clock is available. */
export function Stand({ fetchedAt, className }: { fetchedAt?: string; className: string }) {
  const now = useNow();
  const router = useRouter();
  // An installed app resumed from memory keeps its old props: fetch again when it comes back and the data is older than 15 min.
  useEffect(() => {
    if (!fetchedAt) return;
    const onVisible = () => {
      if (document.visibilityState === "visible" && Date.now() - Date.parse(fetchedAt) > 15 * 60_000) router.refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [fetchedAt, router]);
  const stand = now && fetchedAt ? standLabel(fetchedAt, now) : null;
  return (
    <p className={cn("text-muted-foreground tabular-nums", className)}>
      {stand && (
        <>
          {stand.text}
          {stand.stale && " · evtl. nicht aktuell"}
        </>
      )}
    </p>
  );
}
