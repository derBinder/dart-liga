import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { BestRow, PlayerRow } from "@/lib/liga/parse-group";
import { cn } from "@/lib/utils";
import { HEADING } from "./match-detail";
import { MeRow } from "./me-row";
import { Abbr, ROW_HEAD } from "./table-parts";

const TITLE = cn(HEADING, "border-b px-4 pt-5 pb-2");
const HEAD = "text-xs text-muted-foreground";

function Best({ id, title, rows, show }: { id: string; title: string; rows: BestRow[]; show: (r: BestRow) => string }) {
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className={TITLE}>
        {title}
      </h2>
      <ul>
        {rows.map((r) => (
          <li
            key={`${r.personId ?? r.player}|${r.value}`}
            className="flex justify-between gap-3 border-b px-4 py-2.5 text-sm"
          >
            <span>{r.player}</span>
            <span className="font-medium tabular-nums">{show(r)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Roth rows only. players is the main source and always loaded; a best list is null when it failed, which hides only that section. */
export function PlayersView({
  players,
  best180,
  bestHf,
}: {
  players: PlayerRow[];
  best180: BestRow[] | null;
  bestHf: BestRow[] | null;
}) {
  if (!players.length && !best180?.length && !bestHf?.length) {
    return <p className="border-t px-4 py-10 text-center text-sm text-muted-foreground">Noch keine Spielerdaten</p>;
  }
  return (
    <>
      {players.length > 0 && (
        <section aria-labelledby="rangliste">
          <h2 id="rangliste" className={TITLE}>
            Rangliste
          </h2>
          <Table aria-labelledby="rangliste" className="tabular-nums">
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className={cn(HEAD, "pl-4")}>
                  <Abbr short="#" full="Rang" />
                </TableHead>
                <TableHead className={HEAD}>Spieler</TableHead>
                <TableHead className={cn(HEAD, "text-right")}>Einzel</TableHead>
                <TableHead className={cn(HEAD, "text-right")}>Doppel</TableHead>
                <TableHead className={cn(HEAD, "pr-4 text-right")}>
                  <Abbr short="Pkt" full="Punkte" />
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {players.map((p) => (
                <MeRow key={p.personId ?? p.player} personId={p.personId} className="hover:bg-transparent">
                  <TableCell className="py-2.5 pl-4 text-muted-foreground">{p.rank ?? "–"}</TableCell>
                  <th scope="row" className={cn(ROW_HEAD, "p-0")}>
                    {p.personId == null ? (
                      <span className="flex min-h-11 items-center px-2">{p.player}</span>
                    ) : (
                      <Link
                        href={`/spieler/${p.personId}`}
                        className="flex min-h-11 items-center justify-between gap-1 px-2 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid"
                      >
                        {p.player}
                        <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                      </Link>
                    )}
                  </th>
                  <TableCell className="py-2.5 text-right">{p.singles}</TableCell>
                  <TableCell className="py-2.5 text-right">{p.doubles}</TableCell>
                  <TableCell className="py-2.5 pr-4 text-right font-semibold">{p.points}</TableCell>
                </MeRow>
              ))}
            </TableBody>
          </Table>
        </section>
      )}
      {!!best180?.length && <Best id="b180" title="180er" rows={best180} show={(r) => `${r.count}×`} />}
      {!!bestHf?.length && (
        <Best
          id="hf"
          title="High Finishes"
          rows={bestHf}
          show={(r) => (r.count > 1 ? `${r.count}× ${r.value}` : String(r.value))}
        />
      )}
    </>
  );
}
