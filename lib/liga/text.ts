import type { Match, Numeral } from './types'

const NUMERALS: Numeral[] = ['I', 'II', 'III', 'IV', 'V', 'VI']

export function normalizeName(s: string): string {
  return s.replace(/‎/g, '').replace(/\s+/g, ' ').trim()
}

export function rothTeamOf(name: string): Numeral | null {
  const m = /^TSG 08 Roth(?: (II|III|IV|V|VI))?$/.exec(normalizeName(name))
  return m ? ((m[1] as Numeral | undefined) ?? 'I') : null
}

export function slugOf(n: Numeral): string {
  return `roth-${NUMERALS.indexOf(n) + 1}`
}

export function germanDateToIso(s: string): string {
  const [d, m, y] = s.split('.')
  return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`
}

export function outcome(m: Match): 'S' | 'U' | 'N' | null {
  if (!m.score || m.marker) return null
  const roth = m.rothIsHome ? m.score.home : m.score.away
  const other = m.rothIsHome ? m.score.away : m.score.home
  return roth > other ? 'S' : roth === other ? 'U' : 'N'
}
