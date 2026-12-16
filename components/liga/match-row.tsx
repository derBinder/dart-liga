import Link from "next/link";
import { leagueOf, matchNotes, rothScore } from "@/lib/liga/text";
import type { Match, RothTeam } from "@/lib/liga/types";
import { cn } from "@/lib/utils";
import { ResultMark } from "./result-mark";

export const ROW = "grid min-h-11 grid-cols-[2rem_1fr_auto] items-center gap-3 border-b px-4 py-2.5";

export function MatchRow({
  match: m,
  mode,
  teams,
  today,
}: {
  match: Match;
  mode: "upcoming" | "result";
  teams: RothTeam[];
  today: string;
}) {
  const team = teams.find((t) => t.slug === m.rothSlug);
  const numeral = team?.numeral;
  const league = leagueOf(m, teams);
  const score = rothScore(m);
  const notes = matchNotes(m, today);
  const sub = m.rothIsHome && m.venue?.name ? `${league} · ${m.venue.name}` : league;
  return (
    <Link
      href={`/spiel/${encodeURIComponent(m.key)}`}
      className={cn(
        ROW,
        "hover:bg-muted/50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid active:bg-muted",
      )}
    >
      <span className="flex size-8 items-center justify-center rounded-full bg-muted text-xs font-semibold">
        <span aria-hidden>{numeral}</span>
        <span className="sr-only">Roth {numeral}:</span>
      </span>
      <span className="min-w-0">
        <span className="block text-sm leading-snug font-medium">
          {m.rothIsHome ? "gegen" : "bei"} {m.rothIsHome ? m.away : m.home}
        </span>
        <span className="block truncate text-xs text-muted-foreground">{sub}</span>
      </span>
      <span className="flex flex-col items-end gap-0.5 text-right tabular-nums">
        {mode === "upcoming" ? (
          <span className={cn("text-base font-semibold", !m.time && "text-muted-foreground")}>{m.time ?? "–"}</span>
        ) : (
          <span className="flex flex-wrap items-center justify-end gap-x-1.5">
            {score && <span className="text-lg font-semibold">{score}</span>}
            <ResultMark match={m} />
          </span>
        )}
        {notes.length > 0 && (
          <span className="flex gap-1.5 text-xs text-muted-foreground">
            {notes.map((n) => (
              <span key={n.text} className={cn(n.live && "font-medium text-primary")}>
                {n.text}
              </span>
            ))}
          </span>
        )}
      </span>
    </Link>
  );
}
