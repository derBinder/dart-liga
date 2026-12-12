import { readFileSync } from "node:fs";
import { expect, test } from "vitest";

test("clubTeams fixture is readable", () => {
  const html = readFileSync("tests/fixtures/clubTeams.html", "utf8");
  expect(html).toContain("Mittelfranken 2026/27");
});
