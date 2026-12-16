import { MePicker } from "@/components/liga/me-picker";
import { getRothPlayers, getSeason } from "@/lib/liga/data";

// Both sources are the page's main source: a failure throws to app/error.tsx rather than showing an empty picker.
export default async function Page() {
  const [players, { season }] = await Promise.all([getRothPlayers(), getSeason()]);
  return (
    <main className="mx-auto w-full max-w-2xl">
      <MePicker players={players} teams={season.teams} />
    </main>
  );
}
