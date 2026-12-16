# Dart-Liga

Deutschsprachige Web-App für die Spielerinnen und Spieler der Liga-Mannschaften der TSG 08 Roth (Dart, nuLiga-Verein 2362). Sie zeigt am Handy die nächsten Spiele, Ergebnisse, Tabellen, Spielberichte und Spielerstatistiken. Die Daten kommen live von nuLiga, Darthelfer und 3K Darts. Es gibt keine Datenbank und keine Konten.

@AGENTS.md

`next dev` aktualisiert die Datei [AGENTS.md](AGENTS.md) bei jedem Start. Vor jeder Arbeit an Next.js-Code in `node_modules/next/dist/docs/` nachlesen und nicht aus der Erinnerung an ältere Versionen arbeiten. Ändert ein Start die Datei, wird sie mit committet.

## Dokumente

- Entwurf: [docs/superpowers/specs/2026-12-12-tsg-roth-liga-app-design.md](docs/superpowers/specs/2026-12-12-tsg-roth-liga-app-design.md)
- Umsetzungsplan: [docs/superpowers/plans/2026-12-12-tsg-roth-liga-app.md](docs/superpowers/plans/2026-12-12-tsg-roth-liga-app.md)

## Befehle

```bash
npm run dev            # Entwicklungsserver
npm test               # Vitest, einmaliger Lauf
npm run typecheck
npm run lint
npm run format         # Prettier über alle Dateien, sonst formatiert der pre-commit-Hook nur gestagte Dateien
npm run build          # lädt beim Vorrendern Live-Daten von nuLiga, Darthelfer und 3K
```

## Regeln

- Tests zuerst schreiben. Vor jedem Commit `npm test`, `npm run typecheck` und `npm run lint` ausführen.
- Komponententests liegen unter `tests/` als `*.test.tsx`, tragen `// @vitest-environment jsdom` in der ersten Zeile und nutzen Testing Library mit user-event. Geprüft wird sichtbares Verhalten wie Rollen, Beschriftungen und Texte, nicht der Aufbau.
- Prettier formatiert den Code. Husky startet im `pre-commit`-Hook lint-staged, das nur die gestagten Dateien formatiert. Der `pre-push`-Hook führt `format:check` aus. `npm ci` richtet die Hooks über das Skript `prepare` ein, auch in jedem neuen Worktree. `AGENTS.md`, `package-lock.json`, die Mitschnitte unter `tests/fixtures/` und die Entwürfe und Pläne unter `docs/superpowers/` stehen in `.prettierignore`. Die Plugins sortieren Imports und Tailwind-Klassen, auch in `cn()` und `cva()`.
- Alles muss im kostenlosen Tarif Vercel Hobby bleiben.
- Kein Zugriff auf Vercel oder andere fremde Dienste ohne vorherige Absprache mit dem Auftraggeber. Ausgenommen ist alles, was der Abschnitt "Git-Flow und Ablauf bis Produktion" beschreibt. Dazu gehören auf GitHub Issues, Labels, Branches, PRs, Merges, Releases mit Tags und das Lesen des Deploy-Status. Den Prod-Deploy selbst übernimmt die Vercel-Git-Anbindung.

## Git-Flow und Ablauf bis Produktion

Der Ablauf gilt für jede Änderung, sofern der Auftraggeber nichts anderes sagt.

### Grundregeln

- Das Repository ist `derBinder/dart-liga` und öffentlich. Remote `origin` ist `git@github-privat:derBinder/dart-liga.git`. `github-privat` ist ein SSH-Alias mit eigenem Schlüssel. Jedem `gh`-Befehl `GH_TOKEN=$(gh auth token --user derBinder)` voranstellen, weil das aktive `gh`-Konto ein anderes sein kann. Commits laufen mit `felix_binder@icloud.com`, gesetzt in der lokalen Git-Konfiguration. Die Firmenadresse darf in keinem Commit stehen.
- Das Branch-Modell ist Git-Flow nach Driessen:
  - `main` enthält nur veröffentlichte Stände, jeder mit Tag `v<version>`. Jeder Merge nach `main` startet über die Vercel-Git-Anbindung den Prod-Deploy. Andere Branches deployt Vercel nicht, das regelt `git.deploymentEnabled` in `vercel.json`. Dort steht `"**": false`, weil `*` nicht auf Branch-Namen mit Schrägstrich passt. Nie `vercel deploy` von Hand ausführen, das stellt doppelt bereit.
  - `develop` ist der Integrations-Branch und der Standard-Branch auf GitHub.
  - `feature/<nr>-<kurzname>` entsteht aus `develop` und geht zurück nach `develop`.
  - `release/<version>` entsteht aus `develop` und geht nach `main`. Danach wird `main` nach `develop` zurückgeführt.
  - `hotfix/<version>` entsteht aus `main` und geht nach `main`. Danach wird `main` nach `develop` zurückgeführt. Ist ein Release-Branch offen, geht der Hotfix stattdessen dorthin, siehe Hotfix.
  - Zurückgeführt wird immer `main` selbst, nicht der Release- oder Hotfix-Branch. Nur so kommen auch die Merge-Commits aus `main` nach `develop`. Nach jeder Rückführung ist `git rev-list --count origin/develop..origin/main` 0.
- Versionen folgen SemVer in `package.json`. Eine neue Funktion im Release erhöht die mittlere Stelle, etwa von `0.2.0` auf `0.3.0`. Ein Release nur mit Fehlerbehebungen und jeder Hotfix erhöhen die letzte Stelle. Gesetzt wird die Version mit `npm version <version> --no-git-tag-version`.
- `main` und `develop` ändern sich nur durch Merges von PRs auf GitHub. Gemergt wird immer als Merge-Commit mit `gh pr merge <pr> -R derBinder/dart-liga --merge`, nie als Squash oder Rebase. Lokal werden die beiden Branches nur nachgezogen.
- Gepusht werden nur `feature/…`, `release/…`, `hotfix/…` und `merge/…`. Tags entstehen nur über `gh release create`. Kein Force-Push.
- Auf GitHub erzwingt der Ruleset "Protect main and develop" unter Settings, Rules diese Regeln. Er verbietet Löschen und Force-Push und erlaubt Änderungen nur per PR mit Merge-Commit. Er hat keine Ausnahmen, auch nicht für den Inhaber. Er verlangt weder Freigaben noch Status-Checks, weil PRs mit nur `docs/**` oder `*.md` kein CI bekommen und sonst hängen blieben. Dass nie rot gemergt wird, siehe Abschnitt CI, bleibt Aufgabe von Claude.
- Jede Arbeit läuft in einem eigenen Worktree unter `.claude/worktrees/`. Er wird aus dem frischen Stand auf GitHub angelegt, mit `git fetch origin` und `git worktree add --no-track -b <branch> .claude/worktrees/<name> origin/<basis>`. Danach im Worktree `npm ci`. Das Hauptverzeichnis bleibt sauber auf `main`. Nach dem letzten Merge eines Branches Worktree und lokalen Branch aus dem Hauptverzeichnis entfernen.
- Alle Texte auf GitHub sind englisch. Das gilt für Issues, PRs, Kommentare, Labels, Release-Notizen, Commit-Nachrichten und Branch-Namen. Entwürfe und Pläne unter `docs/` bleiben deutsch. Keine Attributionszeilen.
- Issues werden nie über Schlüsselwörter geschlossen. Kein `Closes`, `Fixes` oder `Resolves` vor einer Issue-Nummer, weder in PR-Texten noch in Commit-Nachrichten. In PRs nach `develop` würden sie das Issue vor dem Livegang schließen. Verweise immer als `Refs #<nr>` schreiben. Geschlossen wird nach dem Deploy, siehe Release Schritt 6.
- Nach dem Lösen von Merge-Konflikten die Prüfungen ausführen.

### Code-Review

Vor jedem Merge von neuem Code läuft `/code-review` mit Stufe `high` aus dem Skill `code-review`. Dem Skill wird dieser Auftrag im Wortlaut mitgegeben:

> Review this diff using Google's code review standard. First: does it improve overall code health? Then list blockers and optional nits separately

Das Ergebnis geht an den Auftraggeber: zuerst das Urteil, ob der Diff die Code-Gesundheit insgesamt verbessert, mit kurzer Begründung, danach getrennt die Blocker und die optionalen Nits.

1. Im Worktree des Branches `git fetch origin` ausführen.
2. Das Review mit `high origin/<ziel>...HEAD` starten. Das Ziel ist `develop` für Features und `main` für Hotfixes. Nie `@{upstream}` verwenden, das ergibt nach dem Push einen leeren Diff.
3. Gibt es Findings, legt Claude sie dem Auftraggeber vor und wartet auf seine Entscheidung, welche behoben werden. Das gilt auch für Blocker.
4. Korrekturen kommen als neue Commits auf den Branch. Danach läuft das Review nur über diese Commits, mit `high <Commit vor den Korrekturen>..HEAD`. Liegt ein Merge im Bereich, über jeden Korrektur-Commit einzeln mit `high <sha>^..<sha>`.
5. Neue Findings gehen wieder an den Auftraggeber. Ohne Findings das Ergebnis melden und weitermachen.

Kein Review brauchen PRs, die nur schon geprüften Inhalt verschieben: der Release nach `main` und die Rück-PRs nach `develop`. Was dabei neu entsteht, wird gezielt reviewt: auf einem Release-Branch jeder Fix-Commit einzeln, auf einem `merge/…`-Branch nur die Konfliktlösung, die `git show --remerge-diff <merge-sha>` zeigt.

### CI

Der Workflow `CI` in `.github/workflows/ci.yml` hat zwei Jobs, die parallel laufen:

- `check` führt `npm test`, `typecheck`, `lint` und `format:check` aus.
- `build` führt `next build` aus und fängt so Fehler beim Vorrendern mit Cache Components vor dem Merge. Das Vorrendern lädt Live-Daten. Scheitert der Job, weil nuLiga, Darthelfer oder 3K nicht erreichbar sind, den Lauf später wiederholen und nicht rot mergen.

| PR                                                              | CI                                           | Grund                                                        |
| --------------------------------------------------------------- | -------------------------------------------- | ------------------------------------------------------------ |
| `feature/*` nach `develop`                                      | ja                                           | neuer Code                                                   |
| `feature/*` nach `develop`, nur `docs/**` oder `*.md`           | nein, wegen `paths-ignore`                   | Tests, Typen, Lint und Bau hängen nicht daran                |
| `release/*` nach `main`                                         | ja                                           | letzte Prüfung vor der Produktion                            |
| `hotfix/*` nach `main`                                          | ja                                           | neuer Code, direkt vor der Produktion                        |
| `main` nach `develop`, `develop` hat keine Commits außer `main` | nein, der Job `scope` überspringt beide Jobs | derselbe Stand war gerade in `main` grün                     |
| `main` nach `develop`, `develop` ist weiter                     | ja                                           | die Kombination mit neueren Features wurde noch nie getestet |
| `merge/*` nach `develop`                                        | ja                                           | Konfliktlösung ist neuer Inhalt                              |

Wo CI läuft, wird nur gemergt, wenn `gh pr checks <pr> --watch` mit Exit-Code 0 endet. Nie rot mergen. Wo CI nicht läuft, meldet `gh pr checks` keine oder übersprungene Checks. Dann ohne Warten mergen.

### Feature

1. **Issue.** Jede Änderung hat ein Issue mit Was und Warum und dem Label `bug`, `enhancement` oder `documentation`. Nennt der Auftraggeber den Auftrag im Chat, legt Claude das Issue an.
2. **Branch.** `feature/<nr>-<kurzname>` mit englischem Kurznamen aus `origin/develop` im Worktree `.claude/worktrees/<nr>-<kurzname>`.
3. **Arbeit.** Tests zuerst. Für größere Funktionen entstehen Entwurf und Plan mit Superpowers unter `docs/superpowers/` auf dem Feature-Branch. Sie kommen mit dem Code in denselben PR. Bei `finishing-a-development-branch` immer Push und PR nach `develop`, ohne Rückfrage.
4. **PR nach `develop`.** `git push -u origin feature/<nr>-<kurzname>`. Der PR-Titel lautet wie die Commit-Nachricht. Der Text nennt, was sich ändert, wie es geprüft wurde, und `Refs #<nr>`.
5. **Review, CI, Merge.** Code-Review, CI laut Tabelle, dann `gh pr merge <pr> -R derBinder/dart-liga --merge --delete-branch`. Danach Worktree und Branch entfernen. Trägt das Issue das Label `review` oder hat der Auftraggeber "erst zeigen" gesagt, vor dem Merge auf sein OK warten.
6. **Release.** Direkt danach folgt ein Release, außer der Auftraggeber will Features sammeln.

### Release

1. **Inhalt bestimmen.** `git fetch origin`, dann `git rev-list --count origin/develop..origin/main`.
   - Ist die Zahl größer als 0, ist ein Release oder Hotfix noch nicht nach `develop` zurückgeführt. Ist ein PR von `main` nach `develop` offen, ihn abwarten. Sonst die Rückführung jetzt nach Schritt 5 nachholen, Titel `Merge main into develop`. Danach von vorn beginnen.
   - Ist die Zahl 0, `git log --merges --first-parent --format=%s origin/main..origin/develop` ausführen. Jeder Merge eines Feature-PRs nennt den Branch `feature/<nr>-…`. Daraus kommen die Issue-Nummern.
   - Die Version nach SemVer festlegen.
2. **Release-Branch.** `release/<version>` aus `origin/develop` im Worktree `.claude/worktrees/release-<version>`. `npm version <version> --no-git-tag-version`, die Prüfungen, der Commit `chore: release <version>` und `git push -u origin release/<version>`. Auf dem Release-Branch nur noch Fehlerbehebungen für genau diesen Release.
3. **PR nach `main`.** Titel `Release <version>`, Label `release`. Der Text nennt die enthaltenen Feature-PRs und je Issue `Refs #<nr>`. CI laut Tabelle, dann mergen mit `--delete-branch`. Danach Worktree und lokalen Branch entfernen.
4. **Nachziehen, Deploy prüfen, Tag.**
   - Im Hauptverzeichnis auf sauberem `main` `git pull --ff-only origin main` ausführen.
   - Den Deploy am Commit-Status `Vercel` des Merge-Commits ablesen: `gh api repos/derBinder/dart-liga/commits/$(git rev-parse origin/main)/status --jq '.statuses[] | select(.context=="Vercel") | .state + " " + .description'`. Wiederholen, bis die Ausgabe mit `success`, `failure` oder `error` beginnt.
   - Fertig ist der Deploy bei `success Deployment has completed`. Dann prüfen, dass die Produktionsadresse antwortet.
   - Bei `failure` oder `error` den Bau-Log hinter `target_url` lesen, dem Auftraggeber melden und kein Release anlegen. Die Live-Seite läuft mit dem alten Stand weiter.
   - Erst nach erfolgreichem Deploy `gh release create v<version> -R derBinder/dart-liga --target main --title "v<version>" --generate-notes --notes "<Zusammenfassung, Refs #<nr>>"` ausführen. PRs mit dem Label `release` blendet `.github/release.yml` in den erzeugten Notizen aus. Danach `git fetch --tags origin`.
5. **Zurück nach `develop`.**
   - Den PR mit `gh pr create -R derBinder/dart-liga --base develop --head main` öffnen. Titel `Merge main into develop after <version>`, Label `release`, ohne Review.
   - Unmittelbar vor dem Merge `git fetch origin` und `git rev-list --count origin/main..origin/develop`. Ist die Zahl größer als 0, aber CI wurde übersprungen, den PR mit `gh pr close` schließen und mit `gh pr reopen` wieder öffnen und das Ergebnis abwarten.
   - Mergen **ohne** `--delete-branch`, weil der Kopf des PRs `main` ist. Danach im Hauptverzeichnis `git fetch origin develop:develop`.
   - Bei Konflikten den PR schließen, `merge/<version>-into-develop` aus `origin/main` anlegen, `origin/develop` hineinmergen, Konflikte lösen, prüfen und einen PR nach `develop` mit Label `release` öffnen. Mergen mit `--delete-branch`.
6. **Issues schließen.** Jedes Issue aus Schritt 1 mit `gh issue close <nr> -R derBinder/dart-liga --comment "Released in v<version> (#<pr>) and deployed to production."` schließen. Dann das Ergebnis melden mit Issues, PRs, Version und Deploy.

### Hotfix

Nur für Fehler in der Produktion, die nicht auf den nächsten Release warten sollen.

1. Issue wie bei Features. `hotfix/<version>` aus `origin/main` im Worktree `.claude/worktrees/hotfix-<version>`. Die Version erhöht die letzte Stelle von `main`. Fix mit Tests, `npm version <version> --no-git-tag-version`, Prüfungen, Commit, Push.
2. PR nach `main` mit Code-Review gegen `main` und CI. Der Merge startet den Prod-Deploy. Mergen mit `--delete-branch`, außer ein Release-Branch ist offen.
3. Weiter wie Release Schritt 4 bis 6. Ist gerade ein Release-Branch offen, entfällt die Rückführung nach `develop`. Stattdessen `merge/<hotfix-version>-into-release-<version>` aus `origin/release/<version>` anlegen, `origin/hotfix/<hotfix-version>` hineinmergen, den Versionskonflikt zugunsten der Release-Version lösen und per PR mit Label `release` nach `release/<version>` mergen. Danach den Hotfix-Branch auf GitHub löschen.

## Pakete installieren

Auf diesem Rechner läuft Safe-chain und blendet Paketversionen aus, die jünger als ein Mindestalter sind. `@latest` liefert deshalb nicht die tatsächlich neueste Version. Versionen ausdrücklich angeben.
