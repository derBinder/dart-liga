"use client";

import { NuligaLink } from "@/components/liga/report-view";
import { Button } from "@/components/ui/button";
import { nuliga } from "@/lib/liga/urls";

// error is unknown per error.md; the message is the same whatever failed.
export default function Error({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-16 text-center">
      <h1 className="text-lg font-semibold">nuLiga ist gerade nicht erreichbar.</h1>
      <div className="mt-4 flex flex-col items-center gap-2">
        <Button
          onClick={() => retry()}
          className="h-11 px-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary focus-visible:outline-solid"
        >
          Erneut versuchen
        </Button>
        <NuligaLink href={nuliga.clubInfo()} />
      </div>
    </main>
  );
}
