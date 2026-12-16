import Link from "next/link";
import { cn } from "@/lib/utils";

// One segmented-control look for GamesView's tabs (data-active) and the league links (aria-current).
export const TRACK = "rounded-[12px] bg-muted p-[3px]";
export const SEGMENT = cn(
  "rounded-lg text-sm font-medium text-muted-foreground hover:text-foreground",
  "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid",
  "data-active:bg-card data-active:text-foreground data-active:shadow-sm",
  "aria-[current=page]:bg-card aria-[current=page]:text-foreground aria-[current=page]:shadow-sm",
);

// Looks like GamesView's tabs, but each half is a route.
export function LeagueTabs({ slug, active }: { slug: string; active: "tabelle" | "spieler" }) {
  const tabs = [
    { key: "tabelle", label: "Tabelle", href: `/tabellen/${slug}` },
    { key: "spieler", label: "Spieler", href: `/tabellen/${slug}/spieler` },
  ];
  return (
    <nav aria-label="Ansicht" className="px-4 pb-3">
      <ul className={cn("flex", TRACK)}>
        {tabs.map((t) => (
          <li key={t.key} className="flex-1">
            <Link
              href={t.href}
              replace // peers: back leaves the league instead of toggling
              aria-current={t.key === active ? "page" : undefined}
              className={cn("flex min-h-11 items-center justify-center", SEGMENT)}
            >
              {t.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
