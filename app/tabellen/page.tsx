import { NEW_TAB } from "@/components/liga/match-detail";
import { PageHeader } from "@/components/liga/page-header";
import { TeamList } from "@/components/liga/team-list";
import { getSeason } from "@/lib/liga/data";
import { nuliga } from "@/lib/liga/urls";

export default async function Page() {
  const { fetchedAt, season } = await getSeason();
  return (
    <main className="mx-auto w-full max-w-2xl">
      <PageHeader title="Tabellen" fetchedAt={fetchedAt} />
      <TeamList teams={season.teams} />
      <p className="px-4 py-3 text-xs text-muted-foreground">
        Inoffizielle Übersicht · Daten:{" "}
        <a
          href={nuliga.clubTeams()}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center underline underline-offset-4 hover:text-foreground"
        >
          nuLiga (BDV)
          {NEW_TAB}
        </a>
        , Darthelfer, 3K
      </p>
    </main>
  );
}
