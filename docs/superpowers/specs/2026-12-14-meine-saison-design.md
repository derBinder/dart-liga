# Meine Saison – Spielerstatistik pro Saison

Stand: 14.12.2026 · Status: geprüft, wartet auf Freigabe
Baut auf: `docs/superpowers/specs/2026-12-12-tsg-roth-liga-app-design.md` (alle Regeln dort gelten weiter: Sprache, Farben, Caching, noindex, Zustände).
Mockup (vom Nutzer abgenommen): `.superpowers/mockups/meine-saison.html`

## Wozu und für wen

Roth-Spieler wollen sehen, **wie die eigene Saison läuft**: Bilanz im Einzel und Doppel, Bestleistungen und jede eigene Partie, Spieltag für Spieltag. Nicht: Gegner analysieren oder Spieler vergleichen.

## Ziele

- Ein Spieler wählt sich einmal aus („Ich bin …“), danach ist seine Saison mit einem Tipp erreichbar.
- Die Seite zeigt oben die Bilanz, darunter jeden Spieltag mit den eigenen Einzeln und Doppeln.
- Teamkollegen sind über ihren Namen erreichbar (Rangliste, Spielbericht).

## Nicht-Ziele

- Vorsaisons und Pokal (nuLiga hätte sie, der Nutzer will die laufende Saison).
- Seiten für Spieler anderer Vereine; deren Namen bleiben Text.
- Averages (gibt es bei nuLiga nicht; Darthelfer nur lückenhaft).
- Vergleiche, Diagramme, Verlauf über die Zeit.

## Anti-Ziele

- Falsche Bilanz durch eigene Rechenfehler. Die Bilanz muss zur nuLiga-Rangliste passen (Friedrich: Einzel 9:4, Doppel 10:3).
- Ein „Ich bin …“-Zwang: die App bleibt ohne Auswahl voll nutzbar.

## Ansätze, die erwogen wurden

### Datenquelle
- **nuLiga-Spielerseite `playerPortrait` (gewählt).** Ein Abruf je Spieler liefert alle Einzel und Doppel der Saison mit Gegnern und Sätzen sowie die Bestleistungen.
- Aus allen Spielberichten zusammensetzen: verworfen, rund 40 Abrufe pro Spieler für dasselbe Ergebnis.
- Nur die Liga-Rangliste: verworfen, sie hat nur Summen, keinen Saisonverlauf.

### Zugang
- **„Ich bin …“ merken (gewählt)**, plus anklickbare Namen für Teamkollegen.
- Nur anklickbare Namen: verworfen, der Weg zur eigenen Saison wäre jedes Mal über die Rangliste.

## Was gebaut wird

### Navigation
Die untere Leiste bekommt einen dritten Reiter **„Meine Saison“** (lucide `User`). Aktiv auf `/meine-saison` und auf der eigenen Spielerseite; auf der Seite eines Teamkollegen ist „Tabellen“ aktiv, wenn man aus den Tabellen kommt (Builder: einfachste robuste Regel, siehe unten).

### 1. „Wer bist du?“ (`/meine-saison`, ohne gespeicherte Wahl)
- Titel „Meine Saison“, Untertitel „Wer bist du? Die Auswahl bleibt auf diesem Handy gespeichert.“
- Alle Roth-Spieler der laufenden Saison, gruppiert nach Mannschaft (Roth I … VI), Namen wie nuLiga („Nachname, Vorname“). Ist „Mein Team“ gesetzt, steht diese Mannschaft oben mit dem Zusatz „· Mein Team“.
- Ein Tipp speichert die Wahl (`localStorage['liga.me']` = nuLiga-Personen-ID) und öffnet die eigene Saison.
- Mit gespeicherter Wahl zeigt `/meine-saison` direkt die eigene Saison (ohne Umweg über die Auswahl).

### 2. Saison eines Spielers (`/spieler/[personId]`)
- **Kopf:** Bei der eigenen Seite Titel „Meine Saison“ mit Link „Nicht du? Ändern“ (löscht die Wahl, zeigt die Auswahl). Bei anderen Spielern Titel = Name, plus Knopf/Link „Das bin ich“. Darunter „Name · Roth V · 5. Bezirksliga G“ und „Stand …“ (Zeitpunkt des Abrufs der Spielerseite).
- **Bilanz (drei Felder):** „Einzel 9:4 · Legs 32:17“, „Doppel 10:3 · Legs 34:18“, „Platz 3 · 28 Pkt“. Einzel/Doppel und Legs werden aus den Partien gezählt; Platz und Punkte kommen aus der Liga-Rangliste (mit fortgeschriebenem Rang bei Punktgleichheit, wie auf der Spieler-Seite der Liga). Ohne Ranglisten-Eintrag: Feld weglassen.
- **Bestleistungen (eine Zeile):** 180er (Anzahl), höchstes High Finish, Low Darts (Anzahl × bester Wert). Einzel und Doppel zusammengefasst; nur anzeigen, was es gibt.
- **Spieltage, neueste zuerst:** Datum, „gegen/bei Gegner“, Endstand aus Roth-Sicht mit S/U/N-Marke wie auf der Startseite. Der Spieltag-Kopf verlinkt auf das Spieldetail `/spiel/[key]`, wenn sich das Spiel im Saison-Spielplan findet.
  - Darunter je Partie eine Zeile: „Einzel“ bzw. „Doppel“, Gegner (Doppel: beide Gegner, darunter klein „mit Partner“), Sätze aus Spielersicht, S/N-Marke.
- **Leer:** „Noch keine Spiele in dieser Saison.“

### 3. Anklickbare Namen
- **Spieler-Rangliste der Liga:** Roth-Spieler verlinken auf `/spieler/[personId]`. Die eigene Zeile (gespeicherte Wahl) ist grau hinterlegt und fett, wie die Roth-Zeile in der Ligatabelle. **Kein Badge** („Du“ o. Ä.), weil es Zeilen umbricht. Hervorhebung erst nach dem Mounten.
- **Spielbericht:** Namen von Roth-Spielern verlinken ebenfalls. Dafür muss der Bericht-Parser die Personen-ID je Name mitliefern (der Bericht enthält `playerPortrait`-Links mit `person=` und `club=`; Roth = `club=2362`).

## Daten

### Quelle
`playerPortrait?federation=BDV&season=<Saison>&person=<ID>` unter derselben `BASE` und denselben Headern wie bisher. `<Saison>` ist die Saison der laufenden Meisterschaft, z. B. „2026/27“ aus „MFr 2026/27“. Beobachtet am 14.12.2026 (Frank Friedrich, ID 2493102; Datei im Scratchpad, beim Planen als Fixture übernehmen):
- Tabellen `table.result-set`. Die erste ist der Steckbrief (Verein, „Mannschaftseinsätze: Mannschaft V: 5. Bezirksliga G“).
- **Einzel-Spiele:** Unterüberschrift je Liga und Runde („5. Bezirksliga G (Vorrunde)“), Spalten Datum | Gegner (mit Position, z. B. „Arnold, Christian (3.5)“) | Sätze aus Spielersicht | gegnerisches Team | Spiele (Endstand aus Roth-Sicht). Datum, Team und Endstand stehen nur in der ersten Zeile eines Spieltags; Folgezeilen haben leere Zellen.
- **Doppel-Spiele:** Datum | Partner (mit Position) | beide Gegner | Sätze | Spiele, gleiche Leerzellen-Regel. Das gegnerische Team steht hier nicht; es kommt aus der Einzel-Tabelle oder dem Spielplan desselben Datums.
- **Bestleistungen:** je eine Tabelle für 180er, High Finishes, Low Darts, jeweils auch „Doppel“ (mit Partner). Leer: „Keine Bestleistungen erzielt.“
- Die Position in Klammern wird nicht angezeigt.
- Kontrolle: Friedrich hat 13 Einzel (9:4) und 13 Doppel (10:3), passend zur Rangliste.

### Roth-Spielerliste
Die Auswahl und die erlaubten IDs kommen aus den Spieler-Ranglisten der sechs Ligen (bereits gecacht, `team` beginnt mit „TSG 08 Roth“). Unbekannte ID unter `/spieler/[id]` → `notFound()`. Ein Roth-Spieler, der in einer Liga einer anderen Roth-Mannschaft gelistet ist, zählt zu der Mannschaft aus seinem Ranglisten-Eintrag (bei mehreren: die mit den meisten Punkten – Builder darf einfacher lösen und es vermerken).

### Spieltag-Zuordnung
Datum und gegnerisches Team aus der Spielerseite gegen den Saison-Spielplan (`getSnapshot`) abgleichen → Heim/Auswärts, Match-Key für den Link. Findet sich kein Spiel, wird der Kopf ohne Link und ohne „gegen/bei“ angezeigt (nur Team-Name).

### Caching
- `getPlayerSeason(personId, season)` mit `'use cache'`, `cacheLife({ revalidate: 3600 })` (läuft nie ab, wie die anderen Inline-Profile), `cacheTag('nuliga')`. Hauptquelle der Seite: wirft bei Fehlern, damit die letzte gute Version stehen bleibt.
- Route `/spieler/[personId]` wie `/spiel/[key]`: `generateStaticParams` mit genau einem Eintrag, Rest per ISR beim ersten Aufruf; Params in Suspense lesen.
- `/meine-saison` ist statisch; die Auswahl/Weiterleitung passiert im Client nach dem Mounten.

## Gestaltung
Wie die übrige App (Variante A, vom Nutzer bestätigt): ein roter Akzent nur für aktive Auswahl und „Mein Team“, Sieg grün, Zahlen `tabular-nums`, keine Karten/Schatten, Zeilen mit Trennlinien, Touch-Ziele ≥ 44 px, sichtbarer Fokus.

## Präzisierungen nach dem Builder-Check (Entscheidungen Claude, vom Nutzer gegenzulesen)
- **Spieltag-Zuordnung über die Meeting-ID:** Jede Endstand-Zelle der Spielerseite verlinkt `meeting=<id>`; das ist dieselbe ID wie `Match.report.meetingId` im Saison-Spielplan. Zuordnung darüber statt über Datum und Team (deckt auch reine Doppel-Spieltage ab). Ohne Treffer: Kopf ohne Link, nur Team-Name.
- **Endstand und Sätze** sind auf der Spielerseite bereits aus Roth- bzw. Spielersicht (geprüft: 05.12. 3:9, Legs-Summen 32:17 und 34:18).
- **Bestleistungen in der Kopfzeile nur aus dem Einzel** (wie im abgenommenen Mockup: „2× 20“). Gibt es Doppel-Bestleistungen, folgt eine zweite kleine Zeile „Doppel: Low Darts 18 · 19 (mit Binder)“. Anzahl = Zahl der Einträge der jeweiligen Tabelle; angezeigt wird „Anzahl × bester Wert“.
- **Saisonbeginn / unbekannte ID:** Erlaubt ist jede ID, deren Spielerseite den Verein „Turn- und Sportgemeinschaft 08 Roth e.V.“ zeigt – nicht nur IDs aus den Ranglisten. So bleibt die gespeicherte Wahl über den Saisonwechsel gültig und „Noch keine Spiele in dieser Saison.“ kann erscheinen. Andere Vereine → `notFound()`. Die Auswahl zeigt ohne Ranglisten-Einträge „Noch keine Spieler in dieser Saison. Die Auswahl erscheint nach dem ersten Spieltag.“
- **Abrufe:** Die Spielerseite lädt nur, was sie zeigt (Spielerseite, Saison-Spielplan für die Zuordnung, Rangliste der betroffenen Liga). Der Builder darf statt des ganzen Snapshots eine schlankere gecachte Spielplan-Quelle nehmen.
- **Spieler mit Einsätzen in mehreren Ligen (Entscheidung Nutzer, 14.12.2026): pro Liga getrennt.** Für jede Liga, in der der Spieler Partien hat, ein eigener Bilanz-Block (Einzel, Doppel, Legs, Platz und Punkte aus der Rangliste dieser Liga), damit jede Zahl zur jeweiligen nuLiga-Rangliste passt. Reihenfolge: Liga mit den meisten Partien zuerst; diese bestimmt auch Mannschaft und Liga in der Kopfzeile. Die Spieltage stehen in einer gemeinsamen Liste (neueste zuerst); Spieltage aus einer anderen Liga als der ersten tragen einen kleinen Liga-Hinweis. Der Parser ordnet jede Partie der Liga aus ihrer Unterüberschrift zu. Für Tests eine synthetische Fixture mit zwei Ligen anlegen (keine echte Seite mit zwei Ligen bekannt).

## Dem Builder überlassen
- Ob `/meine-saison` die eigene Saison selbst rendert oder clientseitig auf `/spieler/[id]` ersetzt (Hauptsache: ein Tipp, kein sichtbares Flackern über einen Lade-Platzhalter hinaus).
- Genaue Regel für den aktiven Reiter auf fremden Spielerseiten.
- Ob die Spieler-ID in der URL zusätzlich einen lesbaren Namen trägt.

## Risiken
- nuLiga ändert die Spielerseite → Parser-Fehler; dann Fehlerseite bzw. letzte gute Version (wie überall).
- Rückrunde: zweite Unterüberschrift „(Rückrunde)“ in denselben Tabellen – Parser muss mehrere Unterüberschriften vertragen (heute nur Vorrunde beobachtet).
- Spieler ohne Ranglisten-Eintrag (noch kein Spiel) erscheinen nicht in der Auswahl.
