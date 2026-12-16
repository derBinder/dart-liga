import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseReport, parseVenueAddress } from "@/lib/liga/parse-report";
import { ParseError } from "@/lib/liga/types";

const read = (f: string) => readFileSync(join(__dirname, "fixtures", f), "utf8");

describe("parse-report", () => {
  const r = parseReport(read("report-6113252.html"));
  it("parses header, games and approval", () => {
    expect(r).toMatchObject({
      home: "Dartfreunde Wassermungenau",
      away: "TSG 08 Roth V",
      result: "9:3",
      legs: "31:15",
      approved: true,
    });
    expect(r.games).toHaveLength(12);
    expect(r.games[0]).toEqual({
      pos: "1-1",
      home: [{ name: "Selz, Fabian", personId: 2548366, roth: false }],
      away: [{ name: "Friedrich, Frank", personId: 2493102, roth: true }],
      legs: "3:1",
      winner: "home",
    });
    expect(r.games.find((g) => g.pos === "D1-D1")!.home.map((p) => p.name)).toEqual([
      "Endner, Markus",
      "Wagner, Andreas",
    ]);
    expect(r.games.find((g) => g.pos === "D1-D1")).toMatchObject({
      home: [
        { personId: 2547705, roth: false },
        { personId: 2548945, roth: false },
      ],
      away: [
        { name: "Friedrich, Frank", personId: 2493102, roth: true },
        { name: "Pusch, René", personId: 2532984, roth: true },
      ],
    });
    expect(r.games.find((g) => g.pos === "D4-D4")!.winner).toBe("away");
  });
  it("an unapproved report is not approved", () => {
    const html = read("report-6113252.html").replace(
      "Spielbericht durch Spielleiter genehmigt.",
      "Spielbericht noch nicht genehmigt.",
    );
    expect(parseReport(html).approved).toBe(false);
  });
  it("parses best performances", () => {
    expect(r.highFinishes).toHaveLength(1);
    expect(r.highFinishes[0]).toMatchObject({
      count: 1,
      value: 108,
      player: "Endner, Markus",
      team: "Dartfreunde Wassermungenau",
    });
    expect(r.oneEighties).toEqual([]);
    expect(r.lowDarts).toEqual([]);
  });
  it("throws on a page without games table", () => {
    expect(() => parseReport("<html><h2>Spielbericht</h2></html>")).toThrow(ParseError);
  });
  it("throws when a best section has neither table nor exact empty text", () => {
    const html = read("report-6113252.html").replace("Keine Bestleistungen erzielt.", "Keine Bestleistungen");
    expect(() => parseReport(html)).toThrow(ParseError);
  });
  it("parses venue address", () => {
    expect(parseVenueAddress(read("courtInfo-23110.html"))).toEqual({
      street: "Ostring 28",
      zip: "91154",
      city: "Roth",
    });
    expect(parseVenueAddress("<html></html>")).toBeNull();
  });
});
