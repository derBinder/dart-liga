import Link from 'next/link'
import { cn } from '@/lib/utils'
import { matchNotes, rothScore } from '@/lib/liga/text'
import type { Match, RothTeam } from '@/lib/liga/types'
import { ResultMark } from './result-mark'

export const ROW = 'grid min-h-11 grid-cols-[2rem_1fr_auto] items-center gap-3 border-b px-4 py-2.5'

export function MatchRow({ match: m, mode, teams }: { match: Match; mode: 'upcoming' | 'result'; teams: RothTeam[] }) {
  const team = teams.find(t => t.slug === m.rothSlug)
  const numeral = team?.numeral
  // clubMeetings drops the group letter ('5. Bezirksliga'); clubTeams has it ('5. Bezirksliga G').
  const league = team?.league ?? m.league
  const score = rothScore(m)
  const notes = matchNotes(m)
  const sub = m.rothIsHome && m.venue?.name ? `${league} · ${m.venue.name}` : league
  return (
    <Link
      href={`/spiel/${encodeURIComponent(m.key)}`}
      className={cn(ROW, 'hover:bg-muted/50 active:bg-muted focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-ring')}
    >
      <span className="flex size-8 items-center justify-center rounded-full bg-muted text-xs font-semibold">
        <span aria-hidden>{numeral}</span>
        <span className="sr-only">Roth {numeral}:</span>
      </span>
      <span className="min-w-0">
        <span className="block text-sm font-medium leading-snug">
          {m.rothIsHome ? 'gegen' : 'bei'} {m.rothIsHome ? m.away : m.home}
        </span>
        <span className="block truncate text-xs text-muted-foreground">{sub}</span>
      </span>
      <span className="flex flex-col items-end gap-0.5 text-right tabular-nums">
        {mode === 'upcoming' ? (
          <span className={cn('text-base font-semibold', !m.time && 'text-muted-foreground')}>{m.time ?? '–'}</span>
        ) : (
          <span className="flex flex-wrap items-center justify-end gap-x-1.5">
            {score && <span className="text-lg font-semibold">{score}</span>}
            <ResultMark match={m} />
          </span>
        )}
        {notes.length > 0 && (
          <span className="flex gap-1.5 text-xs text-muted-foreground">
            {notes.map(n => (
              <span key={n.text} className={cn(n.live && 'font-medium text-primary')}>
                {n.text}
              </span>
            ))}
          </span>
        )}
      </span>
    </Link>
  )
}
