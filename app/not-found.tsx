import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto w-full max-w-2xl px-4 py-16 text-center">
      <h1 className="text-lg font-semibold">Seite nicht gefunden</h1>
      <p className="mt-1 text-sm text-muted-foreground">Das Spiel oder die Seite gibt es in dieser Saison nicht.</p>
      <Link
        href="/"
        className="mt-4 inline-flex min-h-11 items-center text-sm font-medium underline-offset-4 hover:underline"
      >
        Zu den Spielen
      </Link>
    </main>
  );
}
