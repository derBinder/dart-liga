import type { ReactNode } from 'react'
import { ExternalLink } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { dateLabel } from '@/lib/liga/client'
import type { VenueAddress } from '@/lib/liga/parse-report'
import type { Match } from '@/lib/liga/types'
import { ResultMark } from './result-mark'

export const SECTION = 'border-t px-4 py-4'
export const HEADING = 'text-xs font-medium text-muted-foreground'

export const NEW_TAB = <span className="sr-only">(öffnet neuen Tab)</span>

const LINK_LABEL = { darthelfer: 'Bei Darthelfer ansehen', '3k': 'Bei 3K ansehen' }

const routeUrl = (a: VenueAddress) =>
  `https://www.google.com/maps/dir/?${new URLSearchParams({ api: '1', destination: `${a.street},${a.zip} ${a.city}` })}`

export function MatchDetail({
  match: m,
  league,
  venue,
  children,
}: {
  match: Match
  league: string
  /** null when nuLiga names no venue */
  venue: ReactNode
  children?: ReactNode
}) {
  return (
    <>
      <header className="px-4 pb-5">
        <p className="text-xs text-muted-foreground tabular-nums">
          {league} · {dateLabel(m.date, m.time, true)}
        </p>
        <h1 className="mt-4 grid grid-cols-[1fr_auto_1fr] items-center gap-3 text-sm font-medium leading-snug">
          <span className="text-balance">{m.home}</span>
          <span className={m.score ? 'text-4xl font-semibold tracking-tight tabular-nums' : 'text-2xl font-semibold text-muted-foreground'}>
            {m.score ? `${m.score.home}:${m.score.away}` : '–:–'}
          </span>
          <span className="text-right text-balance">{m.away}</span>
        </h1>
        {(m.score || m.rescheduledFrom) && (
          <p className="mt-2 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs text-muted-foreground tabular-nums">
            {m.score && <ResultMark match={m} />}
            {m.score && !m.approved && <span>vorläufig</span>}
            {m.rescheduledFrom && (
              <span>verlegt, ursprünglich {dateLabel(m.rescheduledFrom.date, m.rescheduledFrom.time)}</span>
            )}
          </p>
        )}
      </header>

      <section className={SECTION}>
        <h2 className={HEADING}>Spielort</h2>
        {venue ?? <p className="mt-1 text-sm text-muted-foreground">Kein Spielort angegeben</p>}
      </section>

      {m.links.length > 0 && (
        <section className={`${SECTION} flex flex-wrap gap-2`} aria-label="Statistik">
          {m.links.map(l => (
            <Button key={l.url} asChild variant={l.live ? 'default' : 'outline'} size="lg" className="h-11">
              <a href={l.url} target="_blank" rel="noopener noreferrer">
                {l.live ? 'Live verfolgen' : LINK_LABEL[l.source]}
                <ExternalLink aria-hidden />
                {NEW_TAB}
              </a>
            </Button>
          ))}
        </section>
      )}

      {children}
    </>
  )
}

/** Venue name, plus address and route once the address lookup is in. */
export function Venue({ name, address }: { name: string; address: VenueAddress | null }) {
  return (
    <div className="mt-1 flex items-center justify-between gap-3">
      <div className="min-w-0 text-sm">
        <p className="font-medium">{name}</p>
        {address && (
          <p className="text-muted-foreground">
            {address.street}, {address.zip} {address.city}
          </p>
        )}
      </div>
      {address && (
        <Button asChild variant="outline" size="lg" className="h-11">
          <a href={routeUrl(address)} target="_blank" rel="noopener noreferrer">
            Route
            <ExternalLink aria-hidden />
            {NEW_TAB}
          </a>
        </Button>
      )}
    </div>
  )
}

export function MatchDetailSkeleton() {
  return (
    <div role="status" aria-label="Spiel wird geladen">
      <div className="px-4 pb-5" aria-hidden>
        <Skeleton className="h-3 w-48" />
        <div className="mt-4 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-9 w-16" />
          <Skeleton className="h-4 w-3/4 justify-self-end" />
        </div>
      </div>
      <div className={SECTION} aria-hidden>
        <Skeleton className="h-3 w-14" />
        <Skeleton className="mt-2 h-4 w-40" />
        <Skeleton className="mt-1.5 h-4 w-56" />
      </div>
    </div>
  )
}
