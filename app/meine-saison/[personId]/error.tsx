'use client'
import { Button } from '@/components/ui/button'
import { ChooseOther } from '@/components/liga/me-actions'
import { NuligaLink } from '@/components/liga/report-view'
import { nuliga } from '@/lib/liga/urls'

// As app/error.tsx, plus a way out: nuLiga answers an unknown person id with an error, so a stored bad id would trap the tab.
export default function Error({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-16 text-center">
      <h1 className="text-lg font-semibold">nuLiga ist gerade nicht erreichbar.</h1>
      <div className="mt-4 flex flex-col items-center gap-2">
        <Button onClick={() => retry()} className="h-11 px-4 focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-offset-2 focus-visible:outline-primary">
          Erneut versuchen
        </Button>
        <NuligaLink href={nuliga.clubInfo()} />
        <ChooseOther>Andere Person wählen</ChooseOther>
      </div>
    </main>
  )
}
