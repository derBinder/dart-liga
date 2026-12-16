"use client";

// Parts of the match detail that depend on today's date, read on the client after mount.
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { berlinToday, dateLabel } from "@/lib/liga/client";
import type { ExternalLink, Match } from "@/lib/liga/types";
import { ResultMark } from "./result-mark";
import { useNow } from "./use-now";

const LINK_LABEL = { darthelfer: "Bei Darthelfer ansehen", "3k": "Bei 3K ansehen" };

/** Result mark, provisional and rescheduled notes. Fixed min height: 'Ergebnis fehlt noch' only appears after mount. */
export function MatchStatus({ match: m }: { match: Match }) {
  const now = useNow();
  // same rule as the list: a past match without a score is a result that is still missing
  const overdue = !!now && !m.score && m.date < berlinToday(now);
  return (
    <p className="mt-2 flex min-h-4 flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs text-muted-foreground tabular-nums">
      {(m.score || m.marker || overdue) && <ResultMark match={m} />}
      {m.score && !m.approved && <span>vorläufig</span>}
      {m.rescheduledFrom && (
        <span>verlegt, ursprünglich {dateLabel(m.rescheduledFrom.date, m.rescheduledFrom.time)}</span>
      )}
    </p>
  );
}

/** 'Live verfolgen' only on the match day; before mount and on other days the plain label with the same URL. */
export function LinkButton({ link: l, date, children }: { link: ExternalLink; date: string; children: ReactNode }) {
  const now = useNow();
  const live = l.live && !!now && berlinToday(now) === date;
  return (
    <Button asChild variant={live ? "default" : "outline"} size="lg" className="h-11">
      <a href={l.url} target="_blank" rel="noopener noreferrer">
        {live ? "Live verfolgen" : LINK_LABEL[l.source]}
        {children}
      </a>
    </Button>
  );
}
