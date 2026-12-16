import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  berlinToday,
  dateLabel,
  dayLabel,
  filterByTeam,
  groupPlayers,
  leaveMySeason,
  myTeamFirst,
  splitMatches,
  standLabel,
} from "@/lib/liga/client";
import { parseClubMeetings } from "@/lib/liga/parse-club-meetings";
import { parseClubTeams } from "@/lib/liga/parse-club-teams";

const read = (f: string) => readFileSync(join(__dirname, "fixtures", f), "utf8");
const { teams } = parseClubTeams(read("clubTeams.html"));
const ms = parseClubMeetings(read("clubMeetings-season.html"), teams);

describe("client logic", () => {
  it("berlinToday follows Europe/Berlin incl. DST", () => {
    expect(berlinToday(new Date("2026-12-13T22:30:00Z"))).toBe("2026-12-13");
    expect(berlinToday(new Date("2026-12-13T23:30:00Z"))).toBe("2026-12-14");
    expect(berlinToday(new Date("2027-03-28T00:30:00Z"))).toBe("2027-03-28");
    expect(berlinToday(new Date("2027-03-28T22:30:00Z"))).toBe("2027-03-29");
    expect(berlinToday(new Date("2026-10-25T22:30:00Z"))).toBe("2026-10-25");
  });

  it("splitMatches", () => {
    const { upcoming, results } = splitMatches(ms, "2026-12-12");
    expect(upcoming[0].key).toBe("211700|DSV Nürnberg II|TSG 08 Roth");
    expect(results[0].key).toBe("211752|ASV Fürth e.V. IV|TSG 08 Roth V");
    const overdue = { ...upcoming[0], key: "x", date: "2026-11-01", score: null };
    const s2 = splitMatches([overdue, upcoming[0]], "2026-12-12");
    expect(s2.upcoming.map((m) => m.key)).toEqual([upcoming[0].key]);
    expect(s2.results.map((m) => m.key)).toEqual(["x"]);
  });

  it("splitMatches sorts a match without time first on its day, whatever the input order", () => {
    const timed = { ...ms[0], key: "a", date: "2027-01-10", time: "19:00", score: null };
    const open = { ...timed, key: "b", time: null };
    for (const input of [
      [timed, open],
      [open, timed],
    ]) {
      expect(splitMatches(input, "2026-12-12").upcoming.map((m) => m.key)).toEqual(["b", "a"]);
      expect(splitMatches(input, "2027-02-01").results.map((m) => m.key)).toEqual(["a", "b"]);
    }
  });

  it("dayLabel", () => {
    expect(dayLabel("2026-12-12", "2026-12-12")).toBe("Heute");
    expect(dayLabel("2026-12-13", "2026-12-12")).toBe("Morgen");
    expect(dayLabel("2026-12-11", "2026-12-12")).toBe("Gestern");
    expect(dayLabel("2026-12-19", "2026-12-12")).toBe("Sa 19.12.");
    expect(dayLabel("2027-01-01", "2026-12-31")).toBe("Morgen");
  });

  it("dateLabel", () => {
    expect(dateLabel("2026-12-13", "19:00", true)).toBe("So 13.12.2026, 19:00");
    expect(dateLabel("2026-12-19", "20:00")).toBe("Sa 19.12. 20:00");
    expect(dateLabel("2026-12-19", null, true)).toBe("Sa 19.12.2026");
  });

  it("standLabel", () => {
    expect(standLabel("2026-12-12T20:40:00Z", new Date("2026-12-12T21:00:00Z"))).toEqual({
      text: "Stand 21:40",
      stale: false,
    });
    expect(standLabel("2026-12-11T20:40:00Z", new Date("2026-12-12T21:00:00Z"))).toEqual({
      text: "Stand 11.12., 21:40",
      stale: true,
    });
    expect(standLabel("2026-12-12T18:00:00Z", new Date("2026-12-12T21:00:00Z")).stale).toBe(true);
  });

  it("filterByTeam", () => {
    expect(filterByTeam(ms, "roth-5").every((m) => m.rothSlug === "roth-5")).toBe(true);
    expect(filterByTeam(ms, "alle")).toBe(ms);
  });

  it("myTeamFirst", () => {
    expect(myTeamFirst(teams, "roth-5").map((t) => t.slug)).toEqual([
      "roth-5",
      "roth-1",
      "roth-2",
      "roth-3",
      "roth-4",
      "roth-6",
    ]);
    expect(myTeamFirst(teams, "alle")).toBe(teams);
    expect(myTeamFirst(teams, "roth-9")).toBe(teams); // stored slug from an earlier season
  });

  it("groupPlayers: once per player at their best team, my team first, names A–Z", () => {
    const p = (personId: number, player: string, slug: string, points: number) => ({
      personId,
      player,
      slug,
      points,
      team: "",
      groupId: 0,
      league: "",
      rank: null,
      singles: "",
      doubles: "",
    });
    const groups = groupPlayers(
      [
        p(1, "Pusch, René", "roth-5", 8),
        p(2, "Binder, Felix", "roth-5", 29),
        p(2, "Binder, Felix", "roth-4", 3),
        p(3, "Lang, Patrick", "roth-1", 5),
        p(3, "Lang, Patrick", "roth-2", 5),
      ],
      teams,
      "roth-5",
    );
    expect(groups.map((g) => [g.team.slug, g.players.map((x) => x.player)])).toEqual([
      ["roth-5", ["Binder, Felix", "Pusch, René"]],
      ["roth-1", ["Lang, Patrick"]], // tie: earlier team wins; teams without players drop out
    ]);
    expect(groupPlayers([], teams, "alle")).toEqual([]);
  });
  it("decides when a /meine-saison page moves to the player page", () => {
    // first look after mount: only the stored choice stays
    expect(leaveMySeason(7, 7, true)).toBe(false);
    expect(leaveMySeason(7, 8, true)).toBe(true);
    expect(leaveMySeason(7, null, true)).toBe(true);
    // later: another player stored (other tab) moves it, a cleared choice (ChooseOther) does not
    expect(leaveMySeason(7, 8, false)).toBe(true);
    expect(leaveMySeason(7, null, false)).toBe(false);
    expect(leaveMySeason(7, 7, false)).toBe(false);
  });
});
