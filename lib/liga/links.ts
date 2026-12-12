import { DARTHELFER_OPERATORS } from './darthelfer-operators'
import { germanDateToIso, normalizeName } from './text'
import type { ExternalLink, Match } from './types'

export interface DhTournament { id: string; title: string; date: string; operatorId: string; live: boolean }
export interface K3Event { id: number; dbId: number; home: string; away: string; date: string }

const rec = (v: unknown): Record<string, unknown> | null =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])

function toDh(items: unknown, live: boolean): DhTournament[] {
  return list(items).flatMap(raw => {
    const t = rec(raw)
    if (!t || typeof t.id !== 'string' || typeof t.bezeichnung !== 'string' || typeof t.beginnString !== 'string') return []
    try {
      return [{ id: t.id, title: t.bezeichnung, date: germanDateToIso(t.beginnString), operatorId: String(t.eventOperatorId ?? ''), live }]
    } catch {
      return [] // untrusted JSON: skip bad entries
    }
  })
}

export function parseDarthelferList(json: unknown): DhTournament[] {
  const o = rec(json)
  if (!o) return []
  const seen = new Set<string>()
  return [...toDh(o.liveTournaments, true), ...toDh(o.tournaments, false)].filter(t => !seen.has(t.id) && !!seen.add(t.id))
}

export function parseDarthelferOperator(json: unknown): DhTournament[] {
  const o = rec(json)
  if (!o) return []
  return [o.allTournamentsNew, o.allTournamentsStarted, o.allTournamentsClosed].flatMap(a => toDh(a, false))
}

const berlinDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin' })
const K3_NAME = /^TSG 08 Roth(?: (I|II|III|IV|V|VI))? - (.+)$/

export function parseK3Events(json: unknown): K3Event[] {
  return list(json).flatMap(raw => {
    const e = rec(raw)
    if (!e || e.eventTypeCd !== 'LEAGUE' || typeof e.name !== 'string' || typeof e.id !== 'number' || typeof e.dbId !== 'number') return []
    const m = K3_NAME.exec(normalizeName(e.name))
    const d = new Date(String(e.datetime))
    if (!m || isNaN(d.getTime())) return []
    return [{ id: e.id, dbId: e.dbId, home: m[1] && m[1] !== 'I' ? `TSG 08 Roth ${m[1]}` : 'TSG 08 Roth', away: normalizeName(m[2]), date: berlinDate.format(d) }]
  })
}

const DAY = 86_400_000
const dayDiff = (a: string, b: string) => Math.abs(Date.parse(a) - Date.parse(b)) / DAY

export function attachLinks(matches: Match[], dh: DhTournament[], k3: K3Event[]): Match[] {
  const tournaments = dh.map(t => {
    const [h, a] = t.title.split(' vs. ').map(normalizeName)
    return { t, h, a }
  })
  return matches.map(m => {
    const links: ExternalLink[] = []
    const d = tournaments.find(x => x.h === m.home && x.a === m.away && dayDiff(x.t.date, m.date) <= 1)
    if (d) {
      links.push({
        source: 'darthelfer',
        url: `https://www.darthelfer.de/public/tournament/${d.t.live ? 'liveview/' : ''}${d.t.id}`,
        live: d.t.live,
      })
    }
    const k = k3.find(e => e.home === m.home && e.away === m.away && e.date === m.date)
    if (k) links.push({ source: '3k', url: `https://portal.3k-darts.com/frontend/events/${k.dbId}/event/${k.id}`, live: false })
    return { ...m, links }
  })
}

export function operatorsToQuery(matches: Match[], today: string): string[] {
  const ids = new Set<string>()
  for (const m of matches) {
    const ago = (Date.parse(today) - Date.parse(m.date)) / DAY
    if (ago < 0 || ago > 30 || m.links.some(l => l.source === 'darthelfer')) continue
    const op = DARTHELFER_OPERATORS.find(o => m.home.startsWith(o.club))
    if (op) ids.add(op.id)
  }
  return [...ids]
}
