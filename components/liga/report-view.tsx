import { ExternalLink } from "lucide-react";
import Link from "next/link";
import { Skeleton } from "@/components/ui/skeleton";
import type { BestRow } from "@/lib/liga/parse-group";
import type { MatchReport, Person, ReportGame } from "@/lib/liga/parse-report";
import { cn } from "@/lib/utils";
import { HEADING, NEW_TAB, SECTION } from "./match-detail";

// pos | home | legs | away
const GAME = "grid grid-cols-[2.25rem_1fr_auto_1fr] items-baseline gap-x-2.5 border-b px-4 py-2.5 text-sm tabular-nums";

// '1-1' and 'D1-D1' read as '1' / 'D1'; cross pairings like '1-2' stay.
const posLabel = (pos: string) => {
  const [a, b] = pos.split("-");
  return a === b ? a : pos;
};

// Consecutive runs of singles / doubles in match order (Einzel, Doppel, Einzel, Doppel, …).
// Doubles positions start with 'D' ('D1-D1'); everything else is a single.
const blocks = (games: ReportGame[]) =>
  games.reduce<{ doubles: boolean; games: ReportGame[] }[]>((acc, g) => {
    const doubles = g.pos.startsWith("D");
    const last = acc.at(-1);
    if (last?.doubles === doubles) last.games.push(g);
    else acc.push({ doubles, games: [g] });
    return acc;
  }, []);

const sumLegs = (games: ReportGame[]) => {
  const [h, a] = games.reduce(
    ([h, a], g) => {
      const [x, y] = g.legs.split(":").map(Number);
      return [h + x, a + y];
    },
    [0, 0],
  );
  return `${h}:${a}`;
};

const Players = ({ names, won, end }: { names: Person[]; won: boolean; end?: boolean }) => (
  <span className={cn("min-w-0 break-words", won && "font-semibold", end && "text-right")}>
    {names.map((p, i) => (
      <span key={p.name} className="block leading-6">
        {p.roth && p.personId ? (
          <Link
            href={`/spieler/${p.personId}`}
            className={cn(
              "inline-flex underline decoration-muted-foreground/40 underline-offset-4 hover:decoration-current focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-solid",
              // grow the hit area into the row padding (py-2.5) on the outer edges only, so doubles partners never overlap; inline-flex keeps the first-line baseline when a name wraps
              i === 0 && "-mt-2.5 pt-2.5",
              i === names.length - 1 && "-mb-2.5 pb-2.5",
            )}
          >
            {p.name}
          </Link>
        ) : (
          p.name
        )}
      </span>
    ))}
  </span>
);

const BEST: { key: "oneEighties" | "highFinishes" | "lowDarts"; title: string }[] = [
  { key: "oneEighties", title: "180er" },
  { key: "highFinishes", title: "High Finishes" },
  { key: "lowDarts", title: "Low Darts" },
];

function BestRows({ rows, home }: { rows: BestRow[]; home: string }) {
  return (
    <ul>
      {rows.map((r, i) => {
        const isHome = r.team === home;
        return (
          <li key={`${i}|${r.player}|${r.value}`} className={GAME}>
            <span />
            <span>{isHome && r.player}</span>
            <span className="text-center font-medium">
              {r.count > 1 && `${r.count}× `}
              {r.value}
            </span>
            <span className="text-right">{!isHome && r.player}</span>
          </li>
        );
      })}
    </ul>
  );
}

export function NuligaLink({ href }: { href: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium underline-offset-4 hover:underline"
    >
      Bei nuLiga ansehen
      <ExternalLink className="size-4" aria-hidden />
      {NEW_TAB}
    </a>
  );
}

export function ReportView({ report: r, nuligaUrl }: { report: MatchReport | null; nuligaUrl: string }) {
  if (!r) {
    return (
      <section className={SECTION}>
        <p className="text-sm text-muted-foreground">Spielbericht konnte nicht geladen werden.</p>
        <NuligaLink href={nuligaUrl} />
      </section>
    );
  }
  const best = BEST.filter((b) => r[b.key].length > 0);
  return (
    <>
      {blocks(r.games).map(({ doubles, games }, i) => {
        const id = `block-${i}`;
        return (
          <section key={id} aria-labelledby={id}>
            <div className={cn(SECTION, "flex items-baseline justify-between gap-3 border-b pb-2")}>
              <h2 id={id} className={HEADING}>
                {doubles ? "Doppel" : "Einzel"}
              </h2>
              <p className="text-xs text-muted-foreground tabular-nums">Legs {sumLegs(games)}</p>
            </div>
            <ul>
              {games.map((g) => (
                <li key={g.pos} data-game className={GAME}>
                  <span className="text-xs text-muted-foreground">{posLabel(g.pos)}</span>
                  <Players names={g.home} won={g.winner === "home"} />
                  <span className="text-center">{g.legs}</span>
                  <Players names={g.away} won={g.winner === "away"} end />
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      {best.map((b) => (
        <section key={b.key} aria-labelledby={b.key}>
          <h2 id={b.key} className={cn(HEADING, "border-b px-4 pt-5 pb-2")}>
            {b.title}
          </h2>
          <BestRows rows={r[b.key]} home={r.home} />
        </section>
      ))}
      <div className="px-4 pt-2 pb-4">
        <NuligaLink href={nuligaUrl} />
      </div>
    </>
  );
}

export function ReportSkeleton() {
  return (
    <div role="status" aria-label="Spielbericht wird geladen">
      <div className={cn(SECTION, "border-b pb-2")} aria-hidden>
        <Skeleton className="h-3 w-24" />
      </div>
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i} className={GAME} aria-hidden>
          <Skeleton className="h-3 w-5" />
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-4 w-8" />
          <Skeleton className="h-4 w-3/4 justify-self-end" />
        </div>
      ))}
    </div>
  );
}
