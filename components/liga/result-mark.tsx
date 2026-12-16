import { outcome } from "@/lib/liga/text";
import type { Match } from "@/lib/liga/types";
import { cn } from "@/lib/utils";

const MARKS = {
  S: { label: "Sieg", className: "bg-win text-background" },
  U: { label: "Unentschieden", className: "border border-muted-foreground text-muted-foreground" },
  N: { label: "Niederlage", className: "bg-muted text-muted-foreground" },
};

export function ResultMark({ match }: { match: Match }) {
  if (match.marker || !match.score) {
    const text = match.marker === "NA" ? "nicht angetreten" : match.marker === "W" ? "Wertung" : "Ergebnis fehlt noch";
    return <span className="text-xs text-muted-foreground">{text}</span>;
  }
  const o = outcome(match);
  return o && <OutcomeMark o={o} />;
}

export function OutcomeMark({ o }: { o: keyof typeof MARKS }) {
  return (
    <span
      className={cn(
        "inline-flex size-[1.125rem] items-center justify-center rounded-full text-[0.65rem] font-bold",
        MARKS[o].className,
      )}
    >
      <span aria-hidden>{o}</span>
      <span className="sr-only">{MARKS[o].label}</span>
    </span>
  );
}
