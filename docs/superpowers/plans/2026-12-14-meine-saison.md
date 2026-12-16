# Meine Saison Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Jeder Roth-Spieler kann seine Saisonstatistik (Bilanz pro Liga, Bestleistungen, jede eigene Partie je Spieltag) aufrufen; die App merkt sich „Ich bin …“.

**Architecture:** Neuer Parser für die nuLiga-Spielerseite `playerPortrait`, reine Rechenhelfer für Bilanz und Spieltage, eine gecachte Quelle `getPlayerSeason`. Zwei Routen rendern dieselbe Saison-Ansicht: `/meine-saison/[personId]` (eigene, Titel „Meine Saison“) und `/spieler/[personId]` (Teamkollegen). `/meine-saison` ist die Auswahl und leitet mit gespeicherter Wahl clientseitig weiter.

**Tech Stack:** Next.js 16.5 (cacheComponents), React 19, Tailwind 4, shadcn, lucide, node-html-parser, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-14-meine-saison-design.md` (baut auf `docs/superpowers/specs/2026-12-12-tsg-roth-liga-app-design.md`). Mockup: `.superpowers/mockups/meine-saison.html`.

## Global Constraints

- Alle Global Constraints aus `docs/superpowers/plans/2026-12-12-tsg-roth-liga-app.md` gelten unverändert (Next-Doku lesen, Caching-Regeln, Header/Timeout, Europe/Berlin, Deutsch, lucide, Farben, noindex, keine weiteren Dienste, Haupt- vs. Nebenquelle, `useNow` nach dem Mounten, kein `instanceof ParseError` nach gecachtem Aufruf).
- Neue gecachte Funktionen nutzen Inline-Profile ohne Ablauf: `cacheLife({ revalidate: 3600 })`, dazu `cacheTag('nuliga')`.
- Speicherschlüssel der Wahl: `localStorage['liga.me']` = nuLiga-Personen-ID als Zahl-String. Ohne Wahl ist die App voll nutzbar.
- Roth = Verein „Turn- und Sportgemeinschaft 08 Roth e.V.“ (Spielerseite) bzw. Links mit `club=2362` (Spielbericht) bzw. Team beginnt mit „TSG 08 Roth“ (Ranglisten).
- Kein Badge für „du“. Eigene Zeile in der Rangliste: grau hinterlegt (`bg-muted`) und fett, wie die Roth-Zeile der Ligatabelle; erst nach dem Mounten.
- Spielerpositionen in Klammern („(3.5)“) werden nie angezeigt.
- Touch-Ziele ≥ 44 px, sichtbarer Fokus (`focus-visible:outline-2 focus-visible:outline-solid …`, nie mit `outline-none` kombinieren).

## Review Focus

1. **Rückrunde:** eine zweite Unterüberschrift „… (Rückrunde)“ in derselben Tabelle; Partien danach gehören zur richtigen Liga/Runde, nichts geht verloren → Test in Task 1.
2. **Ersatzspieler in zwei Ligen:** Bilanz-Blöcke pro Liga, Summen passen je Liga → Test in Task 3.
3. **Spieltag nur mit Doppeln** (kein Einzel an dem Tag): Spieltag erscheint trotzdem mit Gegner und Endstand → Test in Task 3.
4. **Spieler ohne Partien** (Saisonbeginn, Seite ohne Einzel-/Doppel-Abschnitt): leere Liste statt Fehler → Test in Task 1; Leertext in Task 6.
5. **Fremde Person-ID** (anderer Verein) unter `/spieler/…` oder `/meine-saison/…`: Not-found, keine Seite → Test (`isRoth: false`) in Task 1; Route in Task 6.

---

### Task 1: Parser für die Spielerseite

**Files:**
- Create: `lib/liga/parse-player.ts`, `tests/parse-player.test.ts`
- Fixture (schon im Arbeitsbaum, mit committen): `tests/fixtures/playerPortrait-2493102.html` (Frank Friedrich, Roth V, abgerufen 14.12.2026)

**Interfaces:**
- Consumes: `cellText` (`lib/liga/html.ts`), `germanDateToIso`, `normalizeName` (`lib/liga/text.ts`), `ParseError` (`lib/liga/types.ts`).
- Produces:
```ts
export interface PlayerGame {
  kind: 'single' | 'double'
  date: string               // ISO
  meetingId: number | null   // aus groupMeetingReport?meeting=…, an Folgezeilen weitergereicht
  groupId: number | null     // aus demselben Link (group=…)
  league: string             // '5. Bezirksliga G' (Unterüberschrift ohne Runde)
  round: string | null       // 'Vorrunde' | 'Rückrunde' | …
  opponents: string[]        // ohne Position
  partner: string | null     // nur Doppel
  opponentTeam: string | null// nur Einzel-Tabelle hat die Spalte; im Doppel null
  teamResult: string | null  // 'Spiele'-Spalte, Roth-Sicht, z. B. '11:1'
  legs: string               // 'Sätze', Spieler-Sicht, z. B. '3:0'
  won: boolean
}
export interface BestEntry { count: number; value: number; partner: string | null }
export interface PlayerSeason {
  name: string               // 'Friedrich, Frank' (letzte Zeile der h1)
  isRoth: boolean            // h1 enthält 'Turn- und Sportgemeinschaft 08 Roth e.V.'
  games: PlayerGame[]        // Seitenreihenfolge
  best: { single: Record<'oneEighties' | 'highFinishes' | 'lowDarts', BestEntry[]>; double: Record<'oneEighties' | 'highFinishes' | 'lowDarts', BestEntry[]> }
}
export function parsePlayerSeason(html: string): PlayerSeason
```
Regeln: Einzel-Tabelle folgt `h2` „Einzel-Spiele“, Doppel-Tabelle `h2` „Doppel-Spiele“; Zeilen mit `td h2` sind Unterüberschriften (Liga + „(Runde)“); leere Datum/Spiele-Zellen erben den Wert der Zeile darüber innerhalb derselben Unterüberschrift. Fehlt ein Abschnitt → keine Partien dieser Art. Bestleistungen-Abschnitte heißen „Bestleistungen 180er|High Finishes|Low Darts“ und dieselben mit „ Doppel“; „Keine Bestleistungen erzielt.“ → `[]`; fehlender Abschnitt → `[]`. Kein `h1`-Name → `ParseError`.

- [ ] **Step 1: Failing tests** in `tests/parse-player.test.ts`:
```ts
const s = parsePlayerSeason(read('playerPortrait-2493102.html'))
expect(s.name).toBe('Friedrich, Frank'); expect(s.isRoth).toBe(true)
const singles = s.games.filter(g => g.kind === 'single'), doubles = s.games.filter(g => g.kind === 'double')
expect(singles).toHaveLength(13); expect(singles.filter(g => g.won)).toHaveLength(9)
expect(doubles).toHaveLength(13); expect(doubles.filter(g => g.won)).toHaveLength(10)
expect(singles[0]).toEqual({ kind: 'single', date: '2026-09-20', meetingId: 6113274, groupId: 211752, league: '5. Bezirksliga G', round: 'Vorrunde', opponents: ['Arnold, Christian'], partner: null, opponentTeam: 'DC Alfalter III', teamResult: '11:1', legs: '3:0', won: true })
expect(singles[1]).toMatchObject({ date: '2026-09-20', meetingId: 6113274, opponents: ['Wälzlein, Markus'], opponentTeam: 'DC Alfalter III', teamResult: '11:1' })
expect(doubles.find(g => g.date === '2026-12-05' && !g.won)).toMatchObject({ partner: 'Pusch, René', opponents: ['Endner, Markus', 'Wagner, Andreas'], legs: '0:3', opponentTeam: null, teamResult: '3:9' })
expect(s.best.single).toEqual({ oneEighties: [{ count: 2, value: 180, partner: null }], highFinishes: [{ count: 1, value: 106, partner: null }], lowDarts: [{ count: 2, value: 20, partner: null }] })
expect(s.best.double.lowDarts).toEqual([{ count: 1, value: 18, partner: 'Binder, Felix' }, { count: 1, value: 19, partner: 'Binder, Felix' }])
expect(s.best.double.oneEighties).toEqual([])
```
Review-Focus-Tests (synthetisch aus der Fixture per String-Ersetzung):
  - `it('assigns games after a second subheading to it')`: vor der Einzel-Zeile mit `12.12.2026` eine Zeile `<tr><td colspan="11"><h2>5. Bezirksliga G&nbsp;(Rückrunde)</h2></td></tr>` einfügen → die zwei Einzel vom 12.12. haben `round: 'Rückrunde'`, insgesamt weiter 13 Einzel.
  - `it('returns no games when the sections are missing')`: Abschnitte ab `<h2>Einzel-Spiele</h2>` bis vor die Bestleistungen entfernen → `games` = `[]`, kein Fehler.
  - `it('flags other clubs')`: Vereinsnamen in der `h1` ersetzen → `isRoth: false`.
- [ ] **Step 2:** `npx vitest run tests/parse-player.test.ts` → FAIL (Modul fehlt).
- [ ] **Step 3:** `lib/liga/parse-player.ts` umsetzen.
- [ ] **Step 4:** Test → PASS; `npm test` grün.
- [ ] **Step 5:** Commit `feat: parse nuLiga player portrait` (inkl. Fixture).

### Task 2: Personen-IDs im Spielbericht

**Files:**
- Modify: `lib/liga/parse-report.ts`, `components/liga/report-view.tsx` (nur Typ-Anpassung, Anzeige unverändert), `tests/parse-report.test.ts`

**Interfaces:**
- Produces: `export interface Person { name: string; personId: number | null; roth: boolean }` in `parse-report.ts`; `ReportGame.home` und `.away` werden `Person[]` (vorher `string[]`). `roth` = Link-Parameter `club=2362`.

- [ ] **Step 1: Tests anpassen/ergänzen:** `r.games[0].home` → `[{ name: 'Selz, Fabian', personId: 2548366, roth: false }]`; `r.games[0].away[0]` → `{ name: 'Friedrich, Frank', personId: 2493102, roth: true }`; D1-Heimnamen per `.map(p => p.name)` wie bisher.
- [ ] **Step 2:** FAIL. **Step 3:** umsetzen (`report-view` rendert `p.name`). **Step 4:** `npm test`, `npx tsc --noEmit` grün.
- [ ] **Step 5:** Commit `feat: keep person ids in match reports`.

### Task 3: Bilanz und Spieltage (reine Helfer)

**Files:**
- Create: `lib/liga/player-stats.ts`, `tests/player-stats.test.ts`

**Interfaces:**
- Consumes: `PlayerGame`, `PlayerSeason` (Task 1), `Match` (`types.ts`), `rothScore`/`outcome` (`text.ts`) falls passend.
- Produces:
```ts
export interface Tally { won: number; lost: number; legs: string } // legs 'für:gegen'
export interface LeagueBlock { groupId: number | null; league: string; games: number; singles: Tally; doubles: Tally }
export function leagueBlocks(games: PlayerGame[]): LeagueBlock[]          // je groupId, meiste Partien zuerst
export interface MatchDay { meetingId: number | null; date: string; groupId: number | null; league: string; opponentTeam: string | null; teamResult: string | null; match: Match | null; games: PlayerGame[] }
export function matchDays(games: PlayerGame[], matches: Match[]): MatchDay[] // je meetingId (sonst Datum), neueste zuerst; match über match.report?.meetingId; opponentTeam aus Einzel des Tages, sonst aus match
```

- [ ] **Step 1: Failing tests** (Fixture-Spieler + `parseClubMeetings(clubMeetings-season.html, parseClubTeams(clubTeams.html).teams)`):
```ts
expect(leagueBlocks(s.games)).toEqual([{ groupId: 211752, league: '5. Bezirksliga G', games: 26, singles: { won: 9, lost: 4, legs: '32:17' }, doubles: { won: 10, lost: 3, legs: '34:18' } }])
const days = matchDays(s.games, matches)
expect(days).toHaveLength(7); expect(days[0].date).toBe('2026-12-12'); expect(days.at(-1)!.date).toBe('2026-09-20')
expect(days.find(d => d.date === '2026-12-05')!.match!.key).toBe('211752|Dartfreunde Wassermungenau|TSG 08 Roth V')
expect(days.find(d => d.date === '2026-12-05')!.games).toHaveLength(4)
```
Review Focus 2: `it('splits blocks per league')`: zwei Partien auf `groupId: 211700, league: '1. Bezirksliga'` umschreiben → zwei Blöcke, 5. BZL G zuerst, Summen je Block stimmen.
Review Focus 3: `it('keeps a doubles-only day')`: alle Einzel vom 12.12. entfernen → Spieltag 12.12. bleibt mit seinen zwei Doppeln, `teamResult: '8:4'`; `opponentTeam` kommt aus `match` falls gefunden, sonst `null`.
- [ ] **Step 2:** FAIL. **Step 3:** umsetzen. **Step 4:** PASS, `npm test` grün.
- [ ] **Step 5:** Commit `feat: player season tallies and match days`.

### Task 4: Datenquellen

**Files:**
- Modify: `lib/liga/urls.ts`, `lib/liga/data.ts`, `tests/urls.test.ts`

**Interfaces:**
- Produces:
  - `nuliga.playerPortrait(season: string, personId: number)` → `${BASE}/playerPortrait?federation=BDV&season=2026%2F27&person=2493102` für `('2026/27', 2493102)`.
  - `seasonOf(championship: string): string` in `urls.ts`: `'MFr 2026/27'` → `'2026/27'` (letztes Leerzeichen-Token).
  - `getPlayerSeason(personId: number): Promise<{ fetchedAt: string; season: PlayerSeason }>` (`'use cache'`, `cacheLife({ revalidate: 3600 })`, `cacheTag('nuliga')`; Saison über `getSeason()`; wirft).
  - `export interface RothPlayer { personId: number; player: string; slug: string; team: string; groupId: number; league: string; rank: number | null; points: number; singles: string; doubles: string }`
  - `getRothPlayers(): Promise<RothPlayer[]>` (`'use cache'`, gleiche Lebensdauer): Ranglisten aller Teams aus `getSeason()` via `getPlayerRanking`, `rothPlayers()` (fortgeschriebener Rang), Zeilen ohne `personId` verwerfen. Ein Spieler erscheint je Liga einmal; für die Auswahl entscheidet die aufrufende Seite.
- [ ] **Step 1:** URL- und `seasonOf`-Tests (RED), **Step 2:** umsetzen, GREEN. `data.ts` wird nicht von Vitest importiert.
- [ ] **Step 3:** Commit `feat: player portrait source and roth player list`.

### Task 5: „Ich bin …“, dritter Reiter, Auswahlseite

**Files:**
- Create: `components/liga/use-me.ts`, `app/meine-saison/page.tsx`, `components/liga/me-picker.tsx` (client)
- Modify: `components/liga/bottom-nav.tsx`

**Interfaces:**
- Produces: `useMe(): [number | null, (id: number | null) => void]` (`'use client'`, `useSyncExternalStore`, Server-Snapshot `null`, `try/catch` um `localStorage`, `null` löscht den Schlüssel; Muster wie `use-team-choice.ts`).
- Nav: dritter Eintrag `{ href: '/meine-saison', label: 'Meine Saison', Icon: User, active: p => p.startsWith('/meine-saison') }`; `/spieler/*` aktiviert „Tabellen“.
- `/meine-saison` (statisch): lädt `getRothPlayers()` und `getSeason()`, übergibt sie an `MePicker`. `MePicker`: vor dem Mounten Skelett; mit gespeicherter ID `router.replace('/meine-saison/' + id)`; sonst Kopf „Meine Saison“, Untertitel „Wer bist du? Die Auswahl bleibt auf diesem Handy gespeichert.“, Gruppen je Mannschaft (Roth I … VI), „Mein Team“ (`useTeamChoice`) zuerst mit Zusatz „· Mein Team“. Ein Spieler mit Einträgen in mehreren Ligen erscheint einmal, bei der Mannschaft mit den meisten Punkten. Tipp → `setMe(id)` und `router.push('/meine-saison/' + id)`. Ohne Spieler: „Noch keine Spieler in dieser Saison. Die Auswahl erscheint nach dem ersten Spieltag.“
- [ ] **Step 1:** Umsetzen (Hook ohne Unit-Test, wie `use-team-choice`). Falls ein reiner Helfer für die Gruppierung entsteht (`groupPlayers(players, myTeamSlug)`), mit kleinem Test.
- [ ] **Step 2:** `npm test`, `npx tsc --noEmit`, `npm run lint`, `npm run build` grün; `/meine-saison` ist statisch.
- [ ] **Step 3:** Commit `feat: me picker and Meine Saison tab`.

### Task 6: Saison-Seite

**Files:**
- Create: `components/liga/player-season-view.tsx`, `app/meine-saison/[personId]/page.tsx`, `app/spieler/[personId]/page.tsx`, `components/liga/me-actions.tsx` (client)

**Interfaces:**
- Consumes: `getPlayerSeason`, `getRothPlayers`, `getSnapshot` (Spielplan für `matchDays`; Hauptquelle ist `getPlayerSeason`), `leagueBlocks`, `matchDays`, `ResultMark`/`rothScore`-Muster, `Stand`/`PageHeader`, `useMe`.
- Beide Routen: `generateStaticParams` mit genau einem Eintrag (erster Roth-Spieler, Fallback `'0'`), Params in `Suspense`, ID nur Ziffern sonst `notFound()`, `!season.isRoth` → `notFound()`. Rendern `PlayerSeasonView` mit `mine: boolean` (true auf `/meine-saison/[id]`).
- `PlayerSeasonView({ player, blocks, days, ranking, fetchedAt, mine })`:
  - Kopf: Titel `mine ? 'Meine Saison' : player.name`; Zeile „Name · Roth V · 5. Bezirksliga G“ (Mannschaft aus der Rangliste der ersten Liga, sonst ohne); `Stand` aus `fetchedAt`.
  - `MeActions` (client): auf `mine` → Link „Nicht du? Ändern“ (`setMe(null)`, `router.replace('/meine-saison')`); sonst Knopf „Das bin ich“ (`setMe(id)`, `router.replace('/meine-saison/' + id)`).
  - Je `LeagueBlock` drei Felder wie im Mockup: „9:4“/„Einzel · Legs 32:17“, „10:3“/„Doppel · Legs 34:18“, „3.“/„Platz · 28 Pkt“ (Platz-Feld nur mit Ranglisten-Eintrag). Ab dem zweiten Block Überschrift = Liga.
  - Bestleistungen-Zeile aus `best.single`: „180er 2×“, „High Finish 106“ (höchster Wert), „Low Darts 2× 20“ (Summe der Anzahlen × kleinster Wert); „180er“ = Summe der Anzahlen; nur vorhandene. Zweite Zeile „Doppel: …“ mit Partner nur, wenn `best.double` etwas hat.
  - Spieltage: Datum (`dateLabel`), „gegen/bei Gegner“ wenn `match`, sonst nur Team; Endstand `teamResult` mit S/U/N-Marke; Kopf verlinkt auf `/spiel/${encodeURIComponent(match.key)}` wenn `match`. Liga-Hinweis, wenn die Liga nicht die des ersten Blocks ist. Darunter je Partie: „Einzel“/„Doppel“, Gegner (Doppel: „A / B“, darunter klein „mit Partner“), `legs`, S/N-Marke.
  - Leer: „Noch keine Spiele in dieser Saison.“
- [ ] **Step 1:** Umsetzen.
- [ ] **Step 2:** Build grün; beide Routen als (teilweise) vorgerendert gelistet; dev: `/spieler/2493102` zeigt 9:4, 10:3, 7 Spieltage; `/spieler/2486179` (Arnold, DC Alfalter) → Not-found; `/meine-saison/2493102` Titel „Meine Saison“.
- [ ] **Step 3:** Commit `feat: player season page`.

### Task 7: Anklickbare Namen

**Files:**
- Modify: `components/liga/players-view.tsx`, `components/liga/report-view.tsx`
- Create: `components/liga/me-row.tsx` (client, falls nötig)

- Rangliste: Name mit `personId` → `Link` auf `/spieler/[personId]` (ganze Namenszelle, ≥ 44 px Zeilenhöhe). Eigene Zeile (`useMe()` === `personId`) nach dem Mounten `bg-muted` + `font-semibold`, kein Badge.
- Spielbericht: `Person` mit `roth && personId` → `Link` auf `/spieler/[personId]`; Gewinner bleibt fett; andere Namen Text.
- [ ] **Step 1:** Umsetzen. **Step 2:** `npm test`, tsc, lint, build grün. **Step 3:** Commit `feat: link roth player names to their season`.

### Task 8: Prüfung im Browser und Feinschliff

- [ ] **Step 1:** `unslop-ui` auf die neuen Seiten anwenden.
- [ ] **Step 2:** Browser 390 px hell/dunkel: Auswahl (ohne Wahl), Tipp auf Friedrich → `/meine-saison/2493102`, Reiter „Meine Saison“ öffnet danach direkt die eigene Saison, „Nicht du? Ändern“, Rangliste 5. BZL G mit hervorgehobener eigener Zeile und Link, Spielbericht-Namen verlinkt, `/spieler/2486179` Not-found. Screenshots nach `.superpowers/screenshots/`.
- [ ] **Step 3:** `npm test`, `npx tsc --noEmit`, `npm run lint`, `npm run build` grün. Commit `feat: Meine Saison polish` (falls Änderungen).
