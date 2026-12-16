import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { parsePlayerSeason } from "@/lib/liga/parse-player";
import { ParseError } from "@/lib/liga/types";

const read = (f: string) => readFileSync(join(__dirname, "fixtures", f), "utf8");
const html = read("playerPortrait-2493102.html");

describe("parse-player", () => {
  const s = parsePlayerSeason(html);
  const singles = s.games.filter((g) => g.kind === "single"),
    doubles = s.games.filter((g) => g.kind === "double");

  it("parses name, club and game counts", () => {
    expect(s.name).toBe("Friedrich, Frank");
    expect(s.isRoth).toBe(true);
    expect(singles).toHaveLength(13);
    expect(singles.filter((g) => g.won)).toHaveLength(9);
    expect(doubles).toHaveLength(13);
    expect(doubles.filter((g) => g.won)).toHaveLength(10);
  });
  it("parses singles and inherits empty cells", () => {
    expect(singles[0]).toEqual({
      kind: "single",
      date: "2026-09-20",
      meetingId: 6113274,
      groupId: 211752,
      league: "5. Bezirksliga G",
      round: "Vorrunde",
      opponents: ["Arnold, Christian"],
      partner: null,
      opponentTeam: "DC Alfalter III",
      teamResult: "11:1",
      legs: "3:0",
      won: true,
    });
    expect(singles[1]).toMatchObject({
      date: "2026-09-20",
      meetingId: 6113274,
      opponents: ["Wälzlein, Markus"],
      opponentTeam: "DC Alfalter III",
      teamResult: "11:1",
    });
  });
  it("parses doubles with two opponents", () => {
    expect(doubles.find((g) => g.date === "2026-12-05" && !g.won)).toMatchObject({
      partner: "Pusch, René",
      opponents: ["Endner, Markus", "Wagner, Andreas"],
      legs: "0:3",
      opponentTeam: null,
      teamResult: "3:9",
    });
  });
  it("parses best performances", () => {
    expect(s.best.single).toEqual({
      oneEighties: [{ count: 2, value: 180, partner: null }],
      highFinishes: [{ count: 1, value: 106, partner: null }],
      lowDarts: [{ count: 2, value: 20, partner: null }],
    });
    expect(s.best.double.lowDarts).toEqual([
      { count: 1, value: 18, partner: "Binder, Felix" },
      { count: 1, value: 19, partner: "Binder, Felix" },
    ]);
    expect(s.best.double.oneEighties).toEqual([]);
  });
  it("assigns games after a second subheading to it", () => {
    const at = html.lastIndexOf("<tr>", html.indexOf("12.12.2026"));
    const row = '<tr><td colspan="11"><h2>5. Bezirksliga G&nbsp;(Rückrunde)</h2></td></tr>';
    const r = parsePlayerSeason(html.slice(0, at) + row + html.slice(at));
    const single = r.games.filter((g) => g.kind === "single");
    expect(single).toHaveLength(13);
    expect(single.filter((g) => g.date === "2026-12-12").map((g) => g.round)).toEqual(["Rückrunde", "Rückrunde"]);
  });
  it("returns no games when the sections are missing", () => {
    const from = html.indexOf("<h2>Einzel-Spiele</h2>"),
      to = html.lastIndexOf("<h2>", html.indexOf("Bestleistungen 180er"));
    expect(parsePlayerSeason(html.slice(0, from) + html.slice(to)).games).toEqual([]);
  });
  it("keeps a game without opponent link", () => {
    const r = parsePlayerSeason(html.replace(/<a [^>]*>Arnold, Christian<\/a>/, ""));
    const single = r.games.filter((g) => g.kind === "single");
    expect(single).toHaveLength(13);
    expect(single[0]).toMatchObject({ date: "2026-09-20", opponents: [], legs: "3:0", teamResult: "11:1" });
  });
  it("skips a game with unreadable sets but keeps its day", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const r = parsePlayerSeason(html.replace("<td>3:0</td>", "<td>w.o.</td>"));
    const single = r.games.filter((g) => g.kind === "single");
    expect(single).toHaveLength(12);
    expect(single[0]).toMatchObject({
      date: "2026-09-20",
      meetingId: 6113274,
      groupId: 211752,
      teamResult: "11:1",
      opponentTeam: "DC Alfalter III",
      opponents: ["Wälzlein, Markus"],
    });
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("2026-09-20"));
    warn.mockRestore();
  });
  it("throws when no game of a table is readable", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(() => parsePlayerSeason(html.replace(/<td>\d:\d<\/td>/g, "<td>&nbsp;</td>"))).toThrow(ParseError);
    warn.mockRestore();
  });
  it("keeps a season whose only game is a walkover", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const page = `<h1>Spielsaison 2026/27<br />Turn- und Sportgemeinschaft 08 Roth e.V.<br />Neu, Nina</h1>
      <h2>Einzel-Spiele</h2><table><tr><td>20.09.2026</td><td><a href="p?person=1">Arnold, Christian</a></td>
      <td>&nbsp;</td><td>w.o.</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td><td>DC Alfalter III</td>
      <td><a href="r?meeting=1&amp;group=2">11:1</a></td></tr></table>`;
    const r = parsePlayerSeason(page);
    expect(r).toMatchObject({ name: "Neu, Nina", isRoth: true, games: [] });
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("(kampflos)"));
    warn.mockRestore();
  });
  it("keeps a season whose games are all walkovers", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const r = parsePlayerSeason(html.replace(/<td>\d:\d<\/td>/g, "<td>w.o.</td>"));
    expect(r.games).toEqual([]);
    warn.mockRestore();
  });
  it("throws when the sets change format, instead of reading them as walkovers", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(() => parsePlayerSeason(html.replace(/<td>(\d):(\d)<\/td>/g, "<td>$1 - $2</td>"))).toThrow(ParseError);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining("(Sätze unlesbar)"));
    warn.mockRestore();
  });
  it("does not carry a day result into the next day", () => {
    const r = parsePlayerSeason(html.replace(/<a [^>]*meeting=6113256[^>]*>9:3<\/a>/, ""));
    const day = r.games.filter((g) => g.kind === "single" && g.date === "2026-09-26");
    expect(day.length).toBeGreaterThan(0);
    for (const g of day) expect(g).toMatchObject({ meetingId: null, groupId: null, teamResult: null });
  });
  it("flags other clubs", () => {
    expect(parsePlayerSeason(html.replace("Turn- und Sportgemeinschaft 08 Roth e.V.", "DC Alfalter e.V.")).isRoth).toBe(
      false,
    );
  });
  it("throws without a player name", () => {
    expect(() => parsePlayerSeason("<html><h2>Einzel-Spiele</h2></html>")).toThrow(ParseError);
  });
});
