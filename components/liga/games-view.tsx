'use client'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { berlinToday, dayLabel, filterByTeam, splitMatches } from '@/lib/liga/client'
import type { Match, RothTeam } from '@/lib/liga/types'
import { MatchRow, ROW } from './match-row'
import { useNow } from './use-now'
import { useTeamChoice } from './use-team-choice'

type Mode = 'upcoming' | 'result'

// Same tokens in light and dark: muted label on the muted track, raised card for the active tab,
// and only a soft ring for keyboard focus (shadcn's default is a heavy accent border).
const TAB = [
  'text-muted-foreground dark:text-muted-foreground',
  'data-active:bg-card data-active:text-foreground data-active:shadow-sm',
  'dark:data-active:border-transparent dark:data-active:bg-card dark:data-active:text-foreground',
  'focus-visible:border-transparent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40',
].join(' ')

export function GamesView({ matches, teams }: { matches: Match[]; teams: RothTeam[] }) {
  const now = useNow()
  const [choice, setChoice] = useTeamChoice()
  // A stored slug from an earlier season falls back to all teams.
  const team = teams.find(t => t.slug === choice)
  const slug = team?.slug ?? 'alle'
  const today = now && berlinToday(now)
  const lists = today ? splitMatches(filterByTeam(matches, slug), today) : null
  const forTeam = team ? ` für Roth ${team.numeral}` : ''

  const list = (mode: Mode, items: Match[] | undefined, empty: string) =>
    !today || !items ? (
      <ListSkeleton />
    ) : items.length === 0 ? (
      <p className="px-4 py-10 text-center text-sm text-muted-foreground">{empty + forTeam}</p>
    ) : (
      <DayGroups items={items} mode={mode} teams={teams} today={today} />
    )

  return (
    <Tabs defaultValue="upcoming" className="gap-0">
      <div className="flex flex-col gap-2 px-4 pb-2">
        <TabsList className="w-full group-data-horizontal/tabs:h-10">
          <TabsTrigger value="upcoming" className={TAB}>
            Nächste Spiele
          </TabsTrigger>
          <TabsTrigger value="result" className={TAB}>
            Ergebnisse
          </TabsTrigger>
        </TabsList>
        <Select value={slug} onValueChange={setChoice}>
          <SelectTrigger aria-label="Team" className="w-full text-foreground data-placeholder:text-foreground data-[size=default]:h-10">
            {/* explicit text so the prerendered trigger is not empty */}
            <SelectValue>{team ? `Roth ${team.numeral}` : 'Alle Teams'}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="alle">Alle Teams</SelectItem>
            {teams.map(t => (
              <SelectItem key={t.slug} value={t.slug}>
                Roth {t.numeral}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <TabsContent value="upcoming">{list('upcoming', lists?.upcoming, 'Keine anstehenden Spiele')}</TabsContent>
      <TabsContent value="result">{list('result', lists?.results, 'Noch keine Ergebnisse in dieser Saison')}</TabsContent>
    </Tabs>
  )
}

function DayGroups({ items, mode, teams, today }: { items: Match[]; mode: Mode; teams: RothTeam[]; today: string }) {
  const days: Match[][] = []
  for (const m of items) {
    const last = days.at(-1)
    if (last?.[0].date === m.date) last.push(m)
    else days.push([m])
  }
  return days.map(day => (
    <section key={day[0].date}>
      <h2 className="px-4 pt-4 pb-1 text-xs font-medium text-muted-foreground">{dayLabel(day[0].date, today)}</h2>
      <ul>
        {day.map(m => (
          <li key={m.key}>
            <MatchRow match={m} mode={mode} teams={teams} />
          </li>
        ))}
      </ul>
    </section>
  ))
}

function ListSkeleton() {
  return (
    <div role="status" aria-label="Spiele werden geladen">
      <Skeleton className="mx-4 mt-5 mb-2 h-3 w-16" />
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className={ROW} aria-hidden>
          <Skeleton className="size-8 rounded-full" />
          <div className="space-y-1.5">
            <Skeleton className="h-3.5 w-3/5" />
            <Skeleton className="h-3 w-2/5" />
          </div>
          <Skeleton className="h-4 w-10" />
        </div>
      ))}
    </div>
  )
}
