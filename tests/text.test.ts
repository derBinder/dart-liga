import { describe, expect, it } from "vitest";
import { germanDateToIso, normalizeName, outcome, rothTeamOf, slugOf } from "@/lib/liga/text";
import { ParseError } from "@/lib/liga/types";
import type { Match } from "@/lib/liga/types";

const m = (
  home: string,
  away: string,
  score: Match["score"],
  marker: Match["marker"] = null,
  rothIsHome = true,
): Match => ({
  key: `1|${home}|${away}`,
  groupId: 1,
  league: "L",
  date: "2026-12-13",
  time: null,
  rescheduledFrom: null,
  venue: null,
  home,
  away,
  rothSlug: "roth-1",
  rothIsHome,
  score,
  marker,
  approved: true,
  report: null,
  links: [],
});

describe("text helpers", () => {
  it("normalizeName", () => {
    expect(normalizeName("Anarchy 05  III ")).toBe("Anarchy 05 III");
    expect(normalizeName("1. ‎FC Pleinfeld")).toBe("1. FC Pleinfeld");
    expect(normalizeName("O'Neil  Darts")).toBe("O'Neil Darts");
  });
  it("rothTeamOf", () => {
    expect(rothTeamOf("TSG 08 Roth")).toBe("I");
    expect(rothTeamOf("TSG 08 Roth II")).toBe("II");
    expect(rothTeamOf("TSG 08 Roth  VI ")).toBe("VI");
    expect(rothTeamOf("TSG 08 Rothenburg")).toBeNull();
    expect(rothTeamOf("TSG 08 Roth VII")).toBeNull();
  });
  it("slugOf", () => {
    expect(slugOf("I")).toBe("roth-1");
    expect(slugOf("V")).toBe("roth-5");
    expect(slugOf("VI")).toBe("roth-6");
  });
  it("germanDateToIso", () => {
    expect(germanDateToIso("13.12.2026")).toBe("2026-12-13");
    expect(germanDateToIso("1.2.2027")).toBe("2027-02-01");
    expect(() => germanDateToIso("")).toThrow(ParseError);
    expect(() => germanDateToIso("13.12.26")).toThrow(ParseError);
  });
  it("outcome", () => {
    expect(outcome(m("X", "TSG 08 Roth", { home: 4, away: 8 }, null, false))).toBe("S");
    expect(outcome(m("TSG 08 Roth", "X", { home: 6, away: 6 }))).toBe("U");
    expect(outcome(m("TSG 08 Roth", "X", { home: 1, away: 11 }))).toBe("N");
    expect(outcome(m("TSG 08 Roth", "X", { home: 8, away: 4 }, "NA"))).toBeNull();
    expect(outcome(m("TSG 08 Roth", "X", null))).toBeNull();
  });
});
