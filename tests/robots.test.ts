import { expect, test } from "vitest";
import robots from "@/app/robots";

test("robots disallows everything", () => {
  expect(robots()).toEqual({ rules: { userAgent: "*", disallow: "/" } });
});
