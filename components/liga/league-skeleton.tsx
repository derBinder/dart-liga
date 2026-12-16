import { Skeleton } from "@/components/ui/skeleton";

// Header, tabs and table rows of /tabellen/[slug] and its players page (rank, name, three numbers).
export function LeagueSkeleton({ label }: { label: string }) {
  return (
    <div role="status" aria-label={label}>
      <div className="px-4 pt-5 pb-3" aria-hidden>
        <Skeleton className="h-6 w-44" />
        <Skeleton className="mt-1.5 h-3.5 w-24" />
      </div>
      <div className="px-4 pb-3" aria-hidden>
        <Skeleton className="h-[50px] w-full rounded-[12px]" />
      </div>
      {Array.from({ length: 9 }, (_, i) => (
        <div key={i} className="flex items-center gap-3 border-b px-4 py-3" aria-hidden>
          <Skeleton className="h-4 w-5" />
          <Skeleton className="h-4 flex-1" />
          <Skeleton className="h-4 w-6" />
          <Skeleton className="h-4 w-6" />
          <Skeleton className="h-4 w-6" />
        </div>
      ))}
    </div>
  );
}
