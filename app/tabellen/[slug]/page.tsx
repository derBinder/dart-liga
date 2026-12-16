import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BackLink } from "@/components/liga/back-link";
import { LeagueSkeleton } from "@/components/liga/league-skeleton";
import { LeagueTabs } from "@/components/liga/league-tabs";
import { PageHeader } from "@/components/liga/page-header";
import { StandingsTable } from "@/components/liga/standings-table";
import { getSeason, getStandings } from "@/lib/liga/data";

export default function Page({ params }: PageProps<"/tabellen/[slug]">) {
  return (
    <main className="mx-auto w-full max-w-2xl">
      <div className="px-2 pt-2">
        <BackLink href="/tabellen" />
      </div>
      <Suspense fallback={<LeagueSkeleton label="Tabelle wird geladen" />}>
        <Standings params={params} />
      </Suspense>
    </main>
  );
}

async function Standings({ params }: Pick<PageProps<"/tabellen/[slug]">, "params">) {
  const { slug } = await params;
  const { season } = await getSeason();
  const team = season.teams.find((t) => t.slug === slug);
  if (!team) notFound();
  const { fetchedAt, rows } = await getStandings(team.groupId, season.championship);
  return (
    <>
      <PageHeader title={team.league} fetchedAt={fetchedAt} />
      <LeagueTabs slug={slug} active="tabelle" />
      <StandingsTable rows={rows} team={team.name} />
    </>
  );
}
