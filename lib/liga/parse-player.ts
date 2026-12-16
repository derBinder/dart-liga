import { parse, type HTMLElement } from "node-html-parser";
import { cellText } from "./html";
import { germanDateToIso } from "./text";
import { ParseError } from "./types";

export interface PlayerGame {
  kind: "single" | "double";
  date: string;
  meetingId: number | null;
  groupId: number | null;
  league: string;
  round: string | null;
  opponents: string[];
  partner: string | null;
  opponentTeam: string | null;
  teamResult: string | null;
  legs: string;
  won: boolean;
}
export interface BestEntry {
  count: number;
  value: number;
  partner: string | null;
}
type BestKind = "oneEighties" | "highFinishes" | "lowDarts";
export type BestSet = Record<BestKind, BestEntry[]>;
export interface PlayerSeason {
  name: string;
  isRoth: boolean;
  games: PlayerGame[];
  best: { single: BestSet; double: BestSet };
}

const CLUB = "Turn- und Sportgemeinschaft 08 Roth e.V.";
// Only these mean "no game played"; any other text in the sets is treated as a changed page.
// shortcut: guessed, no walkover found on 388 player pages of 2025/26; extend it when a known walkover logs "Sätze unlesbar"
const WALKOVER = /^(w\.?\s?o\.?|kampflos)$/i;
const BEST_TITLES: Record<BestKind, string> = {
  oneEighties: "Bestleistungen 180er",
  highFinishes: "Bestleistungen High Finishes",
  lowDarts: "Bestleistungen Low Darts",
};

/** Elements between the h2 with the given title and the next h2; [] if the section is missing. */
function section(root: HTMLElement, title: string): HTMLElement[] {
  const h2 = root.querySelectorAll("h2").find((h) => cellText(h) === title);
  const els: HTMLElement[] = [];
  for (let el = h2?.nextElementSibling; el && el.tagName !== "H2"; el = el.nextElementSibling) els.push(el);
  return els;
}

const tableOf = (els: HTMLElement[]) =>
  els.flatMap((e) => (e.tagName === "TABLE" ? [e] : e.querySelectorAll("table")))[0];

function parseGames(table: HTMLElement | undefined, kind: PlayerGame["kind"]): PlayerGame[] {
  if (!table) return [];
  const games: PlayerGame[] = [];
  let rows = 0,
    walkovers = 0;
  let league = "",
    round: string | null = null;
  let date = "",
    meetingId: number | null = null,
    groupId: number | null = null,
    teamResult: string | null = null,
    opponentTeam: string | null = null;
  for (const tr of table.querySelectorAll("tr")) {
    const h2 = tr.querySelector("td h2");
    if (h2) {
      const m = /^(.*?)\s*\((.+)\)$/.exec(cellText(h2));
      league = m ? m[1] : cellText(h2);
      round = m ? m[2] : null;
      date = "";
      meetingId = groupId = teamResult = opponentTeam = null;
      continue;
    }
    const tds = tr.querySelectorAll("td");
    if (!tds.length) continue;
    rows++;
    const names = (td: HTMLElement | undefined) => td?.querySelectorAll("a").map(cellText) ?? [];
    const text = tds.map(cellText);
    // a dated row starts a new day: update the carried day before a skip, so later rows of the day keep it
    if (text[0]) {
      date = /^\d{1,2}\.\d{1,2}\.\d{4}$/.test(text[0]) ? germanDateToIso(text[0]) : "";
      meetingId = groupId = teamResult = opponentTeam = null;
    }
    const result = tds[tds.length - 1];
    if (text[tds.length - 1]) {
      teamResult = text[tds.length - 1];
      const href = result.querySelector("a")?.getAttribute("href") ?? "";
      meetingId = Number(/meeting=(\d+)/.exec(href)?.[1]) || null;
      groupId = Number(/group=(\d+)/.exec(href)?.[1]) || null;
    }
    if (kind === "single" && text[tds.length - 2]) opponentTeam = text[tds.length - 2];
    const first = kind === "single" ? 2 : 3;
    const sets = text.slice(first, first + 6);
    const legs = sets.find((t) => /^\d+:\d+$/.test(t));
    const [a, b] = legs?.split(":").map(Number) ?? [];
    if (!legs || a === b || !date) {
      // a walkover text or a tie in the sets is an expected skip; empty or unknown sets mean a changed page
      const expected = date && (legs ? a === b : sets.some((t) => WALKOVER.test(t)));
      if (expected) walkovers++;
      // walkover or broken row: drop this game only, the rest of the season stays
      console.warn(
        `Spielerseite: ${kind === "single" ? "Einzel" : "Doppel"} vom ${date || text[0] || "unbekannten Datum"} übersprungen (${expected ? (legs ? "unentschieden" : "kampflos") : "Sätze unlesbar"})`,
      );
      continue;
    }
    const people = names(tds[1]);
    const opponents = kind === "single" ? people : names(tds[2]);
    games.push({
      kind,
      date,
      meetingId,
      groupId,
      league,
      round,
      opponents,
      partner: kind === "double" ? (people[0] ?? null) : null,
      opponentTeam: kind === "single" ? opponentTeam : null,
      teamResult,
      legs,
      won: a > b,
    });
  }
  // rows but no game and not all walkovers: the page changed; only walkovers are just an empty season
  if (rows > walkovers && !games.length)
    throw new ParseError(`Keine lesbaren ${kind === "single" ? "Einzel" : "Doppel"} in Spielerseite`);
  return games;
}

function parseBest(root: HTMLElement, title: string): BestEntry[] {
  const table = tableOf(section(root, title));
  if (!table) return [];
  const [head, ...rows] = table.querySelectorAll("tr");
  const partner = head.querySelectorAll("th").map(cellText).indexOf("Partner");
  return rows.map((tr) => {
    const t = tr.querySelectorAll("td").map(cellText);
    const count = Number(t[0]),
      value = Number(t[1]);
    if (Number.isNaN(count) || Number.isNaN(value)) throw new ParseError(`Bestleistung in ${title} unlesbar`);
    return { count, value, partner: partner >= 0 ? t[partner] || null : null };
  });
}

export function parsePlayerSeason(html: string): PlayerSeason {
  const root = parse(html);
  const h1 = root.querySelector("h1");
  const lines =
    h1?.innerHTML
      .split(/<br\s*\/?>/i)
      .map((l) => cellText(parse(l)))
      .filter(Boolean) ?? [];
  if (lines.length < 2) throw new ParseError("Kein Spielername auf der Spielerseite");
  const bestSet = (suffix: string): BestSet => ({
    oneEighties: parseBest(root, BEST_TITLES.oneEighties + suffix),
    highFinishes: parseBest(root, BEST_TITLES.highFinishes + suffix),
    lowDarts: parseBest(root, BEST_TITLES.lowDarts + suffix),
  });
  return {
    name: lines[lines.length - 1],
    isRoth: cellText(h1!).includes(CLUB),
    games: [
      ...parseGames(tableOf(section(root, "Einzel-Spiele")), "single"),
      ...parseGames(tableOf(section(root, "Doppel-Spiele")), "double"),
    ],
    best: { single: bestSet(""), double: bestSet(" Doppel") },
  };
}
