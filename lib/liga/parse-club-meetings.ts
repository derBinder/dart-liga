import { parse } from "node-html-parser";
import { cellText } from "./html";
import { germanDateToIso, normalizeName, rothTeamOf, slugOf } from "./text";
import { ParseError, type Match, type RothTeam, type Venue } from "./types";

const TIME = /\d{1,2}:\d{2}/;
const REBOOKED = /ursprünglicher Termin:\s*\S+\s+(\d{1,2}\.\d{1,2}\.\d{4})\s+(\d{1,2}:\d{2})/;

export function parseClubMeetings(html: string, teams: RothTeam[]): Match[] {
  const root = parse(html);
  const table = root.querySelector("table.result-set");
  if (!table) {
    if (normalizeName(root.text).includes("keine Begegnungen gefunden")) return [];
    throw new ParseError("Keine Spieltabelle in clubMeetings");
  }
  const rows = table.querySelectorAll("tr");
  const header = rows
    .find((r) => r.querySelector("th"))
    ?.querySelectorAll("th")
    .map(cellText);
  const col = (name: string) => header?.indexOf(name) ?? -1;
  const [cDate, cTime, cVenue, cLeague, cHome, cAway, cScore] = [
    "Datum",
    "Zeit",
    "Ort",
    "Liga",
    "Heimmannschaft",
    "Gastmannschaft",
    "Spiele",
  ].map(col);
  if ([cDate, cTime, cVenue, cLeague, cHome, cAway, cScore].includes(-1))
    throw new ParseError("Kopfzeile in clubMeetings unvollständig");

  const matches: Match[] = [];
  let date = "";
  for (const tr of rows) {
    const tds = tr.querySelectorAll("td");
    if (tds.length <= cScore) continue;
    const dateText = cellText(tds[cDate]);
    if (dateText) date = germanDateToIso(dateText);
    const league = cellText(tds[cLeague]);
    if (league === "KUP" || league === "8er-Cup") continue;

    const home = cellText(tds[cHome]);
    const away = cellText(tds[cAway]);
    const numeral = rothTeamOf(home) ?? rothTeamOf(away);
    const rothIsHome = rothTeamOf(home) !== null;
    const team = numeral && teams.find((t) => t.slug === slugOf(numeral));
    if (!team) continue;
    if (!date) throw new ParseError("Spiel ohne Datum");

    const timeCell = tds[cTime];
    const old = REBOOKED.exec(normalizeName(timeCell.getAttribute("title") ?? ""));

    const venueLink = tds[cVenue].querySelector("a");
    const venue: Venue | null = venueLink
      ? {
          code: cellText(venueLink),
          name: tds[cVenue].querySelector("span[title]")?.getAttribute("title") ?? null,
          locationId:
            Number(new URL(venueLink.getAttribute("href") ?? "", "https://x").searchParams.get("location")) || null,
        }
      : null;

    const scoreText = cellText(tds[cScore]);
    const sm = /^(\d+):(\d+)$/.exec(scoreText);
    const reportHref = tds[cScore].querySelector('a[href*="MeetingReport"]')?.getAttribute("href");
    const rp = reportHref ? new URL(reportHref, "https://x").searchParams : null;
    const meetingId = Number(rp?.get("meeting"));
    const marker = tds
      .slice(cScore + 1)
      .map(cellText)
      .find(Boolean);

    matches.push({
      key: `${team.groupId}|${home}|${away}`,
      groupId: team.groupId,
      league,
      date,
      time: TIME.exec(cellText(timeCell))?.[0] ?? null,
      rescheduledFrom: old ? { date: germanDateToIso(old[1]), time: old[2] } : null,
      venue,
      home,
      away,
      rothSlug: team.slug,
      rothIsHome,
      score: sm ? { home: Number(sm[1]), away: Number(sm[2]) } : null,
      marker: marker === "NA" || marker === "W" ? marker : null,
      approved: !!tr.querySelector('img[alt="Spielbericht genehmigt"]'),
      report:
        rp && meetingId
          ? { meetingId, championship: rp.get("championship") ?? "", groupId: Number(rp.get("group")) }
          : null,
      links: [],
    });
  }
  return matches;
}
