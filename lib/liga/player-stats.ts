import type { BestEntry, BestSet, PlayerGame } from "./parse-player";
import type { Match } from "./types";

export interface Tally {
  won: number;
  lost: number;
  legs: string;
} // legs 'für:gegen'
export interface LeagueBlock {
  groupId: number | null;
  league: string;
  games: number;
  singles: Tally;
  doubles: Tally;
}

function tally(games: PlayerGame[]): Tally {
  let f = 0,
    a = 0;
  for (const g of games) {
    const [x, y] = g.legs.split(":").map(Number);
    f += x;
    a += y;
  }
  const won = games.filter((g) => g.won).length;
  return { won, lost: games.length - won, legs: `${f}:${a}` };
}

export function leagueBlocks(games: PlayerGame[]): LeagueBlock[] {
  // by league name: a day whose result link is still missing has no groupId but belongs to the same league
  const by = new Map<string, PlayerGame[]>();
  for (const g of games) by.set(g.league, [...(by.get(g.league) ?? []), g]);
  return [...by.values()]
    .map((gs) => ({
      groupId: gs.find((g) => g.groupId != null)?.groupId ?? null,
      league: gs[0].league,
      games: gs.length,
      singles: tally(gs.filter((g) => g.kind === "single")),
      doubles: tally(gs.filter((g) => g.kind === "double")),
    }))
    .sort((x, y) => y.games - x.games);
}

export interface MatchDay {
  meetingId: number | null;
  date: string;
  groupId: number | null;
  league: string;
  opponentTeam: string | null;
  teamResult: string | null;
  match: Match | null;
  games: PlayerGame[];
}

export function matchDays(games: PlayerGame[], matches: Match[]): MatchDay[] {
  const by = new Map<string, PlayerGame[]>();
  for (const g of games) {
    const k = g.meetingId ? `m${g.meetingId}` : `d${g.date}|${g.league}`;
    by.set(k, [...(by.get(k) ?? []), g]);
  }
  return [...by.values()]
    .map((gs) => {
      const meetingId = gs[0].meetingId;
      const match = (meetingId && matches.find((m) => m.report?.meetingId === meetingId)) || null;
      const opponentTeam =
        gs.find((g) => g.opponentTeam)?.opponentTeam ?? (match ? (match.rothIsHome ? match.away : match.home) : null);
      return {
        meetingId,
        date: gs[0].date,
        groupId: gs[0].groupId,
        league: gs[0].league,
        opponentTeam,
        teamResult: gs.find((g) => g.teamResult)?.teamResult ?? null,
        match,
        games: gs,
      };
    })
    .sort((x, y) => y.date.localeCompare(x.date));
}

/** S/U/N from a 'für:gegen' score already in Roth view ('3:9'); null when it is no plain score. */
export function scoreOutcome(score: string | null): "S" | "U" | "N" | null {
  const m = /^(\d+):(\d+)$/.exec(score ?? "");
  if (!m) return null;
  const [a, b] = [Number(m[1]), Number(m[2])];
  return a > b ? "S" : a === b ? "U" : "N";
}

export interface BestItem {
  label: string;
  value: string;
  partner: string | null;
}

/** '180er 2×', 'High Finish 106' (highest), 'Low Darts 2× 20' (lowest, with the summed counts of the entries at that value); only what exists. */
export function bestItems(set: BestSet): BestItem[] {
  const sum = (es: BestEntry[]) => es.reduce((n, e) => n + e.count, 0);
  // a summed value names a partner only if all its entries share it
  const partnerOf = (es: BestEntry[]) => (es.every((e) => e.partner === es[0].partner) ? es[0].partner : null);
  const items: BestItem[] = [];
  const { oneEighties: o, highFinishes: h, lowDarts: l } = set;
  if (o.length) items.push({ label: "180er", value: `${sum(o)}×`, partner: partnerOf(o) });
  if (h.length) {
    const e = h.reduce((a, x) => (x.value > a.value ? x : a));
    items.push({ label: "High Finish", value: String(e.value), partner: e.partner });
  }
  if (l.length) {
    const min = Math.min(...l.map((x) => x.value));
    const at = l.filter((x) => x.value === min);
    items.push({ label: "Low Darts", value: `${sum(at)}× ${min}`, partner: partnerOf(at) });
  }
  return items;
}
