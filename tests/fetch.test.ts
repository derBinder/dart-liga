import { afterEach, expect, it, vi } from "vitest";
import { fetchText, orNull } from "@/lib/liga/fetch";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it("sends German and app User-Agent headers", async () => {
  const fetch = vi.fn(async () => new Response("ok"));
  vi.stubGlobal("fetch", fetch);
  expect(await fetchText("https://example.test/")).toBe("ok");
  const init = (fetch.mock.calls[0] as unknown as [string, RequestInit])[1];
  expect(init.cache).toBe("no-store"); // Next's fetch cache would keep nuLiga error pages
  const headers = new Headers(init.headers);
  expect(headers.get("accept-language")).toBe("de-DE");
  expect(headers.get("user-agent")).toMatch(/^TSG08RothDartApp\/1\.0/);
});

it("throws on HTTP errors", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response("boom", { status: 500 })),
  );
  await expect(fetchText("https://example.test/")).rejects.toThrow();
});

it("orNull turns failures into null", async () => {
  vi.spyOn(console, "warn").mockImplementation(() => {});
  expect(await orNull("t", Promise.reject(new Error("x")))).toBeNull();
  expect(await orNull("t", Promise.resolve(1))).toBe(1);
});

const NULIGA = "https://bdv-dart.liga.nu/cgi-bin/WebObjects/nuLigaDARTDE.woa/wa/groupPortrait?group=1";
const ERROR_PAGE = "<title>nuLiga - Fehlermeldung</title> Fehler: Wert fehlt";

it("retries a nuLiga error page", async () => {
  vi.useFakeTimers();
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(new Response(ERROR_PAGE))
    .mockResolvedValueOnce(new Response('<table class="result-set">'));
  vi.stubGlobal("fetch", fetch);
  const p = fetchText(NULIGA);
  await vi.runAllTimersAsync();
  expect(await p).toBe('<table class="result-set">');
  expect(fetch).toHaveBeenCalledTimes(2);
});

it("throws when nuLiga keeps answering with its error page", async () => {
  vi.useFakeTimers();
  const fetch = vi.fn(async () => new Response(ERROR_PAGE));
  vi.stubGlobal("fetch", fetch);
  const p = expect(fetchText(NULIGA)).rejects.toThrow("nuLiga-Fehlerseite");
  await vi.runAllTimersAsync();
  await p;
  expect(fetch).toHaveBeenCalledTimes(3);
});

it("sends nuLiga requests one at a time", async () => {
  let open = 0,
    most = 0;
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => {
      most = Math.max(most, ++open);
      await new Promise((r) => setTimeout(r, 5));
      open--;
      return new Response("ok");
    }),
  );
  expect(await Promise.all([1, 2, 3].map(() => fetchText(NULIGA)))).toEqual(["ok", "ok", "ok"]);
  expect(most).toBe(1);
});

it("keeps the queue going after a failed nuLiga request", async () => {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValue(new Response("ok")));
  const [a, b] = await Promise.allSettled([fetchText(NULIGA), fetchText(NULIGA)]);
  expect(a.status).toBe("rejected");
  expect(b).toEqual({ status: "fulfilled", value: "ok" });
});

it("does not queue other hosts", async () => {
  let open = 0,
    most = 0;
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => {
      most = Math.max(most, ++open);
      await new Promise((r) => setTimeout(r, 5));
      open--;
      return new Response("ok");
    }),
  );
  await Promise.all([1, 2, 3].map(() => fetchText("https://example.test/")));
  expect(most).toBe(3);
});
