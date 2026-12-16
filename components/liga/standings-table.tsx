import { ArrowDown, ArrowUp } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { StandingRow } from "@/lib/liga/parse-group";
import { cn } from "@/lib/utils";
import { Abbr, ROW_HEAD } from "./table-parts";

// Rang, Team, Sp, Legs, Pkt fit a phone; the rest sits to the right behind horizontal scroll.
const COLS: { label: string; name?: string; value: (r: StandingRow) => string | number; strong?: boolean }[] = [
  { label: "Sp", name: "Begegnungen", value: (r) => r.played },
  { label: "Legs", value: (r) => r.legs },
  { label: "Pkt", name: "Punkte", value: (r) => r.points, strong: true },
  { label: "S", name: "Siege", value: (r) => r.won },
  { label: "U", name: "Unentschieden", value: (r) => r.drawn },
  { label: "N", name: "Niederlagen", value: (r) => r.lost },
  { label: "Spiele", value: (r) => r.games },
  { label: "+/-", name: "Differenz", value: (r) => r.diff },
];

function Marker({ marker }: { marker: StandingRow["marker"] }) {
  // fixed slot keeps the ranks aligned; up uses the win colour, down stays neutral (red never means "lost")
  if (marker === "up")
    return <ArrowUp role="img" aria-label="Aufsteiger" aria-hidden={false} className="size-3.5 text-win" />;
  if (marker === "down")
    return (
      <ArrowDown role="img" aria-label="Absteiger" aria-hidden={false} className="size-3.5 text-muted-foreground" />
    );
  return <span className="size-3.5" />;
}

export function StandingsTable({ rows, team }: { rows: StandingRow[]; team: string }) {
  return (
    <Table className="tabular-nums">
      <caption className="sr-only">Tabelle</caption>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead className="pl-4 text-xs text-muted-foreground">
            <Abbr short="#" full="Rang" />
          </TableHead>
          <TableHead className="text-xs text-muted-foreground">Team</TableHead>
          {COLS.map((c) => (
            <TableHead key={c.label} className="text-right text-xs text-muted-foreground last:pr-4">
              {c.name ? <Abbr short={c.label} full={c.name} /> : c.label}
            </TableHead>
          ))}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((r) => {
          const me = r.team === team;
          return (
            <TableRow key={r.team} className={cn("hover:bg-transparent", me && "bg-muted hover:bg-muted")}>
              <TableCell className="py-2.5 pl-4">
                <span className="flex items-center gap-1">
                  <span className="w-4 text-right text-muted-foreground">{r.rank}</span>
                  <Marker marker={r.marker} />
                </span>
              </TableCell>
              <th scope="row" className={cn(ROW_HEAD, "min-w-36", me && "font-semibold")}>
                {r.team}
              </th>
              {COLS.map((c) => (
                <TableCell key={c.label} className={cn("py-2.5 text-right last:pr-4", c.strong && "font-semibold")}>
                  {c.value(r)}
                </TableCell>
              ))}
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
