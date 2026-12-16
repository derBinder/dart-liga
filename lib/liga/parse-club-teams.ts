import { parse, type HTMLElement } from "node-html-parser";
import { cellText } from "./html";
import { rothTeamOf, slugOf } from "./text";
import { ParseError, type RothTeam, type Season } from "./types";

interface Section {
  label: string;
  rows: HTMLElement[];
  header: string[];
}

export function parseClubTeams(html: string): Season {
  const sections: Section[] = [];
  for (const tr of parse(html).querySelectorAll("table.result-set tr")) {
    const h2 = tr.querySelector("h2");
    if (h2) sections.push({ label: cellText(h2), rows: [], header: [] });
    else if (sections.length) {
      const last = sections[sections.length - 1];
      const ths = tr.querySelectorAll("th");
      if (ths.length) last.header = ths.map(cellText);
      else last.rows.push(tr);
    }
  }

  const wanted = sections
    .filter((s) => s.label.startsWith("Mittelfranken ") && !s.label.includes("Pokal"))
    .map((s) => ({ s, year: Number(/(\d{4})\/\d{2}$/.exec(s.label)?.[1]) }))
    .filter((x) => x.year)
    .sort((a, b) => b.year - a.year)[0];
  if (!wanted) throw new ParseError("Kein Mittelfranken-Abschnitt in clubTeams");
  const { s, year } = wanted;

  const col = (name: string) => s.header.indexOf(name);
  const [cName, cLeague, cRank, cPoints] = ["Mannschaft", "Liga", "Tab.-Rang", "Punkte"].map(col);
  if ([cName, cLeague, cRank, cPoints].includes(-1)) throw new ParseError("Kopfzeile in clubTeams unvollständig");

  let championship = "";
  const teams: RothTeam[] = [];
  for (const tr of s.rows) {
    const tds = tr.querySelectorAll("td");
    const name = tds[cName] && cellText(tds[cName]);
    const numeral = name ? rothTeamOf(name) : null;
    const link = tds[cLeague]?.querySelector("a");
    if (!numeral || !link) continue;
    const url = new URL(link.getAttribute("href") ?? "", "https://x");
    const groupId = Number(url.searchParams.get("group"));
    if (!groupId) throw new ParseError(`Keine Gruppe für ${name}`);
    championship ||= url.searchParams.get("championship") ?? "";
    teams.push({
      name,
      numeral,
      slug: slugOf(numeral),
      league: cellText(link),
      groupId,
      rank: parseInt(cellText(tds[cRank]), 10) || null,
      points: cellText(tds[cPoints]) || null,
    });
  }
  if (!teams.length || !championship) throw new ParseError("Keine Roth-Teams in clubTeams");
  return { label: s.label, championship, from: `${year}-07-01`, to: `${year + 1}-06-30`, teams };
}
