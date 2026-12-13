// Uncached on purpose: the 'use cache' scopes live in data.ts, so this stays testable in Vitest.
export async function fetchText(url: string): Promise<string> {
  const app = process.env.APP_URL
  const res = await fetch(url, {
    headers: { 'accept-language': 'de-DE', 'user-agent': `TSG08RothDartApp/1.0${app ? ` (+${app})` : ''}` },
    signal: AbortSignal.timeout(10_000),
  })
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`)
  return res.text()
}

export const fetchJson = async (url: string): Promise<unknown> => JSON.parse(await fetchText(url))

export async function orNull<T>(label: string, p: Promise<T>): Promise<T | null> {
  try {
    return await p
  } catch (e) {
    // in production a message crossing 'use cache' is generic; the digest links it to the server log
    console.warn(`[liga] side source failed: ${label}`, (e as { digest?: string } | null)?.digest, e instanceof Error ? e.message : e)
    return null
  }
}
