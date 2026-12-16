// Plain module (no 'use client'): the server data layer imports berlinToday too.
import type { RothPlayer } from "./data";
import type { Match, RothTeam } from "./types";

const TZ = "Europe/Berlin";
const DAYS = ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"];

function berlinParts(d: Date) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: TZ,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(d)
      .map((x) => [x.type, x.value]),
  );
  return { date: `${p.year}-${p.month}-${p.day}`, dm: `${p.day}.${p.month}.`, hm: `${p.hour}:${p.minute}` };
}

export const berlinToday = (now: Date = new Date()): string => berlinParts(now).date;

const dayNum = (date: string) => Date.parse(`${date}T00:00:00Z`) / 86400000;
const sortKey = (m: Match) => `${m.date} ${m.time ?? "00:00"}`;

export function splitMatches(matches: Match[], today: string): { upcoming: Match[]; results: Match[] } {
  const upcoming: Match[] = [];
  const results: Match[] = [];
  for (const m of matches) (m.date >= today && !m.score ? upcoming : results).push(m);
  upcoming.sort((a, b) => sortKey(a).localeCompare(sortKey(b)));
  results.sort((a, b) => sortKey(b).localeCompare(sortKey(a)));
  return { upcoming, results };
}

export function dayLabel(date: string, today: string): string {
  const diff = dayNum(date) - dayNum(today);
  if (diff === 0) return "Heute";
  if (diff === 1) return "Morgen";
  if (diff === -1) return "Gestern";
  return dateLabel(date);
}

// Absolute date, no clock needed: 'Sa 19.12.' / 'Sa 19.12.2026, 19:00' / 'Sa 19.12. 20:00'.
export function dateLabel(date: string, time: string | null = null, withYear = false): string {
  const [y, mo, d] = date.split("-");
  const day = `${DAYS[new Date(`${date}T00:00:00Z`).getUTCDay()]} ${d}.${mo}.${withYear ? y : ""}`;
  return time ? `${day}${withYear ? "," : ""} ${time}` : day;
}

export function standLabel(fetchedAt: string, now: Date): { text: string; stale: boolean } {
  const f = new Date(fetchedAt);
  const p = berlinParts(f);
  const sameDay = p.date === berlinParts(now).date;
  return {
    text: sameDay ? `Stand ${p.hm}` : `Stand ${p.dm}, ${p.hm}`,
    stale: now.getTime() - f.getTime() > 2 * 3600_000,
  };
}

export const filterByTeam = (matches: Match[], slug: string): Match[] =>
  slug === "alle" ? matches : matches.filter((m) => m.rothSlug === slug);

/** The remembered team first, the rest in season order; unknown slugs keep the order. */
export function myTeamFirst(teams: RothTeam[], slug: string): RothTeam[] {
  const mine = teams.find((t) => t.slug === slug);
  return mine ? [mine, ...teams.filter((t) => t !== mine)] : teams;
}

/** Picker groups: each player once, in the team where they scored most (ties: earlier team); remembered team first, names A–Z. */
export function groupPlayers(
  players: RothPlayer[],
  teams: RothTeam[],
  slug: string,
): { team: RothTeam; players: RothPlayer[] }[] {
  const best = new Map<number, RothPlayer>();
  for (const p of players) {
    const b = best.get(p.personId);
    if (!b || p.points > b.points) best.set(p.personId, p);
  }
  const all = [...best.values()].sort((a, b) => a.player.localeCompare(b.player, "de"));
  return myTeamFirst(teams, slug)
    .map((team) => ({ team, players: all.filter((p) => p.slug === team.slug) }))
    .filter((g) => g.players.length > 0);
}

/** Whether /meine-saison/<id> moves to /spieler/<id>. First look after mount: unless it is the stored choice.
 * Later: only when another player gets stored (other tab); a cleared choice means ChooseOther is on its way to the picker. */
export function leaveMySeason(id: number, me: number | null, first: boolean): boolean {
  return first ? me !== id : me != null && me !== id;
}
