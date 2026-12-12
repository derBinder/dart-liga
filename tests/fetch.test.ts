import { afterEach, expect, it, vi } from 'vitest'
import { fetchText, orNull } from '@/lib/liga/fetch'

afterEach(() => vi.unstubAllGlobals())

it('sends German and app User-Agent headers', async () => {
  const fetch = vi.fn(async () => new Response('ok'))
  vi.stubGlobal('fetch', fetch)
  expect(await fetchText('https://example.test/')).toBe('ok')
  const headers = new Headers((fetch.mock.calls[0] as unknown as [string, RequestInit])[1].headers)
  expect(headers.get('accept-language')).toBe('de-DE')
  expect(headers.get('user-agent')).toMatch(/^TSG08RothDartApp\/1\.0/)
})

it('throws on HTTP errors', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response('boom', { status: 500 })))
  await expect(fetchText('https://example.test/')).rejects.toThrow()
})

it('orNull turns failures into null', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  expect(await orNull('t', Promise.reject(new Error('x')))).toBeNull()
  expect(await orNull('t', Promise.resolve(1))).toBe(1)
})
