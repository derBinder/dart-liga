import { BASE } from "./urls";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// nuLiga answers parallel requests now and then with an error page ("Wert fehlt", ~1 in 10),
// one request at a time never did (14.12.2026). So nuLiga requests queue up per process.
// On globalThis, so every copy of this module in the server bundles shares the one queue.
const shared = globalThis as { nuligaQueue?: Promise<unknown> };
function oneAtATime<T>(task: () => Promise<T>): Promise<T> {
  const run = (shared.nuligaQueue ?? Promise.resolve()).then(task, task);
  shared.nuligaQueue = run.catch(() => {});
  return run;
}

async function get(url: string): Promise<string> {
  const app = process.env.APP_URL;
  const res = await fetch(url, {
    headers: { "accept-language": "de-DE", "user-agent": `TSG08RothDartApp/1.0${app ? ` (+${app})` : ""}` },
    // Caching happens in the 'use cache' scopes (data.ts). Next's fetch cache would also keep a nuLiga
    // error page (HTTP 200) for 15 minutes and across builds, so every retry and build got it back.
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.text();
}

// Uncached on purpose: the 'use cache' scopes live in data.ts, so this stays testable in Vitest.
export async function fetchText(url: string): Promise<string> {
  if (!url.startsWith(BASE)) return get(url);
  for (let attempt = 1; ; attempt++) {
    const text = await oneAtATime(() => get(url));
    if (!text.includes("nuLiga - Fehlermeldung")) return text;
    if (attempt === 3) throw new Error(`nuLiga-Fehlerseite for ${url}`);
    // other build workers have their own queue; a random wait spreads the retries apart
    await sleep(500 * attempt + Math.random() * 1000);
  }
}

export const fetchJson = async (url: string): Promise<unknown> => JSON.parse(await fetchText(url));

export async function orNull<T>(label: string, p: Promise<T>): Promise<T | null> {
  try {
    return await p;
  } catch (e) {
    // in production a message crossing 'use cache' is generic; the digest links it to the server log
    console.warn(
      `[liga] side source failed: ${label}`,
      (e as { digest?: string } | null)?.digest,
      e instanceof Error ? e.message : e,
    );
    return null;
  }
}
