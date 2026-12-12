'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ChevronLeft } from 'lucide-react'

export function BackLink({ href = '/' }: { href?: string }) {
  const router = useRouter()
  return (
    <Link
      href={href}
      onClick={e => {
        // shortcut: history.length also counts other sites, so a deep link from elsewhere goes back there; track in-app visits if that bothers.
        if (window.history.length > 1) {
          e.preventDefault()
          router.back()
        }
      }}
      className="inline-flex h-11 items-center gap-0.5 rounded-md pr-3 pl-2 text-sm text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
    >
      <ChevronLeft className="size-5" aria-hidden />
      Zurück
    </Link>
  )
}
