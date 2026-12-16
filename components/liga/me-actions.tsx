"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { useMe } from "./use-me";

const FOCUS =
  "focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-ring";
const noop = () => () => {};

/** Own season: 'Nicht du? Ändern'; anyone else: 'Das bin ich'. mine comes from the route; the stored choice is only known after mount. */
export function MeActions({ id, mine }: { id: number; mine: boolean }) {
  const mounted = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
  const [me, setMe] = useMe();
  const router = useRouter();
  // /meine-saison/<id> is only mine when it is the stored choice; a shared link (or no choice) shows their season.
  // Decided once, right after mount (before it the choice reads as null): ChooseOther clears the choice on purpose
  // and must reach the picker, not be sent to /spieler.
  const foreign = mine && mounted && me !== id;
  const checked = useRef(false);
  useEffect(() => {
    if (!mounted || checked.current) return;
    checked.current = true;
    if (foreign) router.replace(`/spieler/${id}`);
  }, [mounted, foreign, id, router]);

  if (foreign || (!mine && me === id)) return null;
  if (mine) return <ChooseOther>Nicht du? Ändern</ChooseOther>;
  return (
    <Button
      variant="outline"
      // hidden until mount, so the own player never sees it flash before the stored choice is read
      className={`h-11 px-4 ${FOCUS} ${mounted ? "" : "invisible"}`}
      onClick={() => {
        // blocked storage: the choice does not stick, and /meine-saison would send us straight back here
        if (setMe(id)) router.replace(`/meine-saison/${id}`);
      }}
    >
      Das bin ich
    </Button>
  );
}

/** Clears the stored choice and shows the picker. Clear first: the picker sends a stored choice straight back here. */
export function ChooseOther({ children }: { children: string }) {
  const [, setMe] = useMe();
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => {
        setMe(null);
        router.replace("/meine-saison");
      }}
      className={`inline-flex min-h-11 shrink-0 items-center rounded-lg text-sm font-medium text-muted-foreground underline underline-offset-4 hover:text-foreground ${FOCUS}`}
    >
      {children}
    </button>
  );
}
