import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { parsePlayerSeason } from '@/lib/liga/parse-player'
import { ParseError } from '@/lib/liga/types'

const read = (f: string) => readFileSync(join(__dirname, 'fixtures', f), 'utf8')
const html = read('playerPortrait-2493102.html')

describe('parse-player', () => {
  const s = parsePlayerSeason(html)
  const singles = s.games.filter(g => g.kind === 'single'), doubles = s.games.filter(g => g.kind === 'double')

  it('parses name, club and game counts', () => {
    expect(s.name).toBe('Friedrich, Frank'); expect(s.isRoth).toBe(true)
    expect(singles).toHaveLength(13); expect(singles.filter(g => g.won)).toHaveLength(9)
    expect(doubles).toHaveLength(13); expect(doubles.filter(g => g.won)).toHaveLength(10)
  })
  it('parses singles and inherits empty cells', () => {
    expect(singles[0]).toEqual({ kind: 'single', date: '2026-09-20', meetingId: 6113274, groupId: 211752, league: '5. Bezirksliga G', round: 'Vorrunde', opponents: ['Arnold, Christian'], partner: null, opponentTeam: 'DC Alfalter III', teamResult: '11:1', legs: '3:0', won: true })
    expect(singles[1]).toMatchObject({ date: '2026-09-20', meetingId: 6113274, opponents: ['Wälzlein, Markus'], opponentTeam: 'DC Alfalter III', teamResult: '11:1' })
  })
  it('parses doubles with two opponents', () => {
    expect(doubles.find(g => g.date === '2026-12-05' && !g.won)).toMatchObject({ partner: 'Pusch, René', opponents: ['Endner, Markus', 'Wagner, Andreas'], legs: '0:3', opponentTeam: null, teamResult: '3:9' })
  })
  it('parses best performances', () => {
    expect(s.best.single).toEqual({ oneEighties: [{ count: 2, value: 180, partner: null }], highFinishes: [{ count: 1, value: 106, partner: null }], lowDarts: [{ count: 2, value: 20, partner: null }] })
    expect(s.best.double.lowDarts).toEqual([{ count: 1, value: 18, partner: 'Binder, Felix' }, { count: 1, value: 19, partner: 'Binder, Felix' }])
    expect(s.best.double.oneEighties).toEqual([])
  })
  it('assigns games after a second subheading to it', () => {
    const at = html.lastIndexOf('<tr>', html.indexOf('12.12.2026'))
    const row = '<tr><td colspan="11"><h2>5. Bezirksliga G&nbsp;(Rückrunde)</h2></td></tr>'
    const r = parsePlayerSeason(html.slice(0, at) + row + html.slice(at))
    const single = r.games.filter(g => g.kind === 'single')
    expect(single).toHaveLength(13)
    expect(single.filter(g => g.date === '2026-12-12').map(g => g.round)).toEqual(['Rückrunde', 'Rückrunde'])
  })
  it('returns no games when the sections are missing', () => {
    const from = html.indexOf('<h2>Einzel-Spiele</h2>'), to = html.lastIndexOf('<h2>', html.indexOf('Bestleistungen 180er'))
    expect(parsePlayerSeason(html.slice(0, from) + html.slice(to)).games).toEqual([])
  })
  it('flags other clubs', () => {
    expect(parsePlayerSeason(html.replace('Turn- und Sportgemeinschaft 08 Roth e.V.', 'DC Alfalter e.V.')).isRoth).toBe(false)
  })
  it('throws without a player name', () => {
    expect(() => parsePlayerSeason('<html><h2>Einzel-Spiele</h2></html>')).toThrow(ParseError)
  })
})
