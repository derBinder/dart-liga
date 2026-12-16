import { expect, it } from "vitest";
import { BASE, nuliga, seasonOf } from "@/lib/liga/urls";

it("builds nuLiga URLs", () => {
  expect(nuliga.clubInfo()).toBe(`${BASE}/clubInfoDisplay?club=2362`);
  expect(nuliga.clubMeetings("2026-07-01", "2027-06-30")).toBe(
    `${BASE}/clubMeetings?club=2362&searchType=1&searchTimeRangeFrom=01.07.2026&searchTimeRangeTo=30.06.2027`,
  );
  expect(nuliga.groupPage("MFr 2026/27", 211752)).toBe(`${BASE}/groupPage?championship=MFr+2026%2F27&group=211752`);
  expect(nuliga.ranking("ranking180", "MFr 2026/27", 211700)).toBe(
    `${BASE}/groupPortrait?site=GroupPortraitPage&displayTyp=gesamt&type=ranking180&championship=MFr+2026%2F27&group=211700`,
  );
  expect(nuliga.report({ meetingId: 6112155, championship: "MFr 2026/27", groupId: 211773 })).toBe(
    `${BASE}/clubMeetingReport?meeting=6112155&championship=MFr+2026%2F27&club=2362&group=211773`,
  );
  expect(nuliga.playerPortrait("2026/27", 2493102)).toBe(
    `${BASE}/playerPortrait?federation=BDV&season=2026%2F27&person=2493102`,
  );
});

it("extracts the season from a championship", () => {
  expect(seasonOf("MFr 2026/27")).toBe("2026/27");
});
