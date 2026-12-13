# TSG 08 Roth Dart: Liga-App (Design)

Stand: 12.12.2026 · Status: geprüft, wartet auf Freigabe

## Wozu und für wen

Die Spielerinnen und Spieler der sechs Liga-Mannschaften der TSG 08 Roth (Dart, BDV, Bezirk Mittelfranken, nuLiga-Verein 2362) sollen am Handy schnell sehen:

1. **wann und wo die nächsten Spiele sind**, und
2. **wie die letzten Spiele ausgegangen sind**.

Danach kommen Tabelle, Spielbericht und Spieler-Statistik. nuLiga hat die Daten, ist aber am Handy mühsam (Desktop-Tabellen, englische Labels ohne Sprachheader, Spielplan verteilt auf viele Seiten). Die App ist deutschsprachig, läuft auf Vercel und lässt sich als App auf dem Homescreen installieren.

## Ziele

- Startseite zeigt die nächsten Spiele bzw. die Ergebnisse **aller sechs Teams**, filterbar auf „Mein Team“ (auf dem Gerät gemerkt).
- Daten aktualisieren sich selbst, ohne dass jemand etwas pflegt. Höchstens etwa 15 Minuten alt, sobald jemand die App nutzt.
- Installierbar (Android: echter Installationsdialog; iPhone: eigener Hinweis „Teilen → Zum Home-Bildschirm“).
- Links zu **Darthelfer** bzw. **3K Darts**, wenn ein Spiel dort erfasst wird (live am Spieltag, danach Statistik).
- Wirkt nicht wie eine KI-Vorlage (kein UI-Slop).

## Nicht-Ziele (vorerst)

- **Pokal und 8er-Cup**: bleiben komplett draußen (Entscheidung Nutzer). nuLiga führt Pokalteams als eigene Mannschaften, deren Zuordnung zu Ligateams nicht aus den Daten ableitbar ist.
- Push-Benachrichtigungen, Offline-Modus, Service Worker.
- Login, Nutzerkonten, Eingabe von Ergebnissen.
- Eigene Datenbank, Saison-Historie, frühere Saisons.
- Averages/Checkout-Analysen aus 3K/Darthelfer (das macht der separate Skill `dart-liga-analyse`).

## Anti-Ziele (wäre ein Fehlschlag, auch wenn es technisch läuft)

- Generische KI-Optik: lila Verläufe, Glas-Karten, Emojis als Icons, mehrere Akzentfarben, Deko-Badges.
- Falsche Daten statt ehrlicher Lücken: lieber „kein Termin“/„nuLiga nicht erreichbar, Stand von …“ als leere Listen oder geratene Werte.
- Ein kaputter nuLiga-Abruf landet im Cache und zeigt allen eine leere App.
- Spieler suchen ihr Spiel: die nächste Begegnung des eigenen Teams muss ohne Scrollen oder Tippen sichtbar sein, sobald „Mein Team“ gesetzt ist.

## Rahmen

- Bestehendes Projekt: Next.js **16.5.1** (App Router), React 19.3.1, Tailwind 4.3, TypeScript. In `next.config.ts` sind `cacheComponents: true` und `partialPrefetching: true` aktiv. **Wichtig:** Diese Next-Version weicht von älterem Wissen ab. Vor dem Code die Doku in `node_modules/next/dist/docs/` lesen (siehe `AGENTS.md`). Insbesondere gibt es mit Cache Components kein `export const revalidate` mehr; Caching läuft über `'use cache'`, `cacheLife`, `cacheTag`.
- UI: **shadcn/ui** und **lucide-react** (noch nicht installiert). Beim Bauen die Skills `frontend-design`, `ui-taste` und am Ende `unslop-ui` anwenden (Wunsch Nutzer).
- Hosting: Vercel. Keine weiteren Dienste (kein Speicher, kein Zeitplan).
- Sprache: Deutsch, `<html lang="de">`, Zeitzone **Europe/Berlin** (Vercel läuft in UTC).

## Ansätze, die erwogen wurden

### Aufbau der Startseite (Mockups im Browser verglichen)

- A · Eine Liste: oben nächste Spiele, darunter Ergebnisse, Team-Chips.
- **B · Zwei Reiter (gewählt)**: Umschalter „Nächste Spiele | Ergebnisse“ plus Teamauswahl. Ruhiger, größere Spielstände.
- C · Eine Karte pro Team: Überblick, aber Termine nicht nach Datum sortiert.

### Datenquelle für Spielplan und Ergebnisse

- PDF-Spielplan pro Liga (Vorschlag Nutzer): vollständig, aber schwer zuverlässig auszulesen.
- Liga-Seiten `groupPage` (gesamt) pro Liga: vollständig, 6 Abrufe, aber die Ansicht „Spielplan (Aktuell)“ unterschlägt teils das nächste Spiel.
- **`clubMeetings` mit eigenem Zeitraum (gewählt)**: ein einziger Abruf liefert alle Liga- und Pokalspiele des Vereins für die Saison (am 12.12.2026: 98 Ligaspiele = alle Hin- und Rückrunden der sechs Gruppen), inkl. Spielort, Ergebnis, Bericht-Link, Genehmigungsstatus und Verlegungen.

### Aktualisierung

- **1 · Beim Aufruf (gewählt)**: Next-Cache mit ca. 15 Minuten, Stale-while-revalidate. Kein Zeitplan, keine Datenbank, läuft im kostenlosen Tarif. Erster Besucher nach einer Pause sieht kurz den alten Stand.
- 2 · Zusätzlich Vercel Schedule an Spielabenden: frischer, kann später ohne Umbau ergänzt werden.
- 3 · Zeitplan schreibt in einen Speicher: robust, aber für diesen Zweck zu viel Infrastruktur.

## Was gebaut wird

### Navigation

Untere Leiste mit zwei Reitern: **Spiele** und **Tabellen**. Oben überall der Vereinsname und „Stand HH:MM“ (Zeitpunkt des Datenabrufs).

### 1. Spiele (Startseite)

- Umschalter **Nächste Spiele | Ergebnisse** (shadcn Tabs/Segmented). Standard: „Nächste Spiele“.
- **Teamauswahl** (Select): „Alle Teams“, „Roth I“ … „Roth VI“. Die Wahl wird in `localStorage` gespeichert und gilt als „Mein Team“.
- Liste nach Tagen gruppiert, Tageskopf „Heute“, „Morgen“, sonst „Sa 19.12.“.
- Zeile: Teamkürzel (I–VI, runde neutrale Marke), Gegner mit „gegen“ (Heim) bzw. „bei“ (auswärts), darunter Liga und bei Heimspielen der Spielort. Rechts die Uhrzeit (nächste Spiele) bzw. das Ergebnis aus Roth-Sicht mit Markierung **S/U/N** (Ergebnisse).
- Zusätze an der Zeile, nur wenn zutreffend: „verlegt“ (mit ursprünglichem Termin in den Details), „vorläufig“ (Ergebnis noch nicht genehmigt), „Live“/„Darthelfer“/„3K“ (siehe unten).
- „Ergebnisse“: neueste oben. „Nächste Spiele“: nächstes oben. Ob ein Spiel vorbei ist, entscheidet: Ergebnis vorhanden → Ergebnisse; sonst Datum ≥ heute → Nächste. Ein Spiel ohne Ergebnis in der Vergangenheit bleibt unter „Nächste“ mit Hinweis „Ergebnis fehlt noch“. **Diese Einteilung passiert im Browser** (aktuelles Datum), nicht im gecachten Server-Render, weil dort die Zeit pro Cache-Eintrag eingefroren ist.
- Ist „Mein Team“ gesetzt, steht dessen nächstes Spiel ganz oben (bei „Nächste Spiele“ ohnehin der Fall, da gefiltert).

### 2. Spieldetail (Tipp auf ein Spiel)

Eigene Seite (Route), damit Zurück natürlich funktioniert und Links teilbar sind.

- Kopf: Heim : Gast, Liga, Datum, Uhrzeit, ggf. „verlegt, ursprünglich …“.
- **Spielort** mit Name und (falls vorhanden) Adresse, Knopf „Route“ (öffnet Karten-App über eine Google-Maps-Directions-URL mit der Adresse).
- **Darthelfer/3K-Knopf**, wenn eine Zuordnung existiert: „Live verfolgen“ am Spieltag, sonst „Statistik bei Darthelfer“/„… bei 3K“.
- **Spielbericht** (nur wenn gespielt): Endstand, alle Einzel und Doppel (Position, Spieler beider Seiten, Legs, Gewinner fett), Bestleistungen (180er, High Finishes, Low Darts), Hinweis „vorläufig“ wenn nicht genehmigt. Darunter ein Link „Bei nuLiga ansehen“.

### 3. Tabellen

- Liste der sechs Ligen (eine Zeile pro Roth-Team mit Liga, Platz, Punkten), vorausgewählt „Mein Team“.
- Pro Liga eine Seite mit Umschalter **Tabelle | Spieler**:
  - **Tabelle**: Rang, Team, Spiele, S/U/N, Spiele (Sätze), Legs, Punkte; Roth-Zeile hervorgehoben; Auf-/Abstiegsmarker, wenn nuLiga sie liefert. Auf schmalen Bildschirmen weniger Spalten (Rang, Team, Sp, Legs, Pkt) und die übrigen per horizontalem Scroll.
  - **Spieler** (Spieler-Statistik): Roth-Spieler dieser Liga aus der nuLiga-Spieler-Rangliste (Einzel- und Doppelbilanz, Punkte), darunter die Roth-Bestleistungen der Liga (180er, High Finishes). Nur Werte, die nuLiga liefert.

### 4. Installation (PWA)

- `app/manifest.ts`: Name „TSG 08 Roth Dart“, Kurzname, `lang: 'de'`, `start_url: '/'`, `display: 'standalone'`, Theme- und Hintergrundfarbe, Icons 192/512 PNG. `app/apple-icon.png`. `metadata.appleWebApp`, `viewport.themeColor` (hell/dunkel).
- Kein Service Worker nötig (laut Next-16.5-PWA-Guide reichen Manifest und HTTPS).
- **Installationshinweis**, nur wenn nicht schon installiert (`display-mode: standalone` bzw. `navigator.standalone`):
  - Android/Chromium: `beforeinstallprompt` abfangen und einen dezenten Hinweis mit Knopf „Installieren“ zeigen, der den Systemdialog öffnet.
  - iOS/iPadOS Safari: Hinweis mit den zwei Schritten „Teilen“ → „Zum Home-Bildschirm“ (lucide-Icons, keine Emojis). iPadOS meldet sich mit Mac-User-Agent; zusätzlich `maxTouchPoints > 1` prüfen.
  - Wegklicken merkt sich das Gerät; kein erneutes Nerven.
  - Form: unaufdringliche Leiste/Karte am unteren Rand über der Navigation, kein Modal beim Start.
- Icon: einfaches, eigenes Motiv in Vereinsrot (z. B. stilisierte Dartscheibe oder „TSG“-Schriftzug). Kein Vereinslogo verwenden, solange nicht geklärt ist, dass die TSG das erlaubt.

### Zustände (alle bauen)

- **Laden**: Skelette in der Form der echten Zeilen (nur beim ersten Laden; danach kommt der Inhalt aus dem Cache).
- **Leer**: „Keine anstehenden Spiele“ (z. B. Saisonpause), „Noch keine Ergebnisse in dieser Saison“, pro Team gefiltert entsprechend.
- **Fehler**: nuLiga nicht erreichbar → letzte gute Daten bleiben sichtbar mit „Stand …“; ohne jede Daten ein klarer Fehlertext mit Link zu nuLiga.
- **Sonderfälle**: verlegt, vorläufig, Ergebnis fehlt noch, Spiel ohne Spielort.

## Daten

`BASE = https://bdv-dart.liga.nu/cgi-bin/WebObjects/nuLigaDARTDE.woa/wa`

Alle nuLiga-Abrufe mit `Accept-Language: de-DE` (sonst englische Labels; Node-fetch sendet `*`) und einem erkennbaren User-Agent (z. B. `TSG08RothDartApp/1.0 (+<App-URL>)`). Keine Cookies nötig. nuLiga sendet `Cache-Control: no-store`, kein ETag; jeder Abruf lädt komplett.

### Quellen

| Zweck | Abruf | Anzahl |
|---|---|---|
| Alle Spiele + Ergebnisse | `clubMeetings?club=2362&searchType=1&searchTimeRangeFrom=01.07.JJJJ&searchTimeRangeTo=30.06.JJJJ+1` | 1 |
| Teams → Liga, Gruppe, Platz, Punkte, Saison | `clubTeams?club=2362` | 1 |
| Tabelle je Liga | `groupPage?championship=<champ>&group=<id>` (erste `table.result-set` nach h2 „Tabelle“) | 6 |
| Spieler-Rangliste je Liga | `groupPortrait?site=GroupPortraitPage&displayTyp=gesamt&type=rankingPoints&championship=<champ>&group=<id>` | 6 |
| 180er / High Finishes je Liga | gleiche URL mit `type=ranking180` bzw. `type=rankingHighFinishes` | 12 |
| Spielbericht | Link aus der Spielzeile (`clubMeetingReport?meeting=…&championship=…&club=2362&group=…`) | bei Bedarf |
| Spielort-Adresse | `courtInfo?federation=BDV&location=<locationId>` | bei Bedarf, lange cachen |
| Darthelfer | `https://darthelfer.nl-soft.de/api/public/tournaments` | 1 |
| 3K (Roth-Heimspiele) | `https://backend3.3k-darts.com/2k-backend3/api/v1/frontend/event?mandantKey=1674` (User-Agent Pflicht, sonst 403) | 1 |

**Saison**: aktuelles Datum in Europe/Berlin; Saison läuft 01.07.–30.06. Gruppen-IDs und der `championship`-Wert („MFr 2026/27“) kommen aus den `groupPage`-Links auf `clubTeams`, nicht hart codiert (ändern sich jede Saison). Nur Ligateams `TSG 08 Roth`, `… II` bis `… VI` aus dem Abschnitt der Ligasaison; Pokal-Abschnitte ignorieren. Spalte „Mannschaftsverantwortlicher“ ignorieren (Personendaten).

### Parsing-Regeln (`clubMeetings`, beobachtet am 12.12.2026)

- Tabelle `table.result-set`. Spalten über die Kopfzeile zuordnen, nicht über Positionen: Mit Pokalzeilen kommen „Runde“ und „Nr.“ dazu (11 vs. 13 Spalten).
- Folgezeilen eines Tages haben statt Tag/Datum zwei `td.tabelle-rowspan` mit `&nbsp;`: Datum aus der vorigen Zeile übernehmen.
- Datum `TT.MM.JJJJ`, Zeit `HH:MM`, ggf. gefolgt von „v“ (verlegt). Ursprünglicher Termin im `title` der Zeit-Zelle: „verlegt, ursprünglicher Termin: Sa. 19.12.2026 20:00“ → Regex `(\d{2}\.\d{2}\.\d{4}) (\d{2}:\d{2})`.
- Spielort: Linktext ist ein 8-stelliger Code, `span@title` der Name, `location=` im Link die ID für `courtInfo`.
- Liga-Zelle ohne Gruppenbuchstaben („5. Bezirksliga“); die genaue Liga kommt über das Roth-Team aus `clubTeams`.
- Ergebnis „H:G“ (Spiele), Link zum Bericht nur bei vorhandenem Ergebnis. Genehmigt, wenn `img[alt='Spielbericht genehmigt']` in der Zeile; sonst „vorläufig“.
- Spalten nach dem Ergebnis können „NA“ (nicht angetreten) / „W“ (Wertung) enthalten: anzeigen, nicht abstürzen. Unbekannte Marker tolerieren.
- Teamnamen: Leerzeichen normalisieren (doppelte/abschließende), `U+200E` entfernen, Apostroph-Varianten (`‘`, `` ` ``) unverändert lassen. Roth-Team exakt erkennen: `^TSG 08 Roth( (II|III|IV|V|VI))?$` (Achtung: „TSG 08 Roth“ ist Präfix von „TSG 08 Roth II“).
- Leerer Zeitraum: Text „Im angegebenen Zeitraum wurden keine Begegnungen gefunden.“ ist ein echter leerer Zustand. Fehlt sowohl die Tabelle als auch dieser Text, ist die Seite kaputt → **Fehler werfen**, nicht leer cachen.
- Schlüssel eines Spiels: Liga-Gruppe + Heim + Gast (ohne Datum, da Verlegungen das Datum ändern). `meetingId` gibt es erst nach dem Spiel.

### Parsing Tabellen/Ranglisten (kurz)

- Tabelle: 11 Spalten, Marker als `img alt="Aufsteiger"/"Absteiger"`.
- Ranglisten: eine `table.result-set` je Seite, Spalten über Kopfzeile. Leere Rang-Zelle heißt **gleicher Rang wie die Zeile darüber** (punktgleich: in 5. BZL G hat Dlugos Rang 5 mit 23 Punkten, Ruck und Vogel mit ebenfalls 23 Punkten haben leere Zellen; der nächste Rang ist 8). Den Rang vor dem Filtern auf Roth-Spieler über die volle Liste fortschreiben und anzeigen. Bestleistungen können Spieler unter ihrem eigentlichen Team (z. B. „TSG 08 Roth II“ in der Liga von Roth I) führen: nach Präfix `TSG 08 Roth` filtern, über `person=`-ID deduplizieren. Namen teils vertauscht gespeichert.

### Darthelfer/3K zuordnen

- **Darthelfer**: `public/tournaments` liefert `{ liveTournaments, tournaments }`. Turniere heißen exakt „<Heim> vs. <Gast>“ mit nuLiga-Namen und `beginnString` `TT.MM.JJJJ` (z. B. „ASV Fürth e.V. IV vs. TSG 08 Roth V“, 12.12.2026). Zuordnung: normalisierte Namen gleich und Datum ±1 Tag. Link: `https://www.darthelfer.de/public/tournament/<id>`; live: `/public/tournament/liveview/<id>`. Abgeschlossene Turniere fallen irgendwann aus der Liste: dann über die bekannten Veranstalter `public/eventoperator/<operatorId>` suchen (Operator-IDs stehen in den Listeneinträgen als `eventOperatorId`; bekannte: ASV Fürth, DC Alfalter, ASV Weinzierlein, siehe Skill `dart-liga-analyse` → `config.json`).
- **3K**: Roth-Heimspiele sind Events von Mandant 1674 (backend3) mit Namen „TSG 08 Roth I - <Gegner>“ (Team I heißt auf nuLiga nur „TSG 08 Roth“). `datetime` ist UTC-Mitternacht des Vortags → in Europe/Berlin umrechnen. Link: `https://portal.3k-darts.com/frontend/events/4/event/<id>` (Datenbank 4 = backend3; Link vor Umsetzung einmal im Browser prüfen). Andere Vereine legen in 3K ein Event pro Liga an, nicht pro Spiel: **nicht** zuordnen (nicht zuverlässig).
- Kein Treffer → kein Knopf. Nie raten.
- Fällt Darthelfer oder 3K aus, läuft die App ohne diese Links weiter (eigener Cache-Eintrag, eigener Fehlerpfad).

### Caching (Aktualisierung „beim Aufruf“)

- Je Quelle eine gecachte Funktion mit `'use cache'`, `cacheLife(...)`, `cacheTag('nuliga')`, die **reine, serialisierbare Daten** zurückgibt.
  - Spiele, Teams, Tabellen, Darthelfer/3K: ca. 15 Minuten (Next-Profil `default`: stale 5 min, revalidate 15 min, kein Ablauf; oder eigenes Profil in `next.config.ts`).
  - Ranglisten/Bestleistungen: stündlich bis täglich (`hours`).
  - Genehmigte Spielberichte und Spielort-Adressen: sehr lang (`days`/`weeks`).
- **Wichtig (laut `use-cache.md`, „Runtime caching considerations“):** Auf Vercel ist nur die vorgerenderte Seite dauerhaft gespeichert. Funktions-Cache-Einträge werden **nicht** zwischen Seiten geteilt; jede Seite holt beim Neuaufbau ihre Quellen selbst. Die Lebensdauer einer Seite bestimmt also ihr kürzestes `cacheLife`. Daraus folgt der Seitenschnitt (Entscheidung Claude):
  - Jede Seite holt nur, was sie zeigt. Startseite: `clubMeetings`, `clubTeams`, Darthelfer, 3K (4 Abrufe). Tabellen-Übersicht: `clubTeams` (1). Liga-Tabelle: `groupPage` (1). Liga-Spieler: 3 Ranglisten (3), eigene Route, damit die Tabelle nicht mit ihnen neu lädt.
  - Spieldetail (geändert bei der Planung, damit geteilte Links funktionieren): Die Route `/spiel/[key]` holt die Spieldaten aus derselben gecachten Saison-Quelle wie die Startseite und dazu Spielbericht und Spielort-Adresse. Wird nicht beim Build vorgerendert, sondern beim ersten Aufruf (mit `Suspense`) und bleibt dann gecacht. Kosten: pro geöffnetem Spiel und 15 Minuten die Abrufe der Startseite plus Bericht/Adresse.
  - `'use cache: remote'` wird nicht verwendet (kein zusätzlicher Dienst). Die ca. 30 Abrufe pro 15 Minuten sind ein Richtwert, keine harte Grenze.
- Startseite und Tabellenseiten **vollständig vorgerendert**; Teamfilter und Heute/Vergangen-Einteilung im Client. Serverseitig keine `cookies()`/`searchParams` für den Filter (würde die Seite zur Laufzeit-Lücke machen, die auf Vercel nur pro Instanz gecacht ist).
- Kein `revalidate 0`, kein `expire` unter 5 Minuten, nicht das Profil `seconds`.
- Fehlerfall: bei Abruf-/Parsefehler werfen, damit Next die letzte gute Version weiter ausliefert. (Verhalten bei fehlgeschlagener Hintergrund-Revalidierung in 16.5 vor dem Bauen in der Doku prüfen.)
- Build: Der Vorrender-Schritt ruft nuLiga beim `next build` ab. Ist nuLiga dabei down, schlägt der Build fehl. Akzeptiert; mit sinnvollem Timeout (ca. 10 s) abrufen.
- Hinweis an die Nutzer: „Stand HH:MM“ ist der Zeitpunkt des Abrufs. Ein manuelles Neuladen holt nicht sofort frische Daten, sondern stößt die Aktualisierung an; beim nächsten Öffnen sind sie da. Deshalb **kein** „Zum Aktualisieren ziehen“ (würde mehr versprechen, als es hält).
- Last auf nuLiga: höchstens ca. 30 Abrufe pro 15 Minuten, nur wenn jemand die App nutzt. Bei Bedarf beim BDV nachfragen, ob automatischer Abruf in Ordnung ist (Impressum/Datenschutz äußern sich nicht dazu; robots.txt verbietet nur `*.inc`, `*.csi`).

## Gestaltung

Richtung „Spielbericht, nur lesbar“: ruhig, dicht, Zahlen im Vordergrund. Kein Kostüm (keine Kreidetafel, keine Neon-Anzeigetafel).

- **Farben**: Akzent = Vereinsrot **#DC0D15**, nur für aktive Auswahl, aktiven Reiter, „Mein Team“, Primärknopf. Graustufen kühl, abgeleitet von **#32383A** (Text dunkel, Linien hell). Semantik: Sieg **#008C3C** (ebenfalls Vereinsfarbe), Niederlage neutral grau, Unentschieden umrandet. Rot bedeutet nie „verloren“. Dunkelmodus nach Systemeinstellung, gleiche Rollen.
- **Schrift**: Geist (bereits eingebunden), Zahlen immer `tabular-nums`. Ein Schriftschnitt-System, Hervorhebung nur über Gewicht.
- **Formen**: Reiter/Chips/Marken pillenförmig; Karten und Eingaben 10–12 px; Listenzeilen ohne Karten, nur Trennlinien.
- **Icons**: lucide, sparsam (Navigation, Spielort, Route, externer Link). Keine Emojis.
- **Bewegung**: Plattformstandard; keine Einblendanimationen für Listen.
- **Texte**: kurz, ein Wort pro Absicht („Installieren“, „Route“, „Live verfolgen“, „Bei nuLiga ansehen“).
- Mockups (Aufbau B, Tabelle, Spielbericht) liegen unter `.superpowers/brainstorm/` und gelten als Richtung, nicht pixelgenau. Vor dem Bauen gemäß `ui-taste` ein Zielbild der Startseite in 390 px Breite festlegen und danach prüfen.

## Qualität und Prüfung

- **Parser-Tests** mit gespeicherten HTML-/JSON-Fixtures (clubMeetings mit Verlegung, vorläufigem Ergebnis, Pokalzeilen, leerem Zeitraum; clubTeams; groupPage; eine Rangliste; ein Spielbericht; Darthelfer- und 3K-Liste). Fixtures einmal abrufen und ins Repo legen.
- Test der Heute/Vergangen-Einteilung inkl. Zeitzone und Sommerzeitwechsel.
- Sichtprüfung im Browser bei 390 px und Desktop, hell/dunkel, mit echten Daten; Installation auf Android und iOS einmal real prüfen.
- `.superpowers/` in `.gitignore` aufnehmen.

## Sichtbarkeit und Betrieb

- **Nicht öffentlich auffindbar (Entscheidung Nutzer):** `robots: { index: false, follow: false }` in den Metadaten und `app/robots.ts` mit `Disallow: /`. Erreichbar nur per Link. Kein Impressum/Datenschutz in v1. Dezent in der Tabellen-Übersicht unten: „Inoffizielle Übersicht · Daten: nuLiga (BDV), Darthelfer, 3K“ mit Link zu nuLiga.
- **Vercel (Entscheidung Claude, Nutzer hat nichts vorgegeben):** Die App wird deploy-fertig gemacht, nicht deployt. Kein `vercel.json` nötig. Der User-Agent nimmt die Adresse aus der Umgebungsvariable `APP_URL`, sonst ohne Adresse (`TSG08RothDartApp/1.0`).

## Präzisierungen nach der Prüfung (Entscheidungen Claude, vom Nutzer gegenzulesen)

- **Teamauswahl = Mein Team.** Es gibt eine Einstellung: Die zuletzt gewählte Option im Select (auch „Alle Teams“) wird gespeichert und beim nächsten Öffnen wiederhergestellt. Kein zweites „Mein Team“-Konzept, kein Anheften. Beim ersten Öffnen steht „Alle Teams“; das Select steht ganz oben und ist damit der Einstieg. Kein Willkommens-Dialog.
- **Nächste vs. Ergebnisse:** „Nächste Spiele“ zeigt nur Spiele ab heute (Europe/Berlin), auch heutige ohne Ergebnis. Vergangene Spiele ohne Ergebnis stehen unter „Ergebnisse“ an ihrem Datum mit „Ergebnis fehlt noch“. So schiebt kein überfälliges Spiel das echte nächste Spiel nach unten.
- **Ergebnisse** sind auf die laufende Saison begrenzt, neueste oben, ohne weiteres Limit (max. ca. 98 Zeilen).
- **NA/W:** Statt S/U/N steht „nicht angetreten“ bzw. „Wertung“; der Spielstand wird so angezeigt, wie nuLiga ihn liefert. Ohne Bericht-Link kein Spielbericht-Abschnitt.
- **Spiele ohne Termin** erscheinen nicht (die Datumssuche liefert sie nicht). Bekannte Lücke, akzeptiert.
- **Live:** Die Marke „Live“ erscheint nur, wenn das Spiel in Darthelfers `liveTournaments` steht. Sonst heißt der Knopf „Bei Darthelfer ansehen“ bzw. „Bei 3K ansehen“. 3K-Spiele bekommen keine Live-Marke.
- **Darthelfer nach Spielende:** Turniere, die aus `public/tournaments` verschwunden sind, werden über bekannte Veranstalter gesucht. Die Veranstalter-IDs stehen in einer kleinen Datei im Repo (`eventOperatorId` ist keine Personenangabe), anfangs befüllt aus der aktuellen `public/tournaments`-Liste und den drei bekannten IDs. Abgefragt nur für Spiele der letzten 30 Tage. Fehlende Veranstalter → kein Knopf.
- **Saison:** `clubTeams` ist führend. Aus dem dortigen Liga-Abschnitt („Mittelfranken 2026/27“) kommen `championship`, Gruppen und die Teamliste (nicht fest sechs). Daraus ergibt sich der Zeitraum für `clubMeetings` (01.07. des Startjahres bis 30.06. des Folgejahres). Zeigt `clubTeams` mehrere Ligasaisons, gewinnt die neueste.
- **Tabellen-Reiter** öffnet die Übersicht; das gemerkte Team steht dort oben und ist hervorgehoben. Kein automatischer Sprung.
- **„Stand“:** jede Seite zeigt den Abrufzeitpunkt ihrer Hauptquelle (Startseite: `clubMeetings`). Heute: „Stand 21:40“, sonst „Stand 11.12., 21:40“. Ist er älter als 2 Stunden, steht daneben „evtl. nicht aktuell“ (gedämpft, kein Alarm). Fetcher werfen bei Fehlern, damit die letzte gute Version stehen bleibt.
- **Nebenquellen:** Fällt auf einer Seite eine Nebenquelle aus (Darthelfer, 3K, eine Rangliste, Spielort-Adresse), wird nur dieser Teil ausgeblendet; die Seite selbst bleibt. Fällt die Hauptquelle einer Seite aus, wirft sie (siehe oben).

## Dem Builder überlassen

- Exakte Ordner-/Dateistruktur, Komponentenschnitt, Wahl der shadcn-Bausteine.
- Wahl des HTML-Parsers (kleine Abhängigkeit wie `node-html-parser` oder `cheerio` ist in Ordnung).
- Routen-Benennung (z. B. `/spiel/[key]`, `/tabellen/[team]`), solange Zurück und Teilen funktionieren.
- Genaue Cache-Profile innerhalb der genannten Rahmen.
- App-Icon-Gestaltung im genannten Rahmen.

## Risiken

- nuLiga ändert HTML ohne Ankündigung → Parser-Tests, Fehler statt leerer Daten.
- Keine ausdrückliche Erlaubnis zum automatischen Abruf → geringe Last, erkennbarer User-Agent, ggf. beim BDV nachfragen.
- Spielernamen (Spielbericht, Rangliste) werden angezeigt. Sie sind auf nuLiga öffentlich; die App speichert sie nur im Cache. Nur aktuelle Saison.
- Saisonwechsel im Sommer: neue Gruppen und `championship` kommen über `clubTeams`; in der Pause greifen die Leer-Zustände.
