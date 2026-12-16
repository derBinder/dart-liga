import { ParseError, type Match, type Numeral, type RothTeam } from "./types";

const NUMERALS: Numeral[] = ["I", "II", "III", "IV", "V", "VI"];

export function normalizeName(s: string): string {
  return s
    .replace(/\u200E/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function rothTeamOf(name: string): Numeral | null {
  const m = /^TSG 08 Roth(?: (II|III|IV|V|VI))?$/.exec(normalizeName(name));
  return m ? ((m[1] as Numeral | undefined) ?? "I") : null;
}

export function slugOf(n: Numeral): string {
  return `roth-${NUMERALS.indexOf(n) + 1}`;
}

export function germanDateToIso(s: string): string {
  if (!/^\d{1,2}\.\d{1,2}\.\d{4}$/.test(s)) throw new ParseError(`Ungültiges Datum: ${s}`);
  const [d, m, y] = s.split(".");
  return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
}

export function outcome(m: Match): "S" | "U" | "N" | null {
  if (!m.score || m.marker) return null;
  const roth = m.rothIsHome ? m.score.home : m.score.away;
  const other = m.rothIsHome ? m.score.away : m.score.home;
  return roth > other ? "S" : roth === other ? "U" : "N";
}

// Roth first: an away win 4:8 reads '8:4'. NA/W rows keep nuLiga's home:away order.
export function rothScore(m: Match): string | null {
  if (!m.score) return null;
  const { home, away } = m.score;
  return m.rothIsHome || m.marker ? `${home}:${away}` : `${away}:${home}`;
}

export interface MatchNote {
  text: string;
  live?: true;
}

/** today: Berlin date from the client clock; the cached live flag only counts on the match day. */
export function matchNotes(m: Match, today: string): MatchNote[] {
  const notes: MatchNote[] = [];
  if (m.rescheduledFrom) notes.push({ text: "verlegt" });
  if (m.score && !m.approved) notes.push({ text: "vorläufig" });
  if (m.date === today && m.links.some((l) => l.live)) notes.push({ text: "Live", live: true });
  else if (m.links[0]) notes.push({ text: m.links[0].source === "3k" ? "3K" : "Darthelfer" });
  return notes;
}

// clubMeetings drops the group letter ('5. Bezirksliga'); clubTeams has it ('5. Bezirksliga G').
export const leagueOf = (m: Match, teams: RothTeam[]): string =>
  teams.find((t) => t.slug === m.rothSlug)?.league ?? m.league;
