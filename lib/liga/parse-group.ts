import { parse, type HTMLElement } from "node-html-parser";
import { cellText } from "./html";
import { normalizeName } from "./text";
import { ParseError } from "./types";

export interface StandingRow {
  rank: number;
  team: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  games: string;
  diff: string;
  legs: string;
  points: string;
  marker: "up" | "down" | null;
}
export interface PlayerRow {
  rank: number | null;
  personId: number | null;
  player: string;
  team: string;
  singles: string;
  doubles: string;
  points: number;
}
export interface BestRow {
  count: number;
  value: number;
  personId: number | null;
  player: string;
  team: string;
}

/** Rows of the table plus a header lookup; throws if a required column is missing. */
function readTable(table: HTMLElement, names: string[], what: string) {
  const rows = table.querySelectorAll("tr");
  const header =
    rows
      .find((r) => r.querySelector("th"))
      ?.querySelectorAll("th")
      .map(cellText) ?? [];
  const idx = names.map((n) => header.indexOf(n));
  if (idx.includes(-1)) throw new ParseError(`Kopfzeile in ${what} unvollständig`);
  const body = rows.map((r) => r.querySelectorAll("td")).filter((tds) => tds.length > Math.max(...idx));
  return { idx, body };
}

/** No table: returns null only if the page contains the exact emptyText, otherwise the page is broken. */
function findTable(html: string, what: string, emptyText?: string): HTMLElement | null {
  const root = parse(html);
  const table = root.querySelector("table.result-set");
  if (!table && !(emptyText && normalizeName(root.text).includes(emptyText)))
    throw new ParseError(`Keine Tabelle in ${what}`);
  return table;
}

/** One name per <a>: a doubles cell links both players. */
export const players = (td: HTMLElement) => td.querySelectorAll("a").map(cellText).filter(Boolean);

const personIdOf = (td: HTMLElement) => {
  const href = td.querySelector('a[href*="person="]')?.getAttribute("href");
  return Number(href && new URL(href, "https://x").searchParams.get("person")) || null;
};

export function parseStandings(html: string): StandingRow[] {
  const table = findTable(html, "Tabelle")!;
  const { idx, body } = readTable(
    table,
    ["Rang", "Mannschaft", "Begegnungen", "S", "U", "N", "Spiele", "+/-", "Legs", "Punkte"],
    "Tabelle",
  );
  const [rank, team, played, won, drawn, lost, games, diff, legs, points] = idx;
  return body.map((tds) => {
    const alt = tds[0].querySelector("img")?.getAttribute("alt");
    return {
      rank: Number(cellText(tds[rank])),
      team: cellText(tds[team]),
      played: Number(cellText(tds[played])),
      won: Number(cellText(tds[won])),
      drawn: Number(cellText(tds[drawn])),
      lost: Number(cellText(tds[lost])),
      games: cellText(tds[games]),
      diff: cellText(tds[diff]),
      legs: cellText(tds[legs]),
      points: cellText(tds[points]),
      marker: alt === "Aufsteiger" ? "up" : alt === "Absteiger" ? "down" : null,
    };
  });
}

export function parsePlayerRanking(html: string): PlayerRow[] {
  const table = findTable(html, "Rangliste")!;
  const { idx, body } = readTable(table, ["Rang", "Spieler", "Mannschaft", "Einzel", "Doppel", "Punkte"], "Rangliste");
  const [rank, player, team, singles, doubles, points] = idx;
  return body.map((tds) => ({
    rank: Number(cellText(tds[rank])) || null,
    personId: personIdOf(tds[player]),
    player: cellText(tds[player]),
    team: cellText(tds[team]),
    singles: cellText(tds[singles]),
    doubles: cellText(tds[doubles]),
    points: Number(cellText(tds[points])),
  }));
}

/** Parses a Bestleistungen table (Anzahl, Wert, Spieler, Mannschaft); reused for match reports. */
export function parseBestTable(table: HTMLElement): BestRow[] {
  const { idx, body } = readTable(table, ["Anzahl", "Wert", "Spieler", "Mannschaft"], "Bestleistungen");
  const [count, value, player, team] = idx;
  return body.map((tds) => ({
    count: Number(cellText(tds[count])),
    value: Number(cellText(tds[value])),
    personId: personIdOf(tds[player]),
    player: players(tds[player]).join(" / ") || cellText(tds[player]),
    team: cellText(tds[team]),
  }));
}

export function parseBestPerformances(html: string): BestRow[] {
  const table = findTable(html, "Bestleistungen", "Keine Bestleistungen erzielt.");
  return table ? parseBestTable(table) : [];
}

/** Roth rows of the full ranking. nuLiga leaves Rang empty for a tie with the row above, so carry the rank forward first. */
export function rothPlayers(rows: PlayerRow[]): PlayerRow[] {
  let last: number | null = null;
  return rows.map((r) => ({ ...r, rank: (last = r.rank ?? last) })).filter((r) => r.team.startsWith("TSG 08 Roth"));
}

export function rothBest(rows: BestRow[]): BestRow[] {
  const out = new Map<string, BestRow>();
  for (const r of rows.filter((r) => r.team.startsWith("TSG 08 Roth"))) {
    const key = `${r.personId ?? r.player}|${r.value}`;
    const prev = out.get(key);
    if (!prev || r.count > prev.count) out.set(key, r);
  }
  return [...out.values()];
}
