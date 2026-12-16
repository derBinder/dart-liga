import { expect, test } from "vitest";
import manifest from "@/app/manifest";

test("manifest is a standalone German app with 192 and 512 icons", () => {
  const m = manifest();
  expect(m).toMatchObject({ display: "standalone", lang: "de", start_url: "/", theme_color: "#DC0D15" });
  expect(m.icons).toEqual([
    { src: "/icon/192", sizes: "192x192", type: "image/png" },
    { src: "/icon/512", sizes: "512x512", type: "image/png" },
  ]);
});
