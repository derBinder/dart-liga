import Link from 'next/link'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

// Looks like GamesView's tabs, but each half is a route.
export function LeagueTabs({ slug, active }: { slug: string; active: 'tabelle' | 'spieler' }) {
  const tabs = [
    { key: 'tabelle', label: 'Tabelle', href: `/tabellen/${slug}` },
    { key: 'spieler', label: 'Spieler', href: `/tabellen/${slug}/spieler` },
  ]
  return (
    <nav aria-label="Ansicht" className="px-4 pb-3">
      <ul className="flex rounded-lg bg-muted p-[3px]">
        {tabs.map(t => {
          const on = t.key === active
          return (
            <li key={t.key} className="flex-1">
              <Link
                href={t.href}
                replace // peers: back leaves the league instead of toggling
                aria-current={on ? 'page' : undefined}
                className={cn(
                  'flex min-h-11 items-center justify-center rounded-md text-sm font-medium',
                  'focus-visible:outline-2 focus-visible:outline-solid focus-visible:-outline-offset-2 focus-visible:outline-ring',
                  on ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {t.label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

export function LeagueSkeleton({ label }: { label: string }) {
  return (
    <div role="status" aria-label={label}>
      <div className="px-4 pt-5 pb-3" aria-hidden>
        <Skeleton className="h-6 w-44" />
        <Skeleton className="mt-1.5 h-3.5 w-24" />
      </div>
      <div className="px-4 pb-3" aria-hidden>
        <Skeleton className="h-[50px] w-full rounded-lg" />
      </div>
      {Array.from({ length: 9 }, (_, i) => (
        <div key={i} className="flex items-center gap-3 border-b px-4 py-3" aria-hidden>
          <Skeleton className="h-4 w-5" />
          <Skeleton className="h-4 flex-1" />
          <Skeleton className="h-4 w-14" />
        </div>
      ))}
    </div>
  )
}
