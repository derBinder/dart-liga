import { GamesView } from "@/components/liga/games-view";
import { PageHeader } from "@/components/liga/page-header";
import { getSnapshot } from "@/lib/liga/data";

export default async function Home() {
  const { fetchedAt, season, matches } = await getSnapshot();
  return (
    <main className="mx-auto w-full max-w-2xl">
      <PageHeader title="TSG 08 Roth" fetchedAt={fetchedAt} />
      <GamesView matches={matches} teams={season.teams} />
    </main>
  );
}
