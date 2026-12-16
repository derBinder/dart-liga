import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BackLink } from "@/components/liga/back-link";
import { LeagueSkeleton } from "@/components/liga/league-skeleton";
import { LeagueTabs } from "@/components/liga/league-tabs";
import { PageHeader } from "@/components/liga/page-header";
import { PlayersView } from "@/components/liga/players-view";
import { getBest, getPlayerRanking, getSeason } from "@/lib/liga/data";
import { orNull } from "@/lib/liga/fetch";
import { rothBest, rothPlayers } from "@/lib/liga/parse-group";

export default function Page({ params }: PageProps<"/tabellen/[slug]/spieler">) {
  return (
    <main className="mx-auto w-full max-w-2xl">
      <div className="px-2 pt-2">
        <BackLink href="/tabellen" />
      </div>
      <Suspense fallback={<LeagueSkeleton label="Spieler werden geladen" />}>
        <Players params={params} />
      </Suspense>
    </main>
  );
}

async function Players({ params }: Pick<PageProps<"/tabellen/[slug]/spieler">, "params">) {
  const { slug } = await params;
  const { season } = await getSeason();
  const team = season.teams.find((t) => t.slug === slug);
  if (!team) notFound();
  const { groupId } = team;
  const { championship } = season;
  // The ranking is the main source and throws, so the last good page stays; a failed best list hides only its section.
  const [ranking, b180, hf] = await Promise.all([
    getPlayerRanking(groupId, championship),
    orNull("ranking180", getBest("ranking180", groupId, championship)),
    orNull("rankingHighFinishes", getBest("rankingHighFinishes", groupId, championship)),
  ]);
  return (
    <>
      <PageHeader title={team.league} fetchedAt={ranking.fetchedAt} />
      <LeagueTabs slug={slug} active="spieler" />
      <PlayersView
        players={rothPlayers(ranking.rows)}
        best180={b180 && rothBest(b180.rows)}
        bestHf={hf && rothBest(hf.rows)}
      />
    </>
  );
}
