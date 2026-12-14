import type { PlayerGame } from './parse-player'
import type { Match } from './types'

export interface Tally { won: number; lost: number; legs: string } // legs 'für:gegen'
export interface LeagueBlock { groupId: number | null; league: string; games: number; singles: Tally; doubles: Tally }

function tally(games: PlayerGame[]): Tally {
  let f = 0, a = 0
  for (const g of games) { const [x, y] = g.legs.split(':').map(Number); f += x; a += y }
  const won = games.filter(g => g.won).length
  return { won, lost: games.length - won, legs: `${f}:${a}` }
}

export function leagueBlocks(games: PlayerGame[]): LeagueBlock[] {
  const by = new Map<number | null, PlayerGame[]>()
  for (const g of games) by.set(g.groupId, [...(by.get(g.groupId) ?? []), g])
  return [...by.values()]
    .map(gs => ({ groupId: gs[0].groupId, league: gs[0].league, games: gs.length, singles: tally(gs.filter(g => g.kind === 'single')), doubles: tally(gs.filter(g => g.kind === 'double')) }))
    .sort((x, y) => y.games - x.games)
}

export interface MatchDay { meetingId: number | null; date: string; groupId: number | null; league: string; opponentTeam: string | null; teamResult: string | null; match: Match | null; games: PlayerGame[] }

export function matchDays(games: PlayerGame[], matches: Match[]): MatchDay[] {
  const by = new Map<string, PlayerGame[]>()
  for (const g of games) { const k = g.meetingId ? `m${g.meetingId}` : `d${g.date}`; by.set(k, [...(by.get(k) ?? []), g]) }
  return [...by.values()]
    .map(gs => {
      const meetingId = gs[0].meetingId
      const match = (meetingId && matches.find(m => m.report?.meetingId === meetingId)) || null
      const opponentTeam = gs.find(g => g.opponentTeam)?.opponentTeam ?? (match ? (match.rothIsHome ? match.away : match.home) : null)
      return { meetingId, date: gs[0].date, groupId: gs[0].groupId, league: gs[0].league, opponentTeam, teamResult: gs.find(g => g.teamResult)?.teamResult ?? null, match, games: gs }
    })
    .sort((x, y) => y.date.localeCompare(x.date))
}
