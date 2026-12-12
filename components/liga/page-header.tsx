'use client'
import { standLabel } from '@/lib/liga/client'
import { useNow } from './use-now'

export function PageHeader({ title, fetchedAt }: { title: string; fetchedAt?: string }) {
  const now = useNow()
  const stand = now && fetchedAt ? standLabel(fetchedAt, now) : null
  return (
    <header className="px-4 pt-5 pb-3">
      <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
      {/* fixed height keeps the layout still until the clock is available */}
      <p className="h-5 text-sm tabular-nums text-muted-foreground">
        {stand && (
          <>
            {stand.text}
            {stand.stale && ' · evtl. nicht aktuell'}
          </>
        )}
      </p>
    </header>
  )
}
