import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseClubMeetings } from "@/lib/liga/parse-club-meetings";
import { parseClubTeams } from "@/lib/liga/parse-club-teams";
import { ParseError } from "@/lib/liga/types";

const read = (f: string) => readFileSync(join(__dirname, "fixtures", f), "utf8");

describe("parseClubTeams", () => {
  const season = parseClubTeams(read("clubTeams.html"));

  it("reads the Mittelfranken league season", () => {
    expect(season).toMatchObject({
      label: "Mittelfranken 2026/27",
      championship: "MFr 2026/27",
      from: "2026-07-01",
      to: "2027-06-30",
    });
    expect(season.teams.map((t) => t.groupId)).toEqual([211700, 211748, 211773, 211749, 211752, 211751]);
    expect(season.teams[0]).toEqual({
      name: "TSG 08 Roth",
      numeral: "I",
      slug: "roth-1",
      league: "1. Bezirksliga",
      groupId: 211700,
      rank: 5,
      points: "5:7",
    });
    expect(season.teams[4]).toMatchObject({
      name: "TSG 08 Roth V",
      league: "5. Bezirksliga G",
      groupId: 211752,
      rank: 1,
      points: "12:2",
    });
  });

  it("keeps no personal data", () => {
    expect(JSON.stringify(season)).not.toContain("Friedrich");
  });

  it("throws without a matching section", () => {
    expect(() => parseClubTeams("<html></html>")).toThrow(ParseError);
  });
});

describe("parseClubMeetings", () => {
  const { teams } = parseClubTeams(read("clubTeams.html"));
  const ms = parseClubMeetings(read("clubMeetings-season.html"), teams);

  it("drops cup rows", () => {
    expect(ms).toHaveLength(98);
    expect(ms.filter((m) => m.score).length).toBe(41);
    expect(ms.filter((m) => m.score && !m.approved).length).toBe(4);
    expect(ms.every((m) => m.links.length === 0)).toBe(true);
  });

  it("parses a played, unapproved away match", () => {
    const fuerth = ms.find((m) => m.key === "211752|ASV Fürth e.V. IV|TSG 08 Roth V")!;
    expect(fuerth).toMatchObject({
      date: "2026-12-12",
      time: "15:00",
      rothSlug: "roth-5",
      rothIsHome: false,
      score: { home: 4, away: 8 },
      approved: false,
      report: { meetingId: 6113258, championship: "MFr 2026/27", groupId: 211752 },
    });
  });

  it("parses a rescheduled match with venue", () => {
    const dsv = ms.find((m) => m.key === "211700|DSV Nürnberg II|TSG 08 Roth")!;
    expect(dsv).toMatchObject({
      date: "2026-12-13",
      time: "19:00",
      rescheduledFrom: { date: "2026-12-19", time: "20:00" },
      venue: { code: "09060420", name: "Dart Inn", locationId: 21827 },
      score: null,
      report: null,
      rothSlug: "roth-1",
    });
  });

  it("inherits the date on continuation rows", () => {
    expect(ms.find((m) => m.key === "211773|Finnigan's Harp Nbg. V|TSG 08 Roth III")!.date).toBe("2026-12-11");
  });

  it("handles the empty page and rejects garbage", () => {
    expect(parseClubMeetings(read("clubMeetings-empty.html"), teams)).toEqual([]);
    expect(() => parseClubMeetings("<html><body>Wartung</body></html>", teams)).toThrow(ParseError);
  });

  it("rejects a page with only the search form", () => {
    expect(() => parseClubMeetings('<html><body><form class="search-query"></form></body></html>', teams)).toThrow(
      ParseError,
    );
  });

  it("reads NA/W markers and ignores unknown ones", () => {
    const row = (m: string) =>
      `<tr><td>Sa</td><td>12.12.2026</td><td>19:00</td><td></td><td>5. Bezirksliga</td><td>TSG 08 Roth V</td><td>Gegner</td><td></td><td>&nbsp;</td><td>${m}</td><td></td></tr>`;
    const html = `<table class="result-set"><tr><th>Tag</th><th>Datum</th><th>Zeit</th><th>Ort</th><th>Liga</th><th>Heimmannschaft</th><th>Gastmannschaft</th><th>Spiele</th><th></th><th></th><th></th></tr>${["NA", "W", "X"].map(row).join("")}</table>`;
    expect(parseClubMeetings(html, teams).map((m) => m.marker)).toEqual(["NA", "W", null]);
  });
});
