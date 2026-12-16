"use client";

import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export function BackLink({ href = "/" }: { href?: string }) {
  const router = useRouter();
  return (
    <Link
      href={href}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return; // new tab/window: plain link
        // shortcut: history.length also counts other sites, so a deep link from elsewhere goes back there; track in-app visits if that bothers.
        if (window.history.length > 1) {
          e.preventDefault();
          router.back();
        }
      }}
      className="inline-flex h-11 items-center gap-0.5 rounded-lg pr-3 pl-2 text-sm text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-solid"
    >
      <ChevronLeft className="size-5" aria-hidden />
      Zurück
    </Link>
  );
}
