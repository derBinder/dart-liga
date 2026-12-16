import { parse, type HTMLElement } from "node-html-parser";
import { cellText } from "./html";
import { parseBestTable, type BestRow } from "./parse-group";
import { normalizeName } from "./text";
import { ParseError } from "./types";
import { CLUB } from "./urls";

export interface Person {
  name: string;
  personId: number | null;
  roth: boolean;
}
export interface ReportGame {
  pos: string;
  home: Person[];
  away: Person[];
  legs: string;
  winner: "home" | "away";
}
export interface MatchReport {
  home: string;
  away: string;
  result: string;
  legs: string;
  games: ReportGame[];
  approved: boolean;
  oneEighties: BestRow[];
  highFinishes: BestRow[];
  lowDarts: BestRow[];
}
export interface VenueAddress {
  street: string;
  zip: string;
  city: string;
}

/** One entry per <a>: a doubles cell links both players. */
const persons = (td: HTMLElement): Person[] =>
  td.querySelectorAll("a").flatMap((a) => {
    const name = cellText(a);
    const q = new URL(a.getAttribute("href") ?? "", "https://x").searchParams;
    return name ? [{ name, personId: Number(q.get("person")) || null, roth: q.get("club") === String(CLUB) }] : [];
  });

const EMPTY = "Keine Bestleistungen erzielt.";

/** Table following the h2 with the given title, or [] only for the exact empty text. */
function bestSection(root: HTMLElement, title: string): BestRow[] {
  const h2 = root.querySelectorAll("h2").find((h) => cellText(h) === title);
  if (!h2) throw new ParseError(`Abschnitt ${title} fehlt`);
  const section: HTMLElement[] = [];
  for (let el = h2.nextElementSibling; el && el.tagName !== "H2"; el = el.nextElementSibling) section.push(el);
  const table = section.flatMap((e) => (e.tagName === "TABLE" ? [e] : e.querySelectorAll("table.result-set")))[0];
  if (table) return parseBestTable(table);
  if (section.some((e) => normalizeName(e.text).includes(EMPTY))) return [];
  throw new ParseError(`Weder Tabelle noch Leertext in ${title}`);
}

export function parseReport(html: string): MatchReport {
  const root = parse(html);
  const table = root.querySelector("table.result-set");
  if (!table) throw new ParseError("Keine Spieltabelle im Spielbericht");
  const rows = table.querySelectorAll("tr");
  const head = rows[0]?.querySelectorAll("th").map(cellText) ?? [];
  if (head.length < 3 || !head[1] || !head[2]) throw new ParseError("Kopfzeile im Spielbericht unvollständig");

  const games: ReportGame[] = [];
  let legs = "",
    result = "";
  for (const tds of rows.slice(1).map((r) => r.querySelectorAll("td"))) {
    const t = tds.map(cellText);
    if (t.length >= 4 && !t[0] && t[1].startsWith("Legs:")) {
      legs = t[1].replace("Legs:", "").trim();
      result = t[t.length - 1];
    } else if (t.length >= 5 && t[0]) {
      const sets = t[t.length - 2].split(":").map(Number);
      if (sets.length !== 2 || sets.some(Number.isNaN) || sets[0] === sets[1])
        throw new ParseError(`Satzergebnis in ${t[0]} unlesbar`);
      games.push({
        pos: t[0],
        home: persons(tds[1]),
        away: persons(tds[2]),
        legs: t[3],
        winner: sets[0] > sets[1] ? "home" : "away",
      });
    }
  }
  if (!games.length || !legs || !result) throw new ParseError("Spielbericht ohne Spiele oder Ergebniszeile");

  return {
    home: head[1],
    away: head[2],
    result,
    legs,
    games,
    approved: normalizeName(root.text).includes("Spielbericht durch Spielleiter genehmigt."),
    oneEighties: bestSection(root, "Bestleistungen 180er"),
    highFinishes: bestSection(root, "Bestleistungen High Finishes"),
    lowDarts: bestSection(root, "Bestleistungen Low Darts"),
  };
}

export function parseVenueAddress(html: string): VenueAddress | null {
  const root = parse(html);
  const h2 = root.querySelectorAll("h2").find((h) => cellText(h) === "Hallenadresse");
  const p = h2?.nextElementSibling;
  if (!p || p.tagName !== "P") return null;
  const lines = p.innerHTML
    .split(/<br\s*\/?>/i)
    .map((l) => normalizeName(parse(l).text))
    .filter(Boolean);
  const m = lines[1]?.match(/^(\d{5})\s+(.+)$/);
  return lines[0] && m ? { street: lines[0], zip: m[1], city: m[2] } : null;
}
