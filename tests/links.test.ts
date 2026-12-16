import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  attachLinks,
  operatorsToQuery,
  parseDarthelferList,
  parseDarthelferOperator,
  parseK3Events,
} from "@/lib/liga/links";
import { parseClubMeetings } from "@/lib/liga/parse-club-meetings";
import { parseClubTeams } from "@/lib/liga/parse-club-teams";
import { ParseError, type ExternalLink } from "@/lib/liga/types";

const read = (f: string) => readFileSync(join(__dirname, "fixtures", f), "utf8");
const readJson = (f: string): unknown => JSON.parse(read(f));
const { teams } = parseClubTeams(read("clubTeams.html"));
const ms = parseClubMeetings(read("clubMeetings-season.html"), teams);
const FUERTH = "211752|ASV Fürth e.V. IV|TSG 08 Roth V";
const BIBERT = "211752|TSG 08 Roth V|ASV Darters Biberttal";

describe("links", () => {
  const dh = parseDarthelferList(readJson("darthelfer-tournaments.json"));
  const k3 = parseK3Events(readJson("k3-1674.json"));

  it("parses Darthelfer, 3K and operator lists", () => {
    expect(dh.find((t) => t.id === "a53fe99d-4549-4b67-bf5c-82ab774190fc")).toMatchObject({
      date: "2026-12-12",
      live: false,
      operatorId: "85ffd143-bab7-4328-9a15-db97fe38b2fb",
    });
    expect(k3.find((e) => e.id === 53588)).toEqual({
      id: 53588,
      dbId: 4,
      home: "TSG 08 Roth V",
      away: "ASV Darters Biberttal",
      date: "2027-01-10",
    });
    expect(
      parseDarthelferOperator(readJson("darthelfer-operator-fuerth.json")).some(
        (t) => t.title === "ASV Fürth e.V. IV vs. TSG 08 Roth V",
      ),
    ).toBe(true);
  });

  it("attaches links", () => {
    const linked = attachLinks(ms, dh, k3);
    expect(linked.find((m) => m.key === FUERTH)!.links).toEqual([
      {
        source: "darthelfer",
        url: "https://www.darthelfer.de/public/tournament/a53fe99d-4549-4b67-bf5c-82ab774190fc",
        live: false,
      },
    ]);
    expect(linked.find((m) => m.key === BIBERT)!.links).toEqual([
      { source: "3k", url: "https://portal.3k-darts.com/frontend/events/4/event/53588", live: false },
    ]);
    const live = attachLinks(
      ms,
      [{ id: "x", title: "ASV Fürth e.V. IV vs. TSG 08 Roth V", date: "2026-12-12", operatorId: "o", live: true }],
      [],
    );
    expect(live.find((m) => m.key === FUERTH)!.links[0]).toEqual({
      source: "darthelfer",
      url: "https://www.darthelfer.de/public/tournament/liveview/x",
      live: true,
    });
    expect(attachLinks(ms, [], []).every((m) => m.links.length === 0)).toBe(true);
  });

  it('maps 3K "TSG 08 Roth I" events to team I', () => {
    expect(k3.find((e) => e.id === 53551)).toEqual({
      id: 53551,
      dbId: 4,
      home: "TSG 08 Roth",
      away: "Dartdragons Moosbach",
      date: "2026-11-28",
    });
    const linked = attachLinks(ms, dh, k3).filter((m) => m.links.some((l) => l.url.endsWith("/53551")));
    expect(linked.map((m) => m.key.split("|").slice(1).join("|"))).toEqual(["TSG 08 Roth|Dartdragons Moosbach"]);
  });

  it("throws on a wrong top-level shape, skips bad entries", () => {
    expect(() => parseDarthelferList(null)).toThrow(ParseError);
    expect(() => parseDarthelferList({ error: "x" })).toThrow(ParseError);
    expect(() => parseDarthelferOperator({ foo: [] })).toThrow(ParseError);
    expect(() => parseK3Events({ foo: 1 })).toThrow(ParseError);
    expect(parseDarthelferList({ tournaments: [] })).toEqual([]);
    expect(parseDarthelferOperator({ allTournamentsNew: [] })).toEqual([]);
    expect(parseK3Events([{ foo: 1 }])).toEqual([]);
    expect(
      parseDarthelferList({
        tournaments: [{ id: "a", bezeichnung: "x", beginnString: "kaputt", eventOperatorId: "o" }, 5],
      }),
    ).toEqual([]);
  });

  it("selects operators to query", () => {
    const alf = (date: string, links: ExternalLink[] = []) => ({ ...ms[0], home: "DC Alfalter III", date, links });
    expect(operatorsToQuery([alf("2026-12-01")], "2026-12-12")).toEqual(["10734a83-3369-4ed9-a1ab-ab8372054808"]);
    expect(operatorsToQuery([alf("2026-10-01")], "2026-12-12")).toEqual([]);
    expect(
      operatorsToQuery([alf("2026-12-01", [{ source: "darthelfer", url: "u", live: false }])], "2026-12-12"),
    ).toEqual([]);
  });
});
