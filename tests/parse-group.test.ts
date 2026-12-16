import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "node-html-parser";
import { describe, expect, it } from "vitest";
import {
  parseBestPerformances,
  parseBestTable,
  parsePlayerRanking,
  parseStandings,
  rothBest,
  rothPlayers,
} from "@/lib/liga/parse-group";
import { ParseError } from "@/lib/liga/types";

const read = (f: string) => readFileSync(join(__dirname, "fixtures", f), "utf8");

describe("parse-group", () => {
  it("parses standings", () => {
    const st = parseStandings(read("groupPage-211752.html"));
    expect(st).toHaveLength(9);
    expect(st[0]).toEqual({
      rank: 1,
      team: "TSG 08 Roth V",
      played: 7,
      won: 6,
      drawn: 0,
      lost: 1,
      games: "56:28",
      diff: "+28",
      legs: "199:132",
      points: "12:2",
      marker: "up",
    });
  });

  it("parses player ranking", () => {
    const pr = parsePlayerRanking(read("rankingPoints-211752.html"));
    expect(pr).toHaveLength(65);
    const roth = rothPlayers(pr);
    expect(roth).toHaveLength(6);
    expect(roth.every((p) => p.team === "TSG 08 Roth V")).toBe(true);
    expect(roth[0]).toMatchObject({
      rank: 1,
      player: "Binder, Felix",
      team: "TSG 08 Roth V",
      singles: "10:1",
      doubles: "9:2",
      points: 29,
    });
    expect(roth[0].personId).toEqual(expect.any(Number));
    expect(pr.find((p) => p.player === "Vogel, Devin")!.rank).toBeNull(); // parser keeps nuLiga's empty cell
    expect(roth.map((p) => [p.player, p.rank])).toEqual([
      ["Binder, Felix", 1],
      ["Friedrich, Frank", 3],
      ["Vogel, Devin", 5],
      ["Wiedbrauck, Fabian", 11],
      ["Pusch, René", 33],
      ["Burkhartsmaier, Lukas", 46],
    ]);
    expect(rothPlayers([{ ...roth[0], rank: null }])[0].rank).toBeNull(); // leading tie has nothing to inherit
  });

  it("parses best performances", () => {
    const hf = parseBestPerformances(read("rankingHighFinishes-211752.html"));
    expect(hf.filter((b) => b.team === "TSG 08 Roth V")[0]).toMatchObject({
      count: 1,
      value: 108,
      player: "Wiedbrauck, Fabian",
      team: "TSG 08 Roth V",
    });
    expect(hf.filter((b) => b.personId === 2500459)).toHaveLength(4);
    const b180 = parseBestPerformances(read("ranking180-211700.html"));
    expect(b180.find((b) => b.team === "TSG 08 Roth")).toMatchObject({
      count: 7,
      value: 180,
      player: "Krasniqi, Armend",
      team: "TSG 08 Roth",
    });
    expect(b180.filter((b) => b.personId === 2475219)).toHaveLength(2);
    expect(rothBest(b180).every((b) => b.team.startsWith("TSG 08 Roth"))).toBe(true);
    expect(parseBestPerformances("<p>Keine Bestleistungen erzielt.</p>")).toEqual([]);
  });

  it("joins doubles names in a best table", () => {
    const a = (id: number, n: string) => `<a href="/x?person=${id}">${n}</a>`;
    const table = parse(`<table><tr><th>Anzahl</th><th>Wert</th><th>Spieler</th><th>Mannschaft</th></tr>
      <tr><td>1</td><td>20</td><td>${a(1, "Gelencser, Patrick")}<br>${a(2, "Momenté, Oliver")}</td><td>Dartkings Rohr</td></tr>
      <tr><td>1</td><td>20</td><td>${a(1, "Gelencser, Patrick")}</td><td>Dartkings Rohr</td></tr>
      <tr><td>1</td><td>18</td><td>Ohne Link</td><td>Dartkings Rohr</td></tr></table>`).querySelector("table")!;
    expect(parseBestTable(table).map((r) => r.player)).toEqual([
      "Gelencser, Patrick / Momenté, Oliver",
      "Gelencser, Patrick",
      "Ohne Link",
    ]);
  });

  it("merges duplicate roth rows", () => {
    expect(
      rothBest([
        { count: 1, value: 180, personId: 1, player: "A", team: "TSG 08 Roth" },
        { count: 2, value: 180, personId: 1, player: "A", team: "TSG 08 Roth II" },
      ]),
    ).toEqual([{ count: 2, value: 180, personId: 1, player: "A", team: "TSG 08 Roth II" }]);
  });

  it("throws on broken pages", () => {
    expect(() => parseStandings("<html></html>")).toThrow(ParseError);
    expect(() => parsePlayerRanking("<html></html>")).toThrow(ParseError);
    expect(() => parseBestPerformances("<html></html>")).toThrow(ParseError);
    expect(() => parseBestPerformances("<p>Keine Verbindung</p>")).toThrow(ParseError);
  });
});
