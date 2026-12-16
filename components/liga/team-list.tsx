"use client";

import Link from "next/link";
import { myTeamFirst } from "@/lib/liga/client";
import type { RothTeam } from "@/lib/liga/types";
import { cn } from "@/lib/utils";
import { ROW } from "./match-row";
import { useTeamChoice } from "./use-team-choice";

// Before hydration the choice is 'alle' (server snapshot), so the prerender shows plain season order.
export function TeamList({ teams }: { teams: RothTeam[] }) {
  const [choice] = useTeamChoice();
  return (
    <ul className="border-t">
      {myTeamFirst(teams, choice).map((t) => {
        const mine = t.slug === choice;
        const standing = [t.rank && `Platz ${t.rank}`, t.points].filter(Boolean).join(" · ");
        return (
          <li key={t.slug}>
            <Link
              href={`/tabellen/${t.slug}`}
              className={cn(
                ROW,
                "hover:bg-muted/50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid active:bg-muted",
              )}
            >
              <span
                className={cn(
                  "flex size-8 items-center justify-center rounded-full text-xs font-semibold",
                  mine ? "bg-primary text-primary-foreground" : "bg-muted",
                )}
              >
                <span aria-hidden>{t.numeral}</span>
              </span>
              <span className="min-w-0">
                <span className={cn("block text-sm leading-snug", mine ? "font-semibold" : "font-medium")}>
                  Roth {t.numeral}
                </span>
                <span className="block truncate text-xs text-muted-foreground">
                  {t.league}
                  {mine && " · Mein Team"}
                </span>
              </span>
              <span className={cn("text-sm tabular-nums", !standing && "text-muted-foreground")}>
                {standing || "–"}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
