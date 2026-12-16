import { Suspense } from "react";
import { BackLink } from "@/components/liga/back-link";
import { PlayerSeasonPage, PlayerSeasonSkeleton } from "@/components/liga/player-season-view";
import { getRothPlayers } from "@/lib/liga/data";
import { orNull } from "@/lib/liga/fetch";

// One sample validates the route at build; other ids render on first visit and are stored.
export async function generateStaticParams() {
  const players = await orNull("roth players", getRothPlayers());
  return [{ personId: String(players?.[0]?.personId ?? 0) }]; // '0' renders not-found
}

export default function Page({ params }: PageProps<"/spieler/[personId]">) {
  return (
    <main className="mx-auto w-full max-w-2xl">
      <div className="px-2 pt-2">
        <BackLink href="/tabellen" />
      </div>
      <Suspense fallback={<PlayerSeasonSkeleton />}>
        <PlayerSeasonPage params={params} mine={false} />
      </Suspense>
    </main>
  );
}
