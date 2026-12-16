import Link from "next/link";
import { notFound } from "next/navigation";
import { Skeleton } from "@/components/ui/skeleton";
import { dateLabel } from "@/lib/liga/client";
import { getPlayerSeason, getRothRanking, getSnapshot, type RothPlayer } from "@/lib/liga/data";
import { orNull } from "@/lib/liga/fetch";
import type { PlayerGame, PlayerSeason } from "@/lib/liga/parse-player";
import {
  bestItems,
  leagueBlocks,
  matchDays,
  scoreOutcome,
  type BestItem,
  type LeagueBlock,
  type MatchDay,
} from "@/lib/liga/player-stats";
import { rothTeamOf } from "@/lib/liga/text";
import { cn } from "@/lib/utils";
import { HEADING } from "./match-detail";
import { MeActions } from "./me-actions";
import { Stand } from "./page-header";
import { OutcomeMark } from "./result-mark";

/** Shared by /spieler/[id] and /meine-saison/[id]. The player page is the main source; ranking and schedule only add detail. */
export async function PlayerSeasonPage({ params, mine }: { params: Promise<{ personId: string }>; mine: boolean }) {
  const { personId } = await params;
  if (!/^[1-9]\d{0,9}$/.test(personId)) notFound(); // nuLiga answers unknown ids with HTTP 500; '0' is the build placeholder
  const id = Number(personId);
  const snapshotP = orNull("snapshot", getSnapshot());
  const roth = await orNull("roth players", getRothRanking());
  const ranking = roth?.players;
  // only Roth players from the rankings reach nuLiga; arbitrary ids would each cost a request and end in its HTTP 500.
  // A Roth row without person link may hide this player, then ask nuLiga anyway.
  if (roth && !roth.unlinked && !roth.players.some((r) => r.personId === id)) notFound();
  // the player page is the only source that throws
  const [{ fetchedAt, season }, snapshot] = await Promise.all([getPlayerSeason(id), snapshotP]);
  if (!season.isRoth) notFound();
  return (
    <PlayerSeasonView
      id={id}
      player={season}
      blocks={leagueBlocks(season.games)}
      days={matchDays(season.games, snapshot?.matches ?? [])}
      ranking={ranking?.filter((r) => r.personId === id) ?? []}
      fetchedAt={fetchedAt}
      mine={mine}
    />
  );
}

const surname = (name: string) => name.split(",")[0];

export function PlayerSeasonView({
  id,
  player,
  blocks,
  days,
  ranking,
  fetchedAt,
  mine,
}: {
  id: number;
  player: PlayerSeason;
  blocks: LeagueBlock[];
  days: MatchDay[];
  /** this player's ranking entries, one per league */
  ranking: RothPlayer[];
  fetchedAt: string;
  mine: boolean;
}) {
  const rankOf = (b: LeagueBlock) => ranking.find((r) => r.groupId === b.groupId);
  const first = blocks[0];
  const team = first && rankOf(first)?.team;
  const numeral = team && rothTeamOf(team);
  // the title already is the name on someone else's page
  const who = [mine && player.name, numeral && `Roth ${numeral}`, first?.league].filter(Boolean).join(" · ");
  const single = bestItems(player.best.single);
  const double = bestItems(player.best.double);
  return (
    <>
      <header className="px-4 pt-5 pb-3">
        <div className="flex min-h-11 items-center justify-between gap-3">
          <h1 className="min-w-0 text-xl font-semibold tracking-tight">{mine ? "Meine Saison" : player.name}</h1>
          <MeActions id={id} mine={mine} />
        </div>
        {who && <p className="text-sm">{who}</p>}
        <Stand fetchedAt={fetchedAt} className="h-5 text-sm" />
      </header>

      {blocks.map((b, i) => {
        const r = rankOf(b);
        return (
          <section key={b.groupId ?? b.league} aria-label={`Bilanz ${b.league}`}>
            {i > 0 && <h2 className={cn(HEADING, "px-4 pt-4 pb-1.5")}>{b.league}</h2>}
            <dl className="grid grid-cols-3 divide-x border-y">
              <Stat value={`${b.singles.won}:${b.singles.lost}`} label={`Einzel · Legs ${b.singles.legs}`} />
              <Stat value={`${b.doubles.won}:${b.doubles.lost}`} label={`Doppel · Legs ${b.doubles.legs}`} />
              {r && <Stat value={r.rank == null ? "–" : `${r.rank}.`} label={`Platz · ${r.points} Pkt`} />}
            </dl>
          </section>
        );
      })}

      {(single.length > 0 || double.length > 0) && (
        <section
          aria-label="Bestleistungen"
          className="space-y-1 border-b px-4 py-2.5 text-[0.8rem] text-muted-foreground"
        >
          {single.length > 0 && <BestLine items={single} />}
          {double.length > 0 && <BestLine items={double} prefix="Doppel:" />}
        </section>
      )}

      {days.length === 0 ? (
        <p className="px-4 py-3 text-sm text-muted-foreground">Noch keine Spiele in dieser Saison.</p>
      ) : (
        <ol aria-label="Spieltage">
          {days.map((d) => (
            <li key={d.meetingId ?? `${d.date}|${d.league}`} className="border-b pb-1.5">
              <DayHead day={d} hint={blocks.length > 1 && d.groupId !== first.groupId} />
              <ul>
                {d.games.map((g, i) => (
                  <GameRow key={i} game={g} />
                ))}
              </ul>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex flex-col-reverse px-3 py-2.5">
      <dt className="text-[0.7rem] text-muted-foreground">{label}</dt>
      <dd className="text-lg font-bold tabular-nums">{value}</dd>
    </div>
  );
}

function BestLine({ items, prefix }: { items: BestItem[]; prefix?: string }) {
  return (
    <p className="flex flex-wrap gap-x-4 gap-y-1">
      {prefix && <span className="-mr-2.5">{prefix}</span>}
      {items.map((it) => (
        <span key={it.label}>
          {it.label} <b className="font-semibold text-foreground tabular-nums">{it.value}</b>
          {it.partner && ` (mit ${surname(it.partner)})`}
        </span>
      ))}
    </p>
  );
}

function DayHead({ day: d, hint }: { day: MatchDay; hint: boolean }) {
  const m = d.match;
  const o = scoreOutcome(d.teamResult);
  const body = (
    <>
      <span className="min-w-0">
        <span className="block text-xs text-muted-foreground tabular-nums">
          {dateLabel(d.date)}
          {hint && ` · ${d.league}`}
        </span>
        <span className="block text-sm leading-snug font-medium">
          {m ? `${m.rothIsHome ? "gegen" : "bei"} ` : ""}
          {d.opponentTeam ?? "Gegner unbekannt"}
        </span>
      </span>
      {d.teamResult && (
        <span className="flex items-center gap-1.5 text-base font-semibold tabular-nums">
          {d.teamResult}
          {o && <OutcomeMark o={o} />}
        </span>
      )}
    </>
  );
  const cls = "grid min-h-11 grid-cols-[1fr_auto] items-center gap-3 px-4 pt-3 pb-1.5";
  return m ? (
    <Link
      href={`/spiel/${encodeURIComponent(m.key)}`}
      className={cn(
        cls,
        "hover:bg-muted/50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid active:bg-muted",
      )}
    >
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

function GameRow({ game: g }: { game: PlayerGame }) {
  return (
    <li className="grid grid-cols-[3.25rem_1fr_auto_1.125rem] items-center gap-2 px-4 py-1.5 text-sm">
      <span className="text-xs text-muted-foreground">{g.kind === "single" ? "Einzel" : "Doppel"}</span>
      <span className="min-w-0">
        <span className="block truncate">
          {(g.kind === "single" ? g.opponents : g.opponents.map(surname)).join(" / ") || "–"}
        </span>
        {g.partner && <span className="block truncate text-xs text-muted-foreground">mit {g.partner}</span>}
      </span>
      <span className="font-semibold tabular-nums">{g.legs}</span>
      <OutcomeMark o={g.won ? "S" : "N"} />
    </li>
  );
}

export function PlayerSeasonSkeleton() {
  return (
    <div role="status" aria-label="Saison wird geladen">
      <div className="px-4 pt-5 pb-3" aria-hidden>
        <div className="flex min-h-11 items-center">
          <Skeleton className="h-6 w-40" />
        </div>
        <Skeleton className="h-4 w-56" />
        <div className="h-5" />
      </div>
      <div className="grid grid-cols-3 divide-x border-y" aria-hidden>
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className="px-3 py-2.5">
            <Skeleton className="h-6 w-10" />
            <Skeleton className="mt-1 h-3 w-20" />
          </div>
        ))}
      </div>
      <div aria-hidden>
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className="border-b px-4 pt-3 pb-3">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="mt-1.5 h-4 w-48" />
            <Skeleton className="mt-3 h-4 w-full" />
            <Skeleton className="mt-2 h-4 w-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
