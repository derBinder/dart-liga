import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { parseClubMeetings } from '@/lib/liga/parse-club-meetings'
import { parseClubTeams } from '@/lib/liga/parse-club-teams'
import { leagueOf, matchNotes, rothScore } from '@/lib/liga/text'

const read = (f: string) => readFileSync(join(__dirname, 'fixtures', f), 'utf8')
const ms = parseClubMeetings(read('clubMeetings-season.html'), parseClubTeams(read('clubTeams.html')).teams)
const byKey = (k: string) => ms.find(m => m.key === k)!

describe('match row text', () => {
  it('rothScore puts Roth first', () => {
    expect(rothScore(byKey("211748|Finnigan's Harp Nbg. III|TSG 08 Roth II"))).toBe('12:6')
    const home = ms.find(m => m.score && m.rothIsHome)!
    expect(rothScore(home)).toBe(`${home.score!.home}:${home.score!.away}`)
    expect(rothScore({ ...home, score: null })).toBeNull()
  })

  it('matchNotes: verlegt, vorläufig, Live / Darthelfer / 3K', () => {
    expect(matchNotes(byKey('211700|DSV Nürnberg II|TSG 08 Roth')).map(n => n.text)).toContain('verlegt')
    expect(matchNotes(byKey('211752|ASV Fürth e.V. IV|TSG 08 Roth V')).map(n => n.text)).toContain('vorläufig')
    const base = { ...byKey('211752|ASV Fürth e.V. IV|TSG 08 Roth V'), rescheduledFrom: null, approved: true, links: [] }
    expect(matchNotes(base)).toEqual([])
    const dh = { source: 'darthelfer' as const, url: 'u', live: false }
    const k3 = { source: '3k' as const, url: 'u', live: false }
    expect(matchNotes({ ...base, links: [dh] })).toEqual([{ text: 'Darthelfer' }])
    expect(matchNotes({ ...base, links: [k3] })).toEqual([{ text: '3K' }])
    expect(matchNotes({ ...base, links: [k3, { ...dh, live: true }] })).toEqual([{ text: 'Live', live: true }])
  })
})

describe('rothScore with marker', () => {
  it('NA/W keeps nuLiga home:away order', () => {
    const away = byKey("211748|Finnigan's Harp Nbg. III|TSG 08 Roth II")
    expect(rothScore({ ...away, marker: 'NA', score: { home: 12, away: 0 } })).toBe('12:0')
    expect(rothScore({ ...away, marker: 'W', score: { home: 0, away: 12 } })).toBe('0:12')
    expect(rothScore({ ...away, marker: null, score: { home: 0, away: 12 } })).toBe('12:0')
  })
})

describe('leagueOf', () => {
  const teams = parseClubTeams(read('clubTeams.html')).teams
  it('takes the group letter from the team, falls back to the match', () => {
    const m = byKey('211752|Dartfreunde Wassermungenau|TSG 08 Roth V')
    expect(m.league).toBe('5. Bezirksliga')
    expect(leagueOf(m, teams)).toBe('5. Bezirksliga G')
    expect(leagueOf({ ...m, rothSlug: 'roth-9' }, teams)).toBe('5. Bezirksliga')
  })
})
