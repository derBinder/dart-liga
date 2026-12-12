// Plain module (no 'use client'): the server data layer imports berlinToday too.
import type { Match } from './types'

const TZ = 'Europe/Berlin'
const DAYS = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa']

function berlinParts(d: Date) {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(d).map(x => [x.type, x.value]),
  )
  return { date: `${p.year}-${p.month}-${p.day}`, dm: `${p.day}.${p.month}.`, hm: `${p.hour}:${p.minute}` }
}

export const berlinToday = (now: Date = new Date()): string => berlinParts(now).date

const dayNum = (date: string) => Date.parse(`${date}T00:00:00Z`) / 86400000
const sortKey = (m: Match) => `${m.date} ${m.time ?? '00:00'}`

export function splitMatches(matches: Match[], today: string): { upcoming: Match[]; results: Match[] } {
  const upcoming: Match[] = []
  const results: Match[] = []
  for (const m of matches) (m.date >= today && !m.score ? upcoming : results).push(m)
  upcoming.sort((a, b) => sortKey(a).localeCompare(sortKey(b)))
  results.sort((a, b) => sortKey(b).localeCompare(sortKey(a)))
  return { upcoming, results }
}

export function dayLabel(date: string, today: string): string {
  const diff = dayNum(date) - dayNum(today)
  if (diff === 0) return 'Heute'
  if (diff === 1) return 'Morgen'
  if (diff === -1) return 'Gestern'
  const [, mo, d] = date.split('-')
  return `${DAYS[new Date(`${date}T00:00:00Z`).getUTCDay()]} ${d}.${mo}.`
}

export function standLabel(fetchedAt: string, now: Date): { text: string; stale: boolean } {
  const f = new Date(fetchedAt)
  const p = berlinParts(f)
  const sameDay = p.date === berlinParts(now).date
  return { text: sameDay ? `Stand ${p.hm}` : `Stand ${p.dm}, ${p.hm}`, stale: now.getTime() - f.getTime() > 2 * 3600_000 }
}

export const filterByTeam = (matches: Match[], slug: string): Match[] =>
  slug === 'alle' ? matches : matches.filter(m => m.rothSlug === slug)
