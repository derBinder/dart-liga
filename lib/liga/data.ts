// Cached sources. Every function throws on failure so errors are never cached;
// callers wrap side sources in orNull() outside the cached scope.
import { cacheLife, cacheTag } from "next/cache";
import { berlinToday } from "./client";
import { fetchJson, fetchText, orNull } from "./fetch";
import {
  attachLinks,
  operatorsToQuery,
  parseDarthelferList,
  parseDarthelferOperator,
  parseK3Events,
  type DhTournament,
  type K3Event,
} from "./links";
import { parseClubMeetings } from "./parse-club-meetings";
import { parseClubTeams } from "./parse-club-teams";
import {
  parseBestPerformances,
  parsePlayerRanking,
  parseStandings,
  type BestRow,
  type PlayerRow,
  type StandingRow,
} from "./parse-group";
import { parseReport, parseVenueAddress, type MatchReport, type VenueAddress } from "./parse-report";
import type { Match, Season, SeasonSnapshot } from "./types";
import { DARTHELFER_LIST, darthelferOperator, K3_ROTH, nuliga } from "./urls";

export async function getSeason(): Promise<{ fetchedAt: string; season: Season }> {
  "use cache";
  cacheLife("default");
  cacheTag("nuliga");
  const season = parseClubTeams(await fetchText(nuliga.clubTeams()));
  return { fetchedAt: new Date().toISOString(), season };
}

export async function getDarthelferList(): Promise<DhTournament[]> {
  "use cache";
  cacheLife("default");
  cacheTag("nuliga");
  return parseDarthelferList(await fetchJson(DARTHELFER_LIST));
}

export async function getK3Roth(): Promise<K3Event[]> {
  "use cache";
  cacheLife("default");
  cacheTag("nuliga");
  return parseK3Events(await fetchJson(K3_ROTH));
}

export async function getOperatorTournaments(operatorId: string): Promise<DhTournament[]> {
  "use cache";
  cacheLife({ revalidate: 3600 }); // inline: expire stays 'never', unlike the 'hours' preset (1 day)
  cacheTag("nuliga");
  return parseDarthelferOperator(await fetchJson(darthelferOperator(operatorId)));
}

export async function getSnapshot(): Promise<SeasonSnapshot> {
  "use cache";
  cacheLife("default");
  cacheTag("nuliga");
  const { season } = await getSeason();
  const [html, dhList, k3List] = await Promise.all([
    fetchText(nuliga.clubMeetings(season.from, season.to)),
    orNull("darthelfer list", getDarthelferList()),
    orNull("3k", getK3Roth()),
  ]);
  const matches = parseClubMeetings(html, season.teams);
  const dh = dhList ?? [];
  const k3 = k3List ?? [];
  // First pass only finds matches still missing a Darthelfer link; attachLinks overwrites links, so attach once at the end.
  const ops = operatorsToQuery(attachLinks(matches, dh, k3), berlinToday());
  const fromOps = (
    await Promise.all(ops.map((id) => orNull(`darthelfer operator ${id}`, getOperatorTournaments(id))))
  ).flatMap((t) => t ?? []);
  // List first: its entries carry live: true, operator entries never do.
  const seen = new Set<string>();
  const merged = [...dh, ...fromOps].filter((t) => !seen.has(t.id) && !!seen.add(t.id));
  return { fetchedAt: new Date().toISOString(), season, matches: attachLinks(matches, merged, k3) };
}

export async function getStandings(
  groupId: number,
  championship: string,
): Promise<{ fetchedAt: string; rows: StandingRow[] }> {
  "use cache";
  cacheLife("default");
  cacheTag("nuliga");
  const rows = parseStandings(await fetchText(nuliga.groupPage(championship, groupId)));
  return { fetchedAt: new Date().toISOString(), rows };
}

export async function getPlayerRanking(
  groupId: number,
  championship: string,
): Promise<{ fetchedAt: string; rows: PlayerRow[] }> {
  "use cache";
  cacheLife({ revalidate: 3600 });
  cacheTag("nuliga");
  const rows = parsePlayerRanking(await fetchText(nuliga.ranking("rankingPoints", championship, groupId)));
  return { fetchedAt: new Date().toISOString(), rows };
}

export async function getBest(
  type: "ranking180" | "rankingHighFinishes",
  groupId: number,
  championship: string,
): Promise<{ fetchedAt: string; rows: BestRow[] }> {
  "use cache";
  cacheLife({ revalidate: 3600 });
  cacheTag("nuliga");
  const rows = parseBestPerformances(await fetchText(nuliga.ranking(type, championship, groupId)));
  return { fetchedAt: new Date().toISOString(), rows };
}

export async function getReport(r: NonNullable<Match["report"]>): Promise<MatchReport> {
  "use cache";
  cacheTag("nuliga");
  const report = parseReport(await fetchText(nuliga.report(r)));
  // Approved reports no longer change.
  cacheLife({ revalidate: report.approved ? 86400 : 900 });
  return report;
}

export async function getVenueAddress(locationId: number): Promise<VenueAddress | null> {
  "use cache";
  cacheLife({ revalidate: 604800 });
  cacheTag("nuliga");
  return parseVenueAddress(await fetchText(nuliga.courtInfo(locationId)));
}
