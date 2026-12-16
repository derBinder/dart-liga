import { ChooseOther } from "@/components/liga/me-actions";

// A stored choice that is no (longer a) Roth player must not trap the tab: offer the picker.
export default function NotFound() {
  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-16 text-center">
      <h1 className="text-lg font-semibold">Spieler nicht gefunden</h1>
      <p className="mt-1 text-sm text-muted-foreground">Diese Person spielt in dieser Saison nicht für TSG 08 Roth.</p>
      <div className="mt-4">
        <ChooseOther>Andere Person wählen</ChooseOther>
      </div>
    </main>
  );
}
