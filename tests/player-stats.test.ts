import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseClubMeetings } from "@/lib/liga/parse-club-meetings";
import { parseClubTeams } from "@/lib/liga/parse-club-teams";
import { parsePlayerSeason } from "@/lib/liga/parse-player";
import { bestItems, leagueBlocks, matchDays, scoreOutcome } from "@/lib/liga/player-stats";

const read = (f: string) => readFileSync(join(__dirname, "fixtures", f), "utf8");
const s = parsePlayerSeason(read("playerPortrait-2493102.html"));
const matches = parseClubMeetings(read("clubMeetings-season.html"), parseClubTeams(read("clubTeams.html")).teams);

describe("player-stats", () => {
  it("tallies the season", () => {
    expect(leagueBlocks(s.games)).toEqual([
      {
        groupId: 211752,
        league: "5. Bezirksliga G",
        games: 26,
        singles: { won: 9, lost: 4, legs: "32:17" },
        doubles: { won: 10, lost: 3, legs: "34:18" },
      },
    ]);
  });
  it("lists match days newest first with their match", () => {
    const days = matchDays(s.games, matches);
    expect(days).toHaveLength(7);
    expect(days[0].date).toBe("2026-12-12");
    expect(days.at(-1)!.date).toBe("2026-09-20");
    const d = days.find((x) => x.date === "2026-12-05")!;
    expect(d.match!.key).toBe("211752|Dartfreunde Wassermungenau|TSG 08 Roth V");
    expect(d.games).toHaveLength(4);
  });
  it("splits blocks per league", () => {
    const games = s.games.map((g, i) => (i < 2 ? { ...g, groupId: 211700, league: "1. Bezirksliga" } : g));
    expect(leagueBlocks(games)).toEqual([
      {
        groupId: 211752,
        league: "5. Bezirksliga G",
        games: 24,
        singles: { won: 7, lost: 4, legs: "26:17" },
        doubles: { won: 10, lost: 3, legs: "34:18" },
      },
      {
        groupId: 211700,
        league: "1. Bezirksliga",
        games: 2,
        singles: { won: 2, lost: 0, legs: "6:0" },
        doubles: { won: 0, lost: 0, legs: "0:0" },
      },
    ]);
  });
  it("keeps a doubles-only day", () => {
    const games = s.games.filter((g) => !(g.kind === "single" && g.date === "2026-12-12"));
    const d = matchDays(games, matches).find((x) => x.date === "2026-12-12")!;
    expect(d.games).toHaveLength(2);
    expect(d.teamResult).toBe("8:4");
    expect(d.match).not.toBeNull();
    expect(d.opponentTeam).toBe("ASV Fürth e.V. IV");
    expect(matchDays(games, []).find((x) => x.date === "2026-12-12")!.opponentTeam).toBeNull();
  });
  it("sums best performances", () => {
    expect(bestItems(s.best.single)).toEqual([
      { label: "180er", value: "2×", partner: null },
      { label: "High Finish", value: "106", partner: null },
      { label: "Low Darts", value: "2× 20", partner: null },
    ]);
    expect(bestItems(s.best.double)).toEqual([{ label: "Low Darts", value: "1× 18", partner: "Binder, Felix" }]);
  });
  it("reads S/U/N from a Roth-view score", () => {
    expect(["8:4", "3:9", "6:6", null, "–"].map(scoreOutcome)).toEqual(["S", "N", "U", null, null]);
  });
});
