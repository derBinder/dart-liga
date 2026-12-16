"use client";

import type { ComponentProps } from "react";
import { TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { useMe } from "./use-me";

/** Table row that is highlighted when it is the player picked as "me". useMe() is null until after mount, so no hydration mismatch. */
export function MeRow({
  personId,
  className,
  ...props
}: { personId: number | null } & ComponentProps<typeof TableRow>) {
  const [me] = useMe();
  const mine = personId != null && personId === me;
  return (
    <TableRow
      className={cn(className, mine && "bg-muted font-semibold hover:bg-muted [&_th]:font-semibold")}
      {...props}
    />
  );
}
