"use client";

import { CalendarDays, ListOrdered, User } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const items = [
  { href: "/", label: "Spiele", Icon: CalendarDays, active: (p: string) => p === "/" || p.startsWith("/spiel/") },
  {
    href: "/tabellen",
    label: "Tabellen",
    Icon: ListOrdered,
    active: (p: string) => p.startsWith("/tabellen") || p.startsWith("/spieler/"),
  },
  { href: "/meine-saison", label: "Meine Saison", Icon: User, active: (p: string) => p.startsWith("/meine-saison") },
];

export const BottomNav = () => <NavBar pathname={usePathname()} />;

/** Without a pathname no tab is active: the Suspense fallback for routes whose params are unknown at prerender. */
export function NavBar({ pathname = "" }: { pathname?: string }) {
  return (
    <nav
      aria-label="Hauptnavigation"
      className="fixed inset-x-0 bottom-0 z-10 border-t bg-background pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="mx-auto flex max-w-2xl">
        {items.map(({ href, label, Icon, active }) => {
          const on = active(pathname);
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={on ? "page" : undefined}
                className={cn(
                  "flex h-14 flex-col items-center justify-center gap-0.5 text-xs font-medium",
                  "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid",
                  on ? "text-primary" : "text-muted-foreground",
                )}
              >
                <Icon className="size-5" aria-hidden />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
