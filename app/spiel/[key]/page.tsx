import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BackLink } from "@/components/liga/back-link";
import { MatchDetail, MatchDetailSkeleton, Venue } from "@/components/liga/match-detail";
import { ReportSkeleton, ReportView } from "@/components/liga/report-view";
import { getReport, getSnapshot, getVenueAddress } from "@/lib/liga/data";
import { orNull } from "@/lib/liga/fetch";
import { leagueOf } from "@/lib/liga/text";
import type { Match } from "@/lib/liga/types";
import { nuliga } from "@/lib/liga/urls";

// One sample validates the route at build; other keys render on first visit and are stored.
export async function generateStaticParams() {
  const { matches } = await getSnapshot();
  return [{ key: matches[0]?.key ?? "keine-spiele" }]; // an empty season must not break the build
}

export default function Page({ params }: PageProps<"/spiel/[key]">) {
  return (
    <main className="mx-auto w-full max-w-2xl">
      <div className="px-2 pt-2">
        <BackLink />
      </div>
      <Suspense fallback={<MatchDetailSkeleton />}>
        <Detail params={params} />
      </Suspense>
    </main>
  );
}

async function Detail({ params }: Pick<PageProps<"/spiel/[key]">, "params">) {
  const { key } = await params;
  let wanted: string;
  try {
    wanted = decodeURIComponent(key); // Next passes the segment percent-encoded
  } catch {
    notFound();
  }
  const { fetchedAt, season, matches } = await getSnapshot();
  const m = matches.find((x) => x.key === wanted);
  if (!m) notFound();
  const name = m.venue?.name;
  const id = m.venue?.locationId;
  // the address is a side source in its own boundary, so it never holds up the header or the report
  const venue = name ? (
    id ? (
      <Suspense fallback={<Venue name={name} address={null} />}>
        <VenueWithAddress name={name} locationId={id} />
      </Suspense>
    ) : (
      <Venue name={name} address={null} />
    )
  ) : null;
  return (
    <MatchDetail match={m} league={leagueOf(m, season.teams)} fetchedAt={fetchedAt} venue={venue}>
      {m.report && (
        <Suspense fallback={<ReportSkeleton />}>
          <Report r={m.report} />
        </Suspense>
      )}
    </MatchDetail>
  );
}

async function VenueWithAddress({ name, locationId }: { name: string; locationId: number }) {
  return <Venue name={name} address={await orNull("venue address", getVenueAddress(locationId))} />;
}

async function Report({ r }: { r: NonNullable<Match["report"]> }) {
  return <ReportView report={await orNull("report", getReport(r))} nuligaUrl={nuliga.report(r)} />;
}
