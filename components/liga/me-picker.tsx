"use client";

import { ChevronRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { groupPlayers } from "@/lib/liga/client";
import type { RothPlayer } from "@/lib/liga/data";
import type { RothTeam } from "@/lib/liga/types";
import { cn } from "@/lib/utils";
import { useMe } from "./use-me";
import { useTeamChoice } from "./use-team-choice";

const noop = () => () => {};

export function MePicker({ players, teams }: { players: RothPlayer[]; teams: RothTeam[] }) {
  // Before mount the stored choice is unknown (server snapshot null): show a skeleton, not the list, so a stored player never sees it flash.
  const mounted = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
  const [me, setMe] = useMe();
  const [team] = useTeamChoice();
  const router = useRouter();

  // A stored choice navigates here (returning users and taps). replace, not push: Back from the season would land here and bounce forward again.
  useEffect(() => {
    if (me != null) router.replace(`/meine-saison/${me}`);
  }, [me, router]);

  if (!mounted || me != null) return <PickerSkeleton />;

  const groups = groupPlayers(players, teams, team);
  return (
    <>
      <header className="px-4 pt-5 pb-3">
        <h1 className="text-xl font-semibold tracking-tight">Meine Saison</h1>
        <p className="text-sm text-muted-foreground">Wer bist du? Die Auswahl bleibt auf diesem Handy gespeichert.</p>
      </header>
      {groups.length === 0 ? (
        <p className="px-4 py-3 text-sm text-muted-foreground">
          Noch keine Spieler in dieser Saison. Die Auswahl erscheint nach dem ersten Spieltag.
        </p>
      ) : (
        groups.map((g) => (
          <section key={g.team.slug} aria-labelledby={`g-${g.team.slug}`}>
            <h2 id={`g-${g.team.slug}`} className="px-4 pt-4 pb-1.5 text-xs text-muted-foreground">
              Roth {g.team.numeral}
              {g.team.slug === team && " · Mein Team"}
            </h2>
            <ul className="border-t">
              {g.players.map((p) => (
                <li key={p.personId}>
                  <button
                    type="button"
                    onClick={() => {
                      // blocked storage: the choice does not stick and the effect never fires, so go there directly
                      if (!setMe(p.personId)) router.replace(`/meine-saison/${p.personId}`);
                    }}
                    className={cn(
                      "grid min-h-11 w-full grid-cols-[1fr_auto] items-center gap-3 border-b px-4 py-3 text-left text-sm",
                      "hover:bg-muted/50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid active:bg-muted",
                    )}
                  >
                    <span className="truncate">{p.player}</span>
                    <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </>
  );
}

function PickerSkeleton() {
  return (
    <div role="status" aria-label="Meine Saison wird geladen">
      <div className="px-4 pt-5 pb-3" aria-hidden>
        <Skeleton className="h-6 w-36" />
        <Skeleton className="mt-1.5 h-4 w-64" />
      </div>
      <div className="px-4 pt-4 pb-1.5" aria-hidden>
        <Skeleton className="h-3 w-16" />
      </div>
      <div className="border-t" aria-hidden>
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="flex min-h-11 items-center border-b px-4 py-3">
            <Skeleton className="h-4 w-40" />
          </div>
        ))}
      </div>
    </div>
  );
}
