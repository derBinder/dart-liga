# TSG 08 Roth Dart: Liga-App · Implementierungsplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Eine deutschsprachige, installierbare Next.js-App, in der Spieler der sechs TSG-08-Roth-Ligateams nächste Spiele, Ergebnisse, Tabellen, Spielberichte und Spieler-Statistik sehen. Die Daten kommen automatisch von nuLiga, dazu Links zu Darthelfer/3K.

**Architecture:** Reine Parser (`lib/liga/parse-*.ts`) machen aus nuLiga-HTML bzw. Darthelfer/3K-JSON typisierte Daten und werden gegen gespeicherte Fixtures getestet. Gecachte Server-Funktionen (`lib/liga/data.ts`, `'use cache'` + `cacheLife`) holen und parsen; vorgerenderte Seiten rendern sie. Teamfilter und die Einteilung in Heute/Vergangen laufen im Client (`localStorage`, Europe/Berlin).

**Tech Stack:** Next.js 16.5.1 (App Router, `cacheComponents: true`), React 19.3, TypeScript, Tailwind 4, shadcn/ui, lucide-react, node-html-parser, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-12-tsg-roth-liga-app-design.md`

## Global Constraints

- Vor jedem Next-Code die passende Seite in `node_modules/next/dist/docs/` lesen (AGENTS.md). Mit `cacheComponents` gibt es kein `export const revalidate`/`dynamic`/`runtime`. Caching nur über `'use cache'`, `cacheLife`, `cacheTag` (aus `next/cache`).
- Jeder `'use cache'`-Scope setzt ein explizites `cacheLife` (`cacheLife.md`: verschachtelte Caches ohne `cacheLife` brechen den Prerender).
- Nie `cacheLife('seconds')`, nie `revalidate: 0`, nie `expire` unter 5 Minuten.
- Alle nuLiga-Abrufe mit Header `Accept-Language: de-DE` und `User-Agent: TSG08RothDartApp/1.0 (+${APP_URL})` bzw. ohne Klammer, wenn `process.env.APP_URL` fehlt. Timeout 10 s. Darthelfer und 3K mit demselben User-Agent (3K antwortet sonst 403).
- `BASE = https://bdv-dart.liga.nu/cgi-bin/WebObjects/nuLigaDARTDE.woa/wa`
- Zeitzone Europe/Berlin für jedes „heute“ und jede 3K-Datumsumrechnung. „Heute“ wird nur im Client berechnet, nie in einem gecachten Render.
- UI-Sprache Deutsch, `<html lang="de">`. Keine Emojis, Icons nur lucide.
- Farben: Akzent `#DC0D15` (nur aktive Auswahl, aktiver Reiter, Primärknopf), Sieg `#008C3C`, Grautöne kühl von `#32383A`. Rot bedeutet nie „verloren“. Zahlen `tabular-nums`. Schrift Geist (schon eingebunden).
- Pokal/8er-Cup (`Liga` = `KUP` bzw. `8er-Cup`) werden nie angezeigt.
- Keine Personendaten aus `clubTeams` (Spalte „Mannschaftsverantwortlicher“) übernehmen.
- noindex: Metadaten `robots: { index: false, follow: false }` und `app/robots.ts` mit `disallow: '/'`.
- Keine weiteren Dienste (kein Speicher, kein `use cache: remote`, kein Vercel-Zeitplan). Nicht deployen.
- Fehler der Hauptquelle einer Seite werden geworfen (letzte gute Version bleibt). Fehler einer Nebenquelle blenden nur diesen Teil aus.
- Beim UI-Bau die Skills `frontend-design` und `ui-taste` nutzen, zum Schluss `unslop-ui` (Wunsch des Nutzers).
- Aktuelle Zeit im Client (`new Date()`, `berlinToday()`, `standLabel()`) nur nach dem Mounten lesen, über `useNow()` (Task 7). Bis dahin einen festen Platzhalter rendern. Sonst bricht der Prerender (`node_modules/next/dist/docs/messages/blocking-prerender-current-time-client.md`).
- Gecachte Funktionen werfen bei Fehlern. Nebenquellen fängt der Aufrufer außerhalb des Caches mit `orNull()` (Task 8) ab, damit kein Fehler als `null` gecacht wird. Nach einem gecachten Aufruf nie auf `instanceof ParseError` verzweigen: Fehlerklassen überleben die Cache-Grenze nicht (`use-cache.md`, „Thrown errors“).

## Review Focus

1. **Team I heißt „TSG 08 Roth“ und ist Präfix von „TSG 08 Roth II“.** Ein Spiel von Roth II darf nie Team I zugeordnet werden. Test in Task 2 (`rothTeamOf`).
2. **Spieltag nach Mitternacht/Zeitzone.** Ein Spiel am 13.12. um 19:00 steht am 13.12. um 23:30 Berliner Zeit noch unter „Nächste“. Am 14.12. um 00:30 Berliner Zeit (23:30 UTC am 13.12.) steht es unter „Ergebnisse“. Das gilt auch über die Zeitumstellung. Test in Task 7 (`berlinToday`).
3. **Kaputte oder leere nuLiga-Seite.** Leerer Zeitraum ergibt `[]`. Eine Seite ohne Tabelle und ohne Leertext wirft `ParseError` und wird nie als leere Liste gecacht. Test in Task 3.
4. **Überfälliges Spiel ohne Ergebnis.** Es darf das echte nächste Spiel nicht nach unten schieben. Es steht unter „Ergebnisse“ mit „Ergebnis fehlt noch“. Test in Task 7 (`splitMatches`).
5. **Darthelfer/3K liefert Müll oder ist nicht erreichbar.** Die Startseite zeigt trotzdem alle Spiele, nur ohne Links. Test in Task 6 (`attachLinks` mit leeren Listen) und Task 8 (`orNull` fängt Fehler).

---

## Dateistruktur

```
lib/liga/types.ts              Datentypen (Task 2)
lib/liga/text.ts               Namen, Teams, Datumsformate (Task 2)
lib/liga/html.ts               kleine Helfer über node-html-parser (Task 3)
lib/liga/parse-club-teams.ts   clubTeams → Season (Task 3)
lib/liga/parse-club-meetings.ts clubMeetings → Match[] (Task 3)
lib/liga/parse-group.ts        Tabelle, Ranglisten, Bestleistungen (Task 4)
lib/liga/parse-report.ts       Spielbericht, Spielort-Adresse (Task 5)
lib/liga/links.ts              Darthelfer/3K parsen + zuordnen (Task 6)
lib/liga/darthelfer-operators.ts bekannte Veranstalter-IDs (Task 6)
lib/liga/client.ts             splitMatches, berlinToday, Labels (Task 7)
components/liga/use-now.ts     Zeit erst nach dem Mounten (Task 7)
lib/liga/urls.ts               URL-Bau (Task 8)
lib/liga/fetch.ts              fetchText/fetchJson/orNull, ungecacht (Task 8)
lib/liga/data.ts               gecachte Quellen (Task 8)
components/liga/*              UI (Tasks 9–12)
components/ui/*                shadcn (Task 1, Task 9)
app/...                        Routen (Tasks 9–13)
tests/fixtures/*               gespeicherte Seiten (liegen schon im Repo)
tests/*.test.ts                Vitest
```

---

### Task 1: Werkzeuge einrichten

**Files:**
- Modify: `package.json`, `app/globals.css` (durch shadcn), `.gitignore` (schon geändert: `/.superpowers/`)
- Create: `vitest.config.ts`, `components.json` (shadcn), `lib/utils.ts` (shadcn), `tests/smoke.test.ts`

**Interfaces:**
- Produces: `npm test` (Vitest, Node-Umgebung, Alias `@` → Repo-Wurzel); `cn()` aus `@/lib/utils`.

- [ ] **Step 1:** Abhängigkeiten installieren: `npm i lucide-react node-html-parser` und `npm i -D vitest`.
- [ ] **Step 2:** shadcn initialisieren (Skill `shadcn` lesen, Tailwind-4-Variante, Grundfarbe neutral/„zinc“, CSS-Variablen an). Danach `npx shadcn@latest add button tabs select table skeleton`.
- [ ] **Step 3:** `vitest.config.ts` mit `test.environment = 'node'`, `test.include = ['tests/**/*.test.ts']`, `resolve.alias = { '@': <Repo-Wurzel> }`. In `package.json` das Script `"test": "vitest run"`.
- [ ] **Step 4:** `tests/smoke.test.ts`: liest `tests/fixtures/clubTeams.html` mit `fs.readFileSync` und prüft `expect(html).toContain('Mittelfranken 2026/27')`.
- [ ] **Step 5:** `npm test` zeigt 1 passed. `npm run lint` ohne Fehler. `npm run build` läuft durch.
- [ ] **Step 6:** Commit: `chore: vitest, shadcn, lucide, fixtures` (inklusive `tests/fixtures/`, `.gitignore`, Spec und Plan unter `docs/`).

### Task 2: Typen und Text-Helfer

**Files:**
- Create: `lib/liga/types.ts`, `lib/liga/text.ts`
- Test: `tests/text.test.ts`

**Interfaces:**
- Produces (`types.ts`):
```ts
export type Numeral = 'I' | 'II' | 'III' | 'IV' | 'V' | 'VI'
export interface RothTeam { name: string; numeral: Numeral; slug: string /* 'roth-1'..'roth-6' */; league: string /* '5. Bezirksliga G' */; groupId: number; rank: number | null; points: string | null }
export interface Season { label: string /* 'Mittelfranken 2026/27' */; championship: string /* 'MFr 2026/27' */; from: string /* '2026-07-01' */; to: string /* '2027-06-30' */; teams: RothTeam[] }
export interface Venue { code: string; name: string | null; locationId: number | null }
export interface ExternalLink { source: 'darthelfer' | '3k'; url: string; live: boolean }
export interface Match {
  key: string            // `${groupId}|${home}|${away}`
  groupId: number; league: string
  date: string           // 'YYYY-MM-DD'
  time: string | null    // 'HH:MM'
  rescheduledFrom: { date: string; time: string } | null
  venue: Venue | null
  home: string; away: string
  rothSlug: string; rothIsHome: boolean
  score: { home: number; away: number } | null
  marker: 'NA' | 'W' | null
  approved: boolean
  report: { meetingId: number; championship: string; groupId: number } | null
  links: ExternalLink[]
}
export interface SeasonSnapshot { fetchedAt: string /* ISO */; season: Season; matches: Match[] }
export class ParseError extends Error {}
```
- Produces (`text.ts`): `normalizeName(s: string): string` (Whitespace zusammenfassen, trimmen, `‎` entfernen, Apostrophe unverändert); `rothTeamOf(name: string): Numeral | null` (exakt `^TSG 08 Roth( (II|III|IV|V|VI))?$` nach `normalizeName`; ohne Zusatz ist es `'I'`); `slugOf(n: Numeral): string` (`'I'`→`'roth-1'` … `'VI'`→`'roth-6'`); `germanDateToIso('13.12.2026') === '2026-12-13'`; `outcome(m: Match): 'S' | 'U' | 'N' | null` (aus Roth-Sicht, `null` ohne Score oder mit Marker).

- [ ] **Step 1: Failing tests** in `tests/text.test.ts`:
```ts
expect(normalizeName('Anarchy 05  III ')).toBe('Anarchy 05 III')
expect(normalizeName('1. ‎FC Pleinfeld')).toBe('1. FC Pleinfeld')
expect(rothTeamOf('TSG 08 Roth')).toBe('I')
expect(rothTeamOf('TSG 08 Roth II')).toBe('II')
expect(rothTeamOf('TSG 08 Roth  VI ')).toBe('VI')
expect(rothTeamOf('TSG 08 Rothenburg')).toBeNull()
expect(rothTeamOf('TSG 08 Roth VII')).toBeNull()
expect(slugOf('V')).toBe('roth-5')
expect(germanDateToIso('13.12.2026')).toBe('2026-12-13')
// outcome: Roth auswärts 4:8 → 'S'; Roth daheim 6:6 → 'U'; Roth daheim 1:11 → 'N'; marker 'NA' → null; score null → null
```
- [ ] **Step 2:** `npx vitest run tests/text.test.ts` schlägt fehl (Module fehlen).
- [ ] **Step 3:** `types.ts` und `text.ts` wie oben umsetzen.
- [ ] **Step 4:** Tests grün.
- [ ] **Step 5:** Commit `feat: liga types and text helpers`.

### Task 3: Parser für clubTeams und clubMeetings

**Files:**
- Create: `lib/liga/html.ts`, `lib/liga/parse-club-teams.ts`, `lib/liga/parse-club-meetings.ts`
- Test: `tests/parse-club.test.ts`

**Interfaces:**
- Consumes: Task 2.
- Produces: `cellText(el): string` (Text ohne Tags, Entities dekodiert, `normalizeName`) in `html.ts`; `parseClubTeams(html: string): Season`; `parseClubMeetings(html: string, teams: RothTeam[]): Match[]` (jeweils `links: []`).

Regeln aus dem Spec, Abschnitt „Parsing-Regeln“. Zusätzlich:
- **clubTeams:** Die Seite hat **eine** `table.result-set` mit drei Abschnitten, getrennt durch Zeilen mit `h2` („Mittelfranken 2026/27“, „BDV-Pokal 2026/27“, „Mittelfranken Pokal 2026/27“). Zeilen der Reihe nach lesen; jede `h2`-Zeile beginnt einen Abschnitt. Nur Abschnitte, deren `h2` mit „Mittelfranken “ beginnt und nicht „Pokal“ enthält. Spaltenzuordnung über Kopfzeile („Mannschaft“, „Liga“, „Tab.-Rang“, „Punkte“). `groupId` und `championship` kommen aus dem `groupPage`-Link der Zeile (`championship=MFr+2026%2F27` → `'MFr 2026/27'`). `from`/`to` folgen aus dem Label („2026/27“ → `2026-07-01`/`2027-06-30`). Gibt es mehrere passende Abschnitte, gewinnt der mit dem höchsten Startjahr. Ohne Abschnitt `ParseError`.
- **clubMeetings:** Spaltenzuordnung über die `th`-Texte. Zeilen, deren „Liga“ `KUP` oder `8er-Cup` ist, und Zeilen ohne Roth-Team aus `teams` verwerfen. `groupId` = Gruppe des Roth-Teams. Venue-Name aus `span[title]`, `locationId` aus `location=` im `courtInfo`-Link. Report aus dem `MeetingReport`-Link (`meeting`, `championship` dekodiert, `group`). `approved` = Zeile enthält `img[alt="Spielbericht genehmigt"]`. Marker = erste nicht-leere Zelle nach „Spiele“, wenn sie `NA` oder `W` ist.

- [ ] **Step 1: Failing tests** (Fixtures aus `tests/fixtures/`):
```ts
const season = parseClubTeams(read('clubTeams.html'))
expect(season).toMatchObject({ label: 'Mittelfranken 2026/27', championship: 'MFr 2026/27', from: '2026-07-01', to: '2027-06-30' })
expect(season.teams.map(t => t.groupId)).toEqual([211700, 211748, 211773, 211749, 211752, 211751])
expect(season.teams[0]).toEqual({ name: 'TSG 08 Roth', numeral: 'I', slug: 'roth-1', league: '1. Bezirksliga', groupId: 211700, rank: 5, points: '5:7' })
expect(season.teams[4]).toMatchObject({ name: 'TSG 08 Roth V', league: '5. Bezirksliga G', groupId: 211752, rank: 1, points: '12:2' })
expect(JSON.stringify(season)).not.toContain('Friedrich')        // keine Verantwortlichen
expect(() => parseClubTeams('<html></html>')).toThrow(ParseError)

const ms = parseClubMeetings(read('clubMeetings-season.html'), season.teams)
expect(ms).toHaveLength(98)                                       // 106 Zeilen minus 8 Pokal
expect(ms.filter(m => m.score).length).toBe(41)
expect(ms.filter(m => m.score && !m.approved).length).toBe(4)
const fuerth = ms.find(m => m.key === '211752|ASV Fürth e.V. IV|TSG 08 Roth V')!
expect(fuerth).toMatchObject({ date: '2026-12-12', time: '15:00', rothSlug: 'roth-5', rothIsHome: false, score: { home: 4, away: 8 }, approved: false, report: { meetingId: 6113258, championship: 'MFr 2026/27', groupId: 211752 } })
const dsv = ms.find(m => m.key === '211700|DSV Nürnberg II|TSG 08 Roth')!
expect(dsv).toMatchObject({ date: '2026-12-13', time: '19:00', rescheduledFrom: { date: '2026-12-19', time: '20:00' }, venue: { code: '09060420', name: 'Dart Inn', locationId: 21827 }, score: null, report: null, rothSlug: 'roth-1' })
// Folgezeile ohne eigenes Datum erbt das Datum
expect(ms.find(m => m.key === "211773|Finnigan's Harp Nbg. V|TSG 08 Roth III")!.date).toBe('2026-12-11')
expect(parseClubMeetings(read('clubMeetings-empty.html'), season.teams)).toEqual([])
expect(() => parseClubMeetings('<html><body>Wartung</body></html>', season.teams)).toThrow(ParseError)
```
- [ ] **Step 2:** Tests schlagen fehl.
- [ ] **Step 3:** Parser umsetzen (node-html-parser, `parse(html)`; Selektoren `table.result-set`, `td.tabelle-rowspan`).
- [ ] **Step 4:** Tests grün.
- [ ] **Step 5:** Commit `feat: parse nuLiga club teams and meetings`.

### Task 4: Parser für Tabelle, Ranglisten, Bestleistungen

**Files:**
- Create: `lib/liga/parse-group.ts`
- Test: `tests/parse-group.test.ts`

**Interfaces:**
- Produces:
```ts
export interface StandingRow { rank: number; team: string; played: number; won: number; drawn: number; lost: number; games: string; diff: string; legs: string; points: string; marker: 'up' | 'down' | null }
export interface PlayerRow { rank: number | null; personId: number | null; player: string; team: string; singles: string; doubles: string; points: number }
export interface BestRow { count: number; value: number; personId: number | null; player: string; team: string }   // personId aus dem playerPortrait-Link (person=…)
parseStandings(html: string): StandingRow[]          // erste table.result-set; Spalten über Kopf („Rang“, „Mannschaft“, „Begegnungen“, „S“, „U“, „N“, „Spiele“, „+/-“, „Legs“, „Punkte“); Marker aus img alt Aufsteiger/Absteiger
parsePlayerRanking(html: string): PlayerRow[]        // leere Rang-Zelle → null (punktgleich mit der Zeile darüber; Anzeige schreibt den Rang fort)
parseBestPerformances(html: string): BestRow[]       // Spalten „Anzahl“, „Wert“, „Spieler“, „Mannschaft“; „Keine Bestleistungen erzielt.“ → []
rothBest(rows: BestRow[]): BestRow[]                 // nur team beginnt mit 'TSG 08 Roth'; Duplikate (gleiche personId + value) zu einer Zeile mit höchstem count zusammenfassen; verschiedene Werte einer Person bleiben
```
Ohne `table.result-set` und ohne Leertext: `ParseError`.

- [ ] **Step 1: Failing tests:**
```ts
const st = parseStandings(read('groupPage-211752.html'))
expect(st).toHaveLength(9)
expect(st[0]).toEqual({ rank: 1, team: 'TSG 08 Roth V', played: 7, won: 6, drawn: 0, lost: 1, games: '56:28', diff: '+28', legs: '199:132', points: '12:2', marker: 'up' })
const pr = parsePlayerRanking(read('rankingPoints-211752.html'))
expect(pr).toHaveLength(65)
const roth = pr.filter(p => p.team.startsWith('TSG 08 Roth'))
expect(roth).toHaveLength(6)
expect(roth[0]).toMatchObject({ rank: 1, player: 'Binder, Felix', team: 'TSG 08 Roth V', singles: '10:1', doubles: '9:2', points: 29 })
expect(roth[0].personId).toEqual(expect.any(Number))
expect(roth.find(p => p.player === 'Vogel, Devin')!.rank).toBeNull()
const hf = parseBestPerformances(read('rankingHighFinishes-211752.html'))
expect(hf.filter(b => b.team === 'TSG 08 Roth V')[0]).toMatchObject({ count: 1, value: 108, player: 'Wiedbrauck, Fabian', team: 'TSG 08 Roth V' })
expect(hf.filter(b => b.personId === 2500459)).toHaveLength(4)                 // Hüttinger: 156/146/129/120 bleiben getrennt
const b180 = parseBestPerformances(read('ranking180-211700.html'))
expect(b180.find(b => b.team === 'TSG 08 Roth')).toMatchObject({ count: 7, value: 180, player: 'Krasniqi, Armend', team: 'TSG 08 Roth' })
expect(b180.filter(b => b.personId === 2475219)).toHaveLength(2)               // Ötter unter zwei Teams
expect(rothBest(b180).every(b => b.team.startsWith('TSG 08 Roth'))).toBe(true)
expect(rothBest([{ count: 1, value: 180, personId: 1, player: 'A', team: 'TSG 08 Roth' }, { count: 2, value: 180, personId: 1, player: 'A', team: 'TSG 08 Roth II' }])).toEqual([{ count: 2, value: 180, personId: 1, player: 'A', team: 'TSG 08 Roth II' }])
expect(() => parseStandings('<html></html>')).toThrow(ParseError)
```
- [ ] **Step 2:** Rot. **Step 3:** Umsetzen. **Step 4:** Grün.
- [ ] **Step 5:** Commit `feat: parse standings and player rankings`.

### Task 5: Parser für Spielbericht und Spielort

**Files:**
- Create: `lib/liga/parse-report.ts`
- Test: `tests/parse-report.test.ts`

**Interfaces:**
- Produces:
```ts
export interface ReportGame { pos: string /* '1-1', 'D1-D1' */; home: string[]; away: string[]; legs: string; winner: 'home' | 'away' }
export interface MatchReport { home: string; away: string; result: string /* '9:3' */; legs: string /* '31:15' */; games: ReportGame[]; approved: boolean; oneEighties: BestRow[]; highFinishes: BestRow[]; lowDarts: BestRow[] }
export interface VenueAddress { street: string; zip: string; city: string }
parseReport(html: string): MatchReport
parseVenueAddress(html: string): VenueAddress | null
```
- Spiele: erste `table.result-set`. Kopfzeile liefert Heim/Gast. Leere Trennzeilen überspringen. Doppel-Zellen enthalten zwei Spieler-Links, getrennt durch `<br>`. Die Gewinnerseite ergibt sich aus „Sätze“ (`1:0` → home). Die letzte Zeile `['', 'Legs: 31:15', '9:3', '9:3']` liefert `legs` und `result` (letzte Zelle).
- Bestleistungen: Tabellen hinter den `h2` „Bestleistungen 180er“, „… High Finishes“, „… Low Darts“. Leertext „Keine Bestleistungen erzielt.“ ergibt `[]`. Zeilenparser aus Task 4 (`BestRow`) wiederverwenden.
- `approved` = Text „Spielbericht durch Spielleiter genehmigt.“ vorhanden.
- Adresse: `<p>` nach `h2` „Hallenadresse“. Erste Zeile ist die Straße, danach PLZ und Ort.

- [ ] **Step 1: Failing tests:**
```ts
const r = parseReport(read('report-6113252.html'))
expect(r).toMatchObject({ home: 'Dartfreunde Wassermungenau', away: 'TSG 08 Roth V', result: '9:3', legs: '31:15', approved: true })
expect(r.games).toHaveLength(12)                  // Leerzeilen zwischen den Blöcken überspringen
expect(r.games[0]).toEqual({ pos: '1-1', home: ['Selz, Fabian'], away: ['Friedrich, Frank'], legs: '3:1', winner: 'home' })
expect(r.games.find(g => g.pos === 'D1-D1')!.home).toEqual(['Endner, Markus', 'Wagner, Andreas'])
expect(r.highFinishes).toHaveLength(1)
expect(r.highFinishes[0]).toMatchObject({ count: 1, value: 108, player: 'Endner, Markus', team: 'Dartfreunde Wassermungenau' })
expect(r.oneEighties).toEqual([])
expect(parseVenueAddress(read('courtInfo-23110.html'))).toEqual({ street: 'Ostring 28', zip: '91154', city: 'Roth' })
expect(parseVenueAddress('<html></html>')).toBeNull()
```
- [ ] **Step 2:** Rot. **Step 3:** Umsetzen. **Step 4:** Grün.
- [ ] **Step 5:** Commit `feat: parse match report and venue`.

### Task 6: Darthelfer und 3K parsen und zuordnen

**Files:**
- Create: `lib/liga/links.ts`, `lib/liga/darthelfer-operators.ts`
- Test: `tests/links.test.ts`

**Interfaces:**
- Consumes: `Match`, `ExternalLink`, `normalizeName`, `rothTeamOf`, `slugOf` (Task 2).
- Produces:
```ts
export interface DhTournament { id: string; title: string; date: string /* ISO aus beginnString */; operatorId: string; live: boolean }
export interface K3Event { id: number; dbId: number; home: string /* nuLiga-Name, 'TSG 08 Roth I' → 'TSG 08 Roth' */; away: string; date: string /* Europe/Berlin */ }
parseDarthelferList(json: unknown): DhTournament[]       // liveTournaments (live: true) + tournaments
parseDarthelferOperator(json: unknown): DhTournament[]   // allTournamentsNew/Started/Closed (live: false)
parseK3Events(json: unknown): K3Event[]                  // nur eventTypeCd 'LEAGUE' und name ~ /^TSG 08 Roth (I|II|III|IV|V|VI) - (.+)$/
attachLinks(matches: Match[], dh: DhTournament[], k3: K3Event[]): Match[]   // neue Objekte, matches unverändert
export const DARTHELFER_OPERATORS: readonly { id: string; club: string }[]
operatorsToQuery(matches: Match[], today: string): string[]
  // IDs der Veranstalter, deren `club` Präfix des Heimteams eines Spiels ist, das in den 30 Tagen vor `today` (einschließlich) lag und keinen Darthelfer-Link hat; ohne Duplikate
```
- Darthelfer-Zuordnung: `title` an „ vs. “ teilen; beide Seiten nach `normalizeName` gleich `home`/`away` des Spiels, Datum ±1 Tag. URL: `https://www.darthelfer.de/public/tournament/<id>`. Ist das Turnier live, wird `live: true` gesetzt und die URL lautet `https://www.darthelfer.de/public/tournament/liveview/<id>`. Doppelte IDs (live und tournaments) nur einmal.
- 3K-Zuordnung: gleicher Heim-/Gastname und gleiches Datum. `datetime` (z. B. `2027-01-09T23:00:00.000+0000`) in Europe/Berlin umrechnen (`Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin' })`). URL: `https://portal.3k-darts.com/frontend/events/<dbId>/event/<id>`. `live` immer `false`.
- Ungültiges JSON (kein Objekt/Array) ergibt `[]`, keine Exception. Fehlende Teil-Arrays (z. B. `allTournamentsNew` fehlt im Fixture) zählen als leer.
- `DARTHELFER_OPERATORS` (`id` → `club` = Präfix des Heimteams):
  `85ffd143-bab7-4328-9a15-db97fe38b2fb` → `ASV Fürth`, `10734a83-3369-4ed9-a1ab-ab8372054808` → `DC Alfalter`, `1d68b915-9bf9-4a45-ba7e-24096be834c9` → `ASV Darters Biberttal` (Veranstalter ASV Weinzierlein), `5e0d661e-bf33-4b28-87f1-93aeff3aa431` → `Dartverein Erlangen`, `e77e25ce-9de8-4317-8bc6-86cff0689591` → `DC Flying Eagles`, `9cca2936-10af-4ca2-ab91-507ac2a80615` → `TSV Schnelldorf`, `ce63da7c-2174-422a-a465-3f487e00c1c7` → `Dartdragons Moosbach`. Herkunft als Kommentar: Darthelfer `public/tournaments` vom 12.12.2026 und Skill `dart-liga-analyse`.

- [ ] **Step 1: Failing tests** (Spiele aus Task 3 mit den Fixtures erzeugen):
```ts
const dh = parseDarthelferList(readJson('darthelfer-tournaments.json'))
expect(dh.find(t => t.id === 'a53fe99d-4549-4b67-bf5c-82ab774190fc')).toMatchObject({ date: '2026-12-12', live: false, operatorId: '85ffd143-bab7-4328-9a15-db97fe38b2fb' })
const k3 = parseK3Events(readJson('k3-1674.json'))
expect(k3.find(e => e.id === 53588)).toEqual({ id: 53588, dbId: 4, home: 'TSG 08 Roth V', away: 'ASV Darters Biberttal', date: '2027-01-10' })
const linked = attachLinks(ms, dh, k3)
expect(linked.find(m => m.key === '211752|ASV Fürth e.V. IV|TSG 08 Roth V')!.links).toEqual([{ source: 'darthelfer', url: 'https://www.darthelfer.de/public/tournament/a53fe99d-4549-4b67-bf5c-82ab774190fc', live: false }])
expect(linked.find(m => m.key === '211752|TSG 08 Roth V|ASV Darters Biberttal')!.links).toEqual([{ source: '3k', url: 'https://portal.3k-darts.com/frontend/events/4/event/53588', live: false }])
// live: synthetisches Turnier, Fürth-Spiel als live
const live = attachLinks(ms, [{ id: 'x', title: 'ASV Fürth e.V. IV vs. TSG 08 Roth V', date: '2026-12-12', operatorId: 'o', live: true }], [])
expect(live.find(m => m.key === '211752|ASV Fürth e.V. IV|TSG 08 Roth V')!.links[0]).toEqual({ source: 'darthelfer', url: 'https://www.darthelfer.de/public/tournament/liveview/x', live: true })
expect(attachLinks(ms, [], []).every(m => m.links.length === 0)).toBe(true)
expect(parseDarthelferList(null)).toEqual([])
expect(parseK3Events({ foo: 1 })).toEqual([])
expect(parseDarthelferOperator(readJson('darthelfer-operator-fuerth.json')).some(t => t.title === 'ASV Fürth e.V. IV vs. TSG 08 Roth V')).toBe(true)
const m0 = ms[0]
const alf = (date: string, links: ExternalLink[] = []) => ({ ...m0, home: 'DC Alfalter III', date, links })
expect(operatorsToQuery([alf('2026-12-01')], '2026-12-12')).toEqual(['10734a83-3369-4ed9-a1ab-ab8372054808'])
expect(operatorsToQuery([alf('2026-10-01')], '2026-12-12')).toEqual([])
expect(operatorsToQuery([alf('2026-12-01', [{ source: 'darthelfer', url: 'u', live: false }])], '2026-12-12')).toEqual([])
```
- [ ] **Step 2:** Rot. **Step 3:** Umsetzen. **Step 4:** Grün.
- [ ] **Step 5:** Vor dem Commit den 3K-Link `https://portal.3k-darts.com/frontend/events/4/event/53588` einmal im Browser öffnen. Er muss das Event „TSG 08 Roth V - ASV Darters Biberttal“ zeigen. Sonst das URL-Muster korrigieren und die Tests anpassen.
- [ ] **Step 6:** Commit `feat: match Darthelfer and 3K links`.

### Task 7: Client-Logik (heute, Einteilung, Labels, Teamwahl)

**Files:**
- Create: `lib/liga/client.ts`, `components/liga/use-team-choice.ts`, `components/liga/use-now.ts`
- Test: `tests/client.test.ts`

**Interfaces:**
- Consumes: `Match`, `outcome` (Task 2).
- Produces:
```ts
berlinToday(now?: Date): string                         // 'YYYY-MM-DD' in Europe/Berlin
splitMatches(matches: Match[], today: string): { upcoming: Match[]; results: Match[] }
  // upcoming: date >= today und ohne Score, aufsteigend nach date+time; results: alle übrigen (Score vorhanden oder date < today), absteigend
dayLabel(date: string, today: string): string           // 'Heute' | 'Morgen' | 'Gestern' | 'Sa 19.12.'
standLabel(fetchedAt: string, now: Date): { text: string; stale: boolean }   // 'Stand 21:40' bzw. 'Stand 11.12., 21:40'; stale ab > 2 h
filterByTeam(matches: Match[], slug: string | 'alle'): Match[]
useTeamChoice(): [string | 'alle', (v: string | 'alle') => void]   // localStorage-Key 'liga.team', Default 'alle', SSR-sicher
// components/liga/use-now.ts
useNow(): Date | null   // useSyncExternalStore, Server-Snapshot null; aktualisiert jede Minute. Einzige Stelle, an der der Client die Uhrzeit liest.
```
- Ein Spiel mit Score und Datum heute steht unter `results`. Ein heutiges Spiel ohne Score steht unter `upcoming`.

- [ ] **Step 1: Failing tests:**
```ts
expect(berlinToday(new Date('2026-12-13T22:30:00Z'))).toBe('2026-12-13')   // 23:30 Berlin
expect(berlinToday(new Date('2026-12-13T23:30:00Z'))).toBe('2026-12-14')   // 00:30 Berlin
expect(berlinToday(new Date('2027-03-28T00:30:00Z'))).toBe('2027-03-28')   // 01:30 MEZ, vor der Umstellung
expect(berlinToday(new Date('2027-03-28T22:30:00Z'))).toBe('2027-03-29')   // 00:30 MESZ; fester +1-Offset fällt hier durch
expect(berlinToday(new Date('2026-10-25T22:30:00Z'))).toBe('2026-10-25')   // 23:30 MEZ nach Rückstellung
const { upcoming, results } = splitMatches(ms, '2026-12-12')
expect(upcoming[0].key).toBe('211700|DSV Nürnberg II|TSG 08 Roth')          // 13.12.
expect(results[0].key).toBe('211752|ASV Fürth e.V. IV|TSG 08 Roth V')       // 12.12., Score vorhanden
const overdue = { ...upcoming[0], key: 'x', date: '2026-11-01', score: null }
const s2 = splitMatches([overdue, upcoming[0]], '2026-12-12')
expect(s2.upcoming.map(m => m.key)).toEqual([upcoming[0].key])
expect(s2.results.map(m => m.key)).toEqual(['x'])
expect(dayLabel('2026-12-13', '2026-12-12')).toBe('Morgen')
expect(dayLabel('2026-12-19', '2026-12-12')).toBe('Sa 19.12.')
expect(standLabel('2026-12-12T20:40:00Z', new Date('2026-12-12T21:00:00Z'))).toEqual({ text: 'Stand 21:40', stale: false })
expect(standLabel('2026-12-11T20:40:00Z', new Date('2026-12-12T21:00:00Z'))).toEqual({ text: 'Stand 11.12., 21:40', stale: true })
expect(filterByTeam(ms, 'roth-5').every(m => m.rothSlug === 'roth-5')).toBe(true)
```
- [ ] **Step 2:** Rot. **Step 3:** Umsetzen. `useTeamChoice` mit `useSyncExternalStore` oder `useEffect`, ohne Hydration-Warnung. **Step 4:** Grün.
- [ ] **Step 5:** Commit `feat: client-side split, labels and team choice`.

### Task 8: Datenquellen mit Cache

**Files:**
- Create: `lib/liga/urls.ts`, `lib/liga/fetch.ts`, `lib/liga/data.ts`
- Test: `tests/urls.test.ts`, `tests/fetch.test.ts`

**Interfaces:**
- Consumes: alle Parser (Tasks 3–6).
- Produces:
```ts
// urls.ts
nuliga.clubTeams(): string
nuliga.clubMeetings(from: string, to: string): string     // ISO rein, DD.MM.YYYY in der URL
nuliga.groupPage(championship: string, groupId: number): string
nuliga.ranking(type: 'rankingPoints' | 'ranking180' | 'rankingHighFinishes', championship: string, groupId: number): string
nuliga.report(r: { meetingId: number; championship: string; groupId: number }): string
nuliga.courtInfo(locationId: number): string
DARTHELFER_LIST, darthelferOperator(id: string), K3_ROTH
// fetch.ts (ungecacht, keine Direktive, kein cacheLife; in Vitest testbar)
fetchText(url: string): Promise<string>                    // Header aus Global Constraints, 10 s Timeout (AbortSignal.timeout), wirft bei !ok
fetchJson(url: string): Promise<unknown>
orNull<T>(p: Promise<T>): Promise<T | null>                // fängt jeden Fehler, loggt ihn mit console.warn
// data.ts: jede Funktion mit eigenem 'use cache' (Funktionsebene) + genau einem cacheLife + cacheTag('nuliga'); jede wirft bei Fehlern
getSeason(): Promise<{ fetchedAt: string; season: Season }>                       // cacheLife('default')
getDarthelferList(): Promise<DhTournament[]>                                     // cacheLife('default')
getK3Roth(): Promise<K3Event[]>                                                  // cacheLife('default')
getOperatorTournaments(operatorId: string): Promise<DhTournament[]>              // cacheLife('hours')
getSnapshot(): Promise<SeasonSnapshot>                                           // cacheLife('default'); getSeason + clubMeetings für season.from..to;
  // Links: dh = (await orNull(getDarthelferList())) ?? [], k3 = (await orNull(getK3Roth())) ?? [];
  // linked = attachLinks(matches, dh, k3); danach für operatorsToQuery(linked, berlinToday()) je orNull(getOperatorTournaments(id)) und erneut attachLinks.
  // Ein Ausfall von Darthelfer/3K steckt damit höchstens 15 min als „ohne Links“ im Snapshot (gewollt). fetchedAt = new Date().toISOString() (im Cache erlaubt, eingefroren).
getStandings(groupId: number, championship: string): Promise<{ fetchedAt: string; rows: StandingRow[] }>    // cacheLife('default')
getPlayerRanking(groupId: number, championship: string): Promise<{ fetchedAt: string; rows: PlayerRow[] }>   // type=rankingPoints; cacheLife('hours')
getBest(type: 'ranking180' | 'rankingHighFinishes', groupId: number, championship: string): Promise<{ fetchedAt: string; rows: BestRow[] }>   // cacheLife('hours')
getReport(r: NonNullable<Match['report']>): Promise<MatchReport>   // cacheLife nach dem Parsen: approved → 'days', sonst 'default' (genau ein Aufruf)
getVenueAddress(locationId: number): Promise<VenueAddress | null>  // cacheLife('weeks'); null nur, wenn die Seite keine Adresse hat; Abruffehler werfen
```
- `getSnapshot` filtert keine Spiele nach Datum. Das passiert im Client.

- [ ] **Step 1: Failing tests** `tests/urls.test.ts`:
```ts
expect(nuliga.clubMeetings('2026-07-01', '2027-06-30')).toBe(`${BASE}/clubMeetings?club=2362&searchType=1&searchTimeRangeFrom=01.07.2026&searchTimeRangeTo=30.06.2027`)
expect(nuliga.groupPage('MFr 2026/27', 211752)).toBe(`${BASE}/groupPage?championship=MFr+2026%2F27&group=211752`)
expect(nuliga.ranking('ranking180', 'MFr 2026/27', 211700)).toBe(`${BASE}/groupPortrait?site=GroupPortraitPage&displayTyp=gesamt&type=ranking180&championship=MFr+2026%2F27&group=211700`)
```
  `tests/fetch.test.ts`: `fetchText` mit gemocktem `globalThis.fetch` sendet `accept-language: de-DE` und einen User-Agent, der mit `TSG08RothDartApp/1.0` beginnt; bei Status 500 wirft es. `await orNull(Promise.reject(new Error('x')))` ist `null`, `await orNull(Promise.resolve(1))` ist `1`. `data.ts` wird nicht in Vitest getestet (`cacheLife()` existiert nur unter Next), sondern in Step 4 im Dev-Server.
- [ ] **Step 2:** Rot. **Step 3:** Umsetzen. Vorher `use-cache.md` (inkl. „Thrown errors“, „Runtime caching considerations“), `cacheLife.md`, `cacheTag.md` und `guides/incremental-static-regeneration-cache-components.md` lesen. Prüfen, was bei einem Fehler in der Hintergrund-Revalidierung passiert (erwartet: alte Version bleibt).
- [ ] **Step 4:** `npm test` grün. Dann in `app/page.tsx` vorübergehend die Zahl `(await getSnapshot()).matches.length` rendern. `npm run dev` zeigt eine Zahl > 0 (am 12.12.2026: 98), ohne Fehler im Terminal. Dann `DARTHELFER_LIST` vorübergehend auf eine ungültige URL setzen: Die Zahl bleibt gleich, im Terminal steht eine Warnung. Beides zurückbauen.
- [ ] **Step 5:** Commit `feat: cached nuLiga, Darthelfer and 3K sources`.

### Task 9: App-Gerüst, Design-Tokens, Navigation, noindex

**Files:**
- Modify: `app/layout.tsx`, `app/globals.css`
- Create: `app/robots.ts`, `components/liga/bottom-nav.tsx`, `components/liga/page-header.tsx`
- Test: `tests/robots.test.ts`

**Interfaces:**
- Produces: `<PageHeader title: string; fetchedAt?: string />` (client, nutzt `useNow()` und `standLabel`; solange `useNow()` `null` ist, wird kein „Stand“-Text gerendert, nur ein gleich hoher leerer Platz; gedämpftes „evtl. nicht aktuell“ bei `stale`); `<BottomNav />` mit Einträgen „Spiele“ (`/`, lucide `CalendarDays`) und „Tabellen“ (`/tabellen`, lucide `ListOrdered`). Aktiver Eintrag in Akzentfarbe, `aria-current="page"`.

- [ ] **Step 1: Failing test:** `robots()` aus `app/robots.ts` liefert `{ rules: { userAgent: '*', disallow: '/' } }`.
- [ ] **Step 2:** Rot. **Step 3:** Umsetzen:
  - **`layout.tsx`:** `lang="de"`. Metadaten: Titel `TSG 08 Roth Dart`, Beschreibung „Spiele, Ergebnisse und Tabellen der Dart-Teams der TSG 08 Roth“, `robots: { index: false, follow: false }`, `appleWebApp: { title: 'TSG Dart', statusBarStyle: 'default' }`. `viewport.themeColor` hell `#ffffff`, dunkel `#16191a`. Body mit Geist und `pb` für die untere Leiste.
  - **`globals.css`:** shadcn-Variablen auf die Spec-Farben setzen (`--primary` = `#DC0D15`, neutrale Töne kühl von `#32383A`), dazu Token `--win: #008C3C`. Dunkelmodus per `prefers-color-scheme`. `font-family` = Geist (das Arial aus der Vorlage entfernen).
- [ ] **Step 4:** Grün. Danach `npm run build` erfolgreich. Im Browser bei 390 px sind Header und Leiste sichtbar und der Quelltext enthält `<meta name="robots" content="noindex, nofollow">`.
- [ ] **Step 5:** Commit `feat: app shell, theme tokens, noindex`.

### Task 10: Startseite „Spiele“

**Files:**
- Modify: `app/page.tsx`
- Create: `components/liga/games-view.tsx` (client), `components/liga/match-row.tsx`, `components/liga/result-mark.tsx`, `app/loading.tsx` (falls `Suspense` es verlangt)

**Interfaces:**
- Consumes: `getSnapshot` (Task 8), `splitMatches`, `filterByTeam`, `dayLabel`, `berlinToday`, `useTeamChoice`, `useNow` (Task 7), `PageHeader` (Task 9).
- `GamesView` rendert, solange `useNow()` `null` ist, das Lade-Skelett der Liste (gleiche Zeilenform). Erst danach berechnet es `berlinToday(now)` und `splitMatches`.
- Produces: `<MatchRow match: Match; mode: 'upcoming' | 'result'; teams: RothTeam[] />` verlinkt auf `/spiel/${encodeURIComponent(match.key)}`. `<ResultMark match: Match />` zeigt S (grün gefüllt), U (umrandet), N (grau), „nicht angetreten“/„Wertung“ bei Marker und „Ergebnis fehlt noch“ ohne Score.

Verhalten laut Spec „1. Spiele“ und „Präzisierungen“:
- **Umschalter:** shadcn `Tabs` mit „Nächste Spiele“ (Standard) und „Ergebnisse“.
- **Teamauswahl:** shadcn `Select` mit „Alle Teams“ und `Roth I…VI` aus `season.teams`, gebunden an `useTeamChoice`.
- **Listenaufbau:** Gruppiert nach `dayLabel`. Jede Zeile zeigt die Teammarke (Numeral), „gegen X“ oder „bei X“, darunter Liga und bei Heimspielen den Venue-Namen. Rechts steht die Zeit oder der Score aus Roth-Sicht (Roth zuerst) mit `ResultMark`.
- **Zusätze:** „verlegt“ (klein, gedämpft), „vorläufig“ (Score ohne `approved`), „Live“ (Akzent) wenn `links[0]?.live`, sonst „Darthelfer“ oder „3K“ in gedämpfter Schrift.
- **Leere Listen:** „Keine anstehenden Spiele“ bzw. „Noch keine Ergebnisse in dieser Saison“, gefiltert mit Teamname.
- **Ohne Vorlage:** Keine Karten, keine Schatten. Zeilen mit Trennlinie.

- [ ] **Step 1:** Vor dem UI-Bau Skill `ui-taste` und `frontend-design` laden. Zielbild ist der Mockup „Start · Nächste Spiele“ (`.superpowers/brainstorm/*/content/b-umfang-v2.html`) bei 390 px.
- [ ] **Step 2:** Komponenten umsetzen. Die Seite ist ein Server Component, das `getSnapshot()` awaited und an `GamesView` übergibt.
- [ ] **Step 3:** `npm run build`. Die Route `/` erscheint als vorgerendert (Build-Ausgabe), ohne „blocking-route“- und ohne „current time“-Fehler und ohne Hydration-Warnung im Browser.
- [ ] **Step 4:** Im Browser bei 390 px hell/dunkel prüfen:
  - Die erste Zeile unter „Nächste Spiele“ ist das früheste Spiel ohne Ergebnis ab heute laut Snapshot (Vergleich mit nuLiga-Vereinsseite).
  - Ein verlegtes Spiel zeigt „verlegt“, ein Spiel mit Darthelfer-Treffer „Darthelfer“, ein ungenehmigtes Ergebnis „vorläufig“ (falls am Prüftag vorhanden; sonst mit Fixtures im Test belegt).
  - Teamwahl „Roth V“ bleibt nach dem Neuladen erhalten.
- [ ] **Step 5:** Commit `feat: games page with filter and tabs`.

### Task 11: Spieldetail

**Files:**
- Create: `app/spiel/[key]/page.tsx`, `components/liga/match-detail.tsx`, `components/liga/report-view.tsx`

**Interfaces:**
- Consumes: `getSnapshot`, `getReport`, `getVenueAddress` (Task 8); `ResultMark`, `dayLabel` (Tasks 7, 10).
- Produces: Route `/spiel/[key]`. Links nutzen `encodeURIComponent(match.key)`. Next reicht den Parameter **kodiert** an den Code weiter: immer mit `decodeURIComponent(key)` vergleichen. Unbekannter Key ruft `notFound()` auf.

Verhalten laut Spec „2. Spieldetail“:
- **Kopf:** Heim : Gast, Liga, Datum und Zeit, „verlegt, ursprünglich Sa 19.12. 20:00“.
- **Spielort:** Name und Adresse (wenn vorhanden). Knopf „Route“ zu `https://www.google.com/maps/dir/?api=1&destination=<Straße>,<PLZ>+<Ort>`.
- **Externe Links:** „Live verfolgen“ bei `live`, sonst „Bei Darthelfer ansehen“ bzw. „Bei 3K ansehen“ (lucide `ExternalLink`, `target="_blank" rel="noopener"`).
- **Spielbericht** (nur mit `report`): Endstand, Legs, Spielliste mit Position und Spielern (Gewinner fett), Bestleistungen, „vorläufig“ ohne `approved`. Darunter „Bei nuLiga ansehen“.
- **Zurück:** Pfeil oben, der zur vorigen Seite navigiert (`router.back()`), mit Fallback auf `/`.

- [ ] **Step 1:** `dynamic-routes.md` („With Cache Components“), `generate-static-params.md` und `guides/incremental-static-regeneration-cache-components.md` lesen. Ohne `generateStaticParams` würde die Route bei jedem Aufruf neu gerendert. Deshalb `generateStaticParams` mit genau einem Eintrag (Key des ersten Spiels aus `getSnapshot()`), damit weitere Keys beim ersten Aufruf gerendert und gespeichert werden. `params` innerhalb einer `Suspense`-Grenze lesen.
- [ ] **Step 2:** Umsetzen. Der Spielbericht steht in einer eigenen `Suspense`-Grenze mit Skelett, damit Kopf und Ort sofort erscheinen.
- [ ] **Step 3:** `npm run build` ohne Fehler; `/spiel/[key]` erscheint als (teilweise) vorgerendert.
- [ ] **Step 4:** Im Browser prüfen:
  - `/spiel/211752%7CDartfreunde%20Wassermungenau%7CTSG%2008%20Roth%20V` zeigt 9:3 mit 12 Spielen und High Finish 108 Endner.
  - `/spiel/211700%7CDSV%20N%C3%BCrnberg%20II%7CTSG%2008%20Roth` zeigt „verlegt“ und den Spielort „Dart Inn“.
  - Ein unbekannter Key zeigt die Not-found-Seite (der HTTP-Status bleibt wegen Streaming 200, das ist laut `not-found.md` erwartet).
- [ ] **Step 5:** Commit `feat: match detail with report, venue and links`.

### Task 12: Tabellen und Spieler-Statistik

**Files:**
- Create: `app/tabellen/page.tsx`, `app/tabellen/[slug]/layout.tsx` (`generateStaticParams`), `app/tabellen/[slug]/page.tsx`, `app/tabellen/[slug]/spieler/page.tsx`, `components/liga/standings-table.tsx`, `components/liga/players-view.tsx`, `components/liga/team-list.tsx` (client, sortiert gemerktes Team nach oben)

**Interfaces:**
- Consumes: `getSeason`, `getStandings`, `getPlayerRanking`, `getBest`, `orNull` (Task 8); `rothBest` (Task 4); `useTeamChoice` (Task 7).
- Produces: Routen `/tabellen`, `/tabellen/roth-1` … `/tabellen/roth-6` und `/tabellen/<slug>/spieler`. `generateStaticParams` (Slugs aus `getSeason().season.teams`) steht in `app/tabellen/[slug]/layout.tsx`, damit es für beide Seiten gilt. Unbekannter Slug → `notFound()`.

Verhalten laut Spec „3. Tabellen“ und „Präzisierungen“:
- **Übersicht:** Eine Zeile pro Team mit Name, Liga, „Platz 1 · 12:2“. Das gemerkte Team steht oben und ist hervorgehoben. Am Ende steht „Inoffizielle Übersicht · Daten: nuLiga (BDV), Darthelfer, 3K“ mit Link zu nuLiga.
- **Liga-Seite:** Umschalter „Tabelle | Spieler“ als zwei Links (`/tabellen/<slug>` und `/tabellen/<slug>/spieler`), optisch wie Tabs.
  - **Tabelle:** shadcn `Table`. Auf schmalen Bildschirmen zeigt sie Rang, Team, Sp, Legs und Pkt, der Rest ist per horizontalem Scroll erreichbar. Die Roth-Zeile ist hervorgehoben, Auf-/Abstieg per lucide `ArrowUp`/`ArrowDown` mit `aria-label`.
- **Spieler-Seite:**
  - **Rangliste:** nur Roth-Spieler (`team.startsWith('TSG 08 Roth')`) mit Rang (`–` bei `null`), Einzel, Doppel und Punkten.
  - **Bestleistungen:** darunter „180er“ und „High Finishes“ der Roth-Spieler.
  - **Daten:** `orNull(getPlayerRanking(...))`, `orNull(getBest('ranking180', ...))`, `orNull(getBest('rankingHighFinishes', ...))`; Bestleistungen über `rothBest`.
  - **Ausfall:** Eine Quelle mit `null` blendet nur ihren Abschnitt aus.
- **Kopf:** Jede Seite hat `PageHeader` mit `fetchedAt` der Hauptquelle (Übersicht: `getSeason`, Tabelle: `getStandings`, Spieler: `getPlayerRanking`).

- [ ] **Step 1:** Umsetzen.
- [ ] **Step 2:** `npm run build` listet `/tabellen/roth-1` … `/tabellen/roth-6` und `/tabellen/roth-1/spieler` … `/tabellen/roth-6/spieler` als vorgerendert.
- [ ] **Step 3:** Im Browser prüfen:
  - `/tabellen/roth-5` zeigt dieselben Zeilen wie die nuLiga-Tabelle der 5. Bezirksliga G, die Roth-Zeile hervorgehoben, Auf-/Abstiegspfeile wie auf nuLiga.
  - `/tabellen/roth-5/spieler` zeigt nur Roth-Spieler; Spieler ohne Platzierung mit „–“.
  - `/tabellen/roth-9` zeigt die Not-found-Seite.
- [ ] **Step 4:** Commit `feat: standings and player stats`.

### Task 13: Installierbar (Manifest, Icons, Hinweis)

**Files:**
- Create: `app/manifest.ts`, `app/icon.tsx`, `app/apple-icon.tsx`, `components/liga/install-hint.tsx` (client)
- Modify: `app/layout.tsx` (Hinweis einbinden)
- Test: `tests/manifest.test.ts`

**Interfaces:**
- Produces: `manifest()` mit `name: 'TSG 08 Roth Dart'`, `short_name: 'TSG Dart'`, `lang: 'de'`, `start_url: '/'`, `display: 'standalone'`, `theme_color: '#DC0D15'`, `background_color: '#ffffff'` und Icons 192 und 512 (PNG aus `app/icon.tsx` per `generateImageMetadata` mit den IDs `'192'` und `'512'`; die URLs sind `/icon/192` und `/icon/512`, Typ `image/png`).

Verhalten laut Spec „4. Installation“:
- **Icon:** Eigenes Motiv mit `ImageResponse`, ohne Logo und ohne Text (ImageResponse kann `next/font` nicht nutzen): rote Fläche `#DC0D15` mit einem schlichten weißen Dartscheiben-Ring (zwei konzentrische Kreise und ein Punkt). `apple-icon.tsx`: dasselbe Motiv, 180×180.
- **Wann der Hinweis erscheint:** Nur wenn `!matchMedia('(display-mode: standalone)').matches && !navigator.standalone` und `localStorage['liga.installHint']` nicht `'dismissed'` ist.
  - **Chromium:** `beforeinstallprompt` abfangen, dann Leiste mit „App installieren“ und Knopf „Installieren“, der `prompt()` aufruft.
  - **iOS/iPadOS:** `/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)`. Leiste mit „Zum Home-Bildschirm hinzufügen: Teilen“, lucide `Share`, „dann ‚Zum Home-Bildschirm‘“.
  - **Platz:** Leiste über der unteren Navigation, schließbar (lucide `X`, `aria-label="Hinweis schließen"`). Kein Modal.

- [ ] **Step 1: Failing test:** `manifest()` hat `display: 'standalone'`, `lang: 'de'`, `start_url: '/'` und Icons mit `sizes` `'192x192'` und `'512x512'`.
- [ ] **Step 2:** Rot. **Step 3:** Umsetzen. **Step 4:** Grün.
- [ ] **Step 5:** `npm run build`. `/icon/192` und `/icon/512` liefern PNG. Im Browser zeigt DevTools → Application → Manifest keine Fehler und die Icons werden geladen. Mit Mobile-Emulation (iPhone-UA) erscheint der iOS-Hinweis. Nach dem Schließen bleibt er nach dem Neuladen weg.
- [ ] **Step 6:** Commit `feat: installable PWA with install hint`.

### Task 14: Zustände, Feinschliff, Abschlussprüfung

**Files:**
- Create: `app/error.tsx` (client), `app/not-found.tsx`, ggf. `loading.tsx` je Route
- Modify: UI-Komponenten nach Prüfung

- [ ] **Step 1:** Fehlerseite: „nuLiga ist gerade nicht erreichbar.“ mit Knopf „Erneut versuchen“ (`retry()`, laut `error.md` lädt nur das neu; Prop `error` als `unknown` typisieren) und Link „Bei nuLiga ansehen“ (Vereinsseite `clubInfoDisplay?club=2362`). `not-found.tsx`: „Spiel nicht gefunden“ mit Link zur Startseite.
- [ ] **Step 2:** Lade-Skelette in der Form der echten Zeilen für `/`, `/spiel/[key]` und `/tabellen/[slug]/spieler`.
- [ ] **Step 3:** Skill `unslop-ui` auf alle Seiten anwenden. Mechanische Prüfung:
  - genau 1 Akzentfarbe;
  - Radien nur Pille, 10 oder 12 px;
  - 0 Emojis, 0 Verläufe;
  - ein Label pro Absicht.
- [ ] **Step 4:** `npm test`, `npm run lint` und `npm run build` sind alle grün.
- [ ] **Step 5:** Browserprüfung bei 390 px und 1280 px, hell und dunkel. Seiten: `/`, beide Reiter, Teamfilter, `/spiel/…` (gespielt und offen), `/tabellen`, `/tabellen/roth-5`, `/tabellen/roth-5/spieler`. Screenshots für den Nutzer ablegen.
- [ ] **Step 6:** Commit `feat: error, empty and loading states; polish`.
