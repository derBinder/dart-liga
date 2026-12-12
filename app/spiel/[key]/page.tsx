import { Suspense } from 'react'
import { notFound } from 'next/navigation'
import { BackLink } from '@/components/liga/back-link'
import { MatchDetail, MatchDetailSkeleton } from '@/components/liga/match-detail'
import { ReportSkeleton, ReportView } from '@/components/liga/report-view'
import { getReport, getSnapshot, getVenueAddress } from '@/lib/liga/data'
import { orNull } from '@/lib/liga/fetch'
import { leagueOf } from '@/lib/liga/text'
import type { Match } from '@/lib/liga/types'
import { nuliga } from '@/lib/liga/urls'

// One sample validates the route at build; other keys render on first visit and are stored.
export async function generateStaticParams() {
  const { matches } = await getSnapshot()
  return [{ key: matches[0]?.key ?? 'keine-spiele' }] // an empty season must not break the build
}

export default function Page({ params }: PageProps<'/spiel/[key]'>) {
  return (
    <main className="mx-auto w-full max-w-2xl">
      <div className="px-2 pt-2">
        <BackLink />
      </div>
      <Suspense fallback={<MatchDetailSkeleton />}>
        <Detail params={params} />
      </Suspense>
    </main>
  )
}

async function Detail({ params }: Pick<PageProps<'/spiel/[key]'>, 'params'>) {
  const { key } = await params
  let wanted: string
  try {
    wanted = decodeURIComponent(key) // Next passes the segment percent-encoded
  } catch {
    notFound()
  }
  const { season, matches } = await getSnapshot()
  const m = matches.find(x => x.key === wanted)
  if (!m) notFound()
  const address = m.venue?.locationId ? await orNull(getVenueAddress(m.venue.locationId)) : null
  return (
    <MatchDetail match={m} league={leagueOf(m, season.teams)} address={address}>
      {m.report && (
        <Suspense fallback={<ReportSkeleton />}>
          <Report r={m.report} />
        </Suspense>
      )}
    </MatchDetail>
  )
}

async function Report({ r }: { r: NonNullable<Match['report']> }) {
  return <ReportView report={await orNull(getReport(r))} nuligaUrl={nuliga.report(r)} />
}
