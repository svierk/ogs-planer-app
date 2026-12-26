# <img src="./build/icons/icon.svg" alt="" width="36" align="top"> OGS Planer

[![Build](https://github.com/svierk/ogs-planer-app/actions/workflows/ci.yml/badge.svg?branch=main&event=push)](https://github.com/svierk/ogs-planer-app/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/svierk/ogs-planer-app?sort=semver)](https://github.com/svierk/ogs-planer-app/releases/latest)
[![Quality Gate Status](https://sonarcloud.io/api/project_badges/measure?project=svierk_ogs-planer-app&metric=alert_status)](https://sonarcloud.io/summary/new_code?id=svierk_ogs-planer-app)
[![codecov](https://codecov.io/gh/svierk/ogs-planer-app/branch/main/graph/badge.svg?token=W0VGTTH1VJ)](https://codecov.io/gh/svierk/ogs-planer-app)

Planungstool für den Ganztagsbereich einer Grundschule

**[Dokumentation](https://svierk.github.io/ogs-planer-app/)** · [Die erste Liste](https://svierk.github.io/ogs-planer-app/quick-start) · [Listen erstellen](https://svierk.github.io/ogs-planer-app/lists/) · [Datenschutz und Sicherung](https://svierk.github.io/ogs-planer-app/data) · [Kurzvideo](https://svierk.github.io/ogs-planer-app/#kurzvideo)

## Vorschau

<img src="./preview.webp" alt="preview" width="700">

## Über das Projekt

Das Ziel des Projekts ist es die Planung des offenen Ganztagsbereichs einer Grundschule zu erleichtern. Die App ermöglicht das Erfassen der Stammdaten von Schülern und deren Teilnahme an Aktivitäten wie Frühbetreuung, Mittagessen, Hausaufgabenbetreuung und Kursangeboten. Basierend auf den erfassten Daten können dann automatisch Excel-Listen erzeugt werden, welche alle teilnehmenden Schüler einer Aktivität in einem bestimmten Zeitraum abbilden.

Technisch handelt es sich um eine Web-App bestehend aus [Angular](https://angular.io/) Frontend und [Node.js](https://nodejs.org/) Backend, welche mittels [Electron](https://www.electronjs.org/) als Desktopanwendung verfügbar gemacht wird. Als lokale Datenbank wird [SQLite](https://www.sqlite.org/) verwendet.

## Installation

Die Pakete stehen unter [Releases](https://github.com/svierk/ogs-planer-app/releases/latest) bereit. Weitere Programme sind nicht nötig.

| Betriebssystem                    | Datei                                                      | Installation                                                                     |
| --------------------------------- | ---------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Windows (64 Bit)                  | `OGS.Planer-*.Setup.exe`                                   | Ausführen, Administratorrechte sind nicht nötig                                  |
| Windows (64 Bit), ohne Installer  | `OGS.Planer-win32-x64-*.zip`                               | Entpacken und `ogs-planer-app.exe` starten                                       |
| macOS ab 13 (Apple-Chip, ab M1)   | `OGS.Planer-*-arm64.dmg`                                   | Öffnen und die App in den Ordner _Programme_ (_Applications_) ziehen             |
| Linux (64 Bit)                    | `ogs-planer-app_*_amd64.deb` / `ogs-planer-app-*.x86_64.rpm` | Mit der Paketverwaltung installieren                                           |

Die ZIP-Variante für Windows ist für Rechner gedacht, auf denen keine Software installiert werden darf – der entpackte Ordner ist sofort lauffähig.

> **Hinweis zu Windows SmartScreen:** Die Pakete sind nicht signiert. Windows zeigt beim ersten Start deshalb die Warnung „Der Computer wurde durch Windows geschützt“. Über _Weitere Informationen_ → _Trotzdem ausführen_ lässt sich die App starten.

> **Hinweis zu macOS:** Die App ist nicht mit einem Apple-Zertifikat signiert, deshalb verhindert macOS den ersten Start. Danach lässt sie sich unter _Systemeinstellungen_ → _Datenschutz & Sicherheit_ über _Dennoch öffnen_ freigeben. Das ist bei jedem heruntergeladenen Update erneut nötig.

### Update und Umzug auf ein anderes Gerät

Ab Version 2.3.0 sucht die App bei jedem Start nach einer neuen Version und zeigt dann in der Kopfzeile _Update verfügbar_ an. Über _Nach Updates suchen_ auf dem Dashboard geht das auch jederzeit von Hand.

- **Windows mit Installer:** _Jetzt installieren_ sichert die Daten, lädt die neue Version herunter und installiert sie. Nach einem Neustart der App wird sie verwendet.
- **Windows ohne Installer, macOS und Linux:** Die App öffnet die Download-Seite, installiert wird von Hand.

Für ein Update von Hand die App beenden, die neue Version wie oben installieren und die alte dabei ersetzen. Bei der ZIP-Variante für Windows den neuen Ordner entpacken und den alten löschen. Die Daten liegen getrennt von der App und bleiben erhalten.

> **Beim Update von einer Version vor 2.0.0:** Ältere Versionen haben die Daten noch im Anwendungsverzeichnis gespeichert. Vor dem Update also unbedingt _Datenbank exportieren_ ausführen und die Sicherung nach dem Update über _Datenbank importieren_ einlesen.

Auf ein anderes Gerät kommen die Daten über _Datenbank exportieren_ auf dem Dashboard und dort _Datenbank importieren_. Der Import ersetzt den kompletten Datenbestand und startet die App neu.

> **Hinweis zum Datenschutz:** Für die Suche fragt die App bei GitHub die neueste Version ab. Dabei werden keine erfassten Daten übertragen, GitHub sieht aber wie bei jedem Seitenaufruf die IP-Adresse. Die automatische Suche lässt sich unter _Nach Updates suchen_ abschalten. Ohne Internetverbindung funktioniert die App uneingeschränkt.

### Datenbank und Sicherung

Die SQLite-Datenbank liegt **nicht** im Installationsverzeichnis, sondern im Benutzerprofil:

| Betriebssystem | Pfad                                                    |
| -------------- | ------------------------------------------------------- |
| Windows        | `%APPDATA%\OGS Planer\mysqlite.db`                      |
| macOS          | `~/Library/Application Support/OGS Planer/mysqlite.db`  |
| Linux          | `~/.config/OGS Planer/mysqlite.db`                      |

Das ist wichtig, weil der Windows-Installer jede Version in einen eigenen `app-<version>` Ordner legt und diesen beim nächsten Update ersetzt. Läge die Datenbank dort, wären bei jedem Update alle erfassten Daten verloren. Die im Anwendungspaket enthaltene `mysqlite.db` dient nur noch als Vorlage und wird beim ersten Start einmalig in das Benutzerprofil kopiert.

Über das Dashboard lässt sich die Datenbank jederzeit exportieren (_Datenbank exportieren_) und aus einem solchen Export wiederherstellen (_Datenbank importieren_). Der Import ersetzt den kompletten Datenbestand und startet die Anwendung anschließend neu. Beschädigte Dateien und Datenbanken anderer Programme werden abgelehnt, ohne die vorhandenen Daten zu verändern.

Zusätzlich legt die Anwendung vor jedem Import automatisch eine Sicherung der bisherigen Daten an, ebenso vor einem Update über _Jetzt installieren_ und vor einem, das die Struktur der Datenbank ändert. Die Sicherungen liegen im Unterordner `backups` neben der Datenbank und lassen sich über _Datenbank importieren_ wieder einlesen. Es werden nur die letzten fünf aufbewahrt.

> **Hinweis zum Datenschutz:** Sicherungen enthalten auch Daten von Schülern, die seitdem gelöscht wurden. Müssen Daten endgültig entfernt werden, sind auch die Dateien im Ordner `backups` und eigene Exporte zu löschen.

## Erste Schritte

Um das Projekt lokal zum Laufen zu bringen, muss man nur das Repository mit [VS Code](https://code.visualstudio.com/) öffnen, alle empfohlenen Erweiterungen installieren und `npm install` ausführen, um alle erforderlichen Abhängigkeiten zu installieren. Die native SQLite-Bibliothek liegt dem Paket `better-sqlite3` bereits fertig kompiliert für Windows, macOS und Linux bei.

### Git Hooks

Das Projekt umfasst clientseitige Pre-Commit Git Hooks unter Verwendung von [husky](https://github.com/typicode/husky) und [lint-staged](https://github.com/lint-staged/lint-staged). Nach der Installation aller Projektabhängigkeiten werden damit Prettier und Linter automatisch vor jedem Commit ausgeführt.

### Lokaler Entwicklungsserver

Führt man `npm start` oder `ng serve` aus, so erhält man einen lokalen Entwicklungsserver auf dem die UI unter `http://localhost:4200/` im Browser erreichbar ist. Die Anwendung wird dabei automatisch neu geladen, wenn eine der Quelldateien geändert wird. Die Datenbank ist auf diese Weise allerdings nicht erreichbar, da die SQLite DB nur mit dem Electron Build ausgeliefert wird, weshalb dieser Ansatz nur für UI Anpassungen zu empfehlen ist.

Für das lokale Starten der gesamten Anwendung kann `npm run electron` ausgeführt werden. Dabei wird zunächst der Angular und anschließend der Electron Build erzeugt und die komplett funktionsfähige Anwendung gestartet. Bei Quellcode Änderungen startet sich hier die App allerdings nicht automatisch neu.

### Erstellen von UI Komponenten

Führt man `ng generate component component-name` aus, so wird eine neue Angular Komponente erzeugt. Auf die gleiche Art und Weise kann `ng generate directive|pipe|service|class|guard|interface|enum|module` verwendet werden.

### Build erzeugen

Mittels `npm run build` oder `ng build` kann der Angular UI Build erstellt werden. Die Build-Artefakte werden im Verzeichnis `dist/` gespeichert.

Durch Ausführen von `npm run make` kann der gesamte Electron Build erzeugt werden. Die Build-Artefakte werden im Verzeichnis `out/` gespeichert.

Electron Forge erzeugt dabei immer nur die Pakete, die zum aktuellen Betriebssystem passen: unter Windows den Squirrel-Installer und ein ZIP, unter macOS ein DMG, unter Linux `.deb` und `.rpm`. Ein vollständiger Satz an Anwendungspaketen entsteht deshalb nur in der CI, wo auf allen drei Betriebssystemen parallel gebaut wird (siehe `.github/workflows/ci.yml`). Die Artefakte `packages-*` lassen sich dort 30 Tage lang beim jeweiligen Lauf herunterladen.

### Release veröffentlichen

1. Im Pull Request die Version anheben: `npm version <version> --no-git-tag-version`.
2. Nach dem Merge legt die CI auf `main` einen Release-Entwurf für diese Version an und hängt alle Pakete an. Gibt es den Entwurf schon, tauscht sie nur die Pakete aus, der Text bleibt erhalten.
3. Den Text des Entwurfs prüfen und das Release auf GitHub veröffentlichen, sobald der Lauf abgeschlossen ist. Ab dann bieten installierte Apps das Update an.

Ein veröffentlichtes Release ändert die CI nicht mehr. Für das Update aus der App heraus müssen `RELEASES` und `ogs_planer_app-*-full.nupkg` am Release bleiben, auch wenn sie niemand von Hand herunterlädt.

Unter Windows wird der Anwendungsinhalt zusätzlich in ein `app.asar` Archiv gepackt. Das reduziert die Anzahl der installierten Dateien erheblich, was dort Installation und den ersten Virenscan spürbar beschleunigt. Die native SQLite-Bibliothek bleibt dabei bewusst außerhalb des Archivs (`app.asar.unpacked`), da Windows keine DLL aus einem Archiv laden kann.

Der `overrides` Eintrag in der `package.json` hebt `node-gyp` auf Version 13 an, weil erst diese eine Version von `tar` ohne bekannte Sicherheitslücken verwendet. Er kann entfallen, sobald `@electron/rebuild`, das Electron Forge mitbringt, selbst `node-gyp` 13 voraussetzt.

### App-Icon

Das Icon hat eine einzige Quelle: `build/icons/icon.svg`. Toolbar, Favicon und dieses README verwenden die Datei direkt. Nach einer Änderung müssen die Dateien für die Anwendungspakete neu erzeugt werden:

```bash
npx @tauri-apps/cli icon build/icons/icon.svg --output tmp/icons
cp tmp/icons/icon.{icns,ico,png} build/icons/
```

Die Dokumentation verwendet eine Kopie, die `npm run docs:screenshots` aktualisiert.

### Dokumentation

Die [Dokumentation](https://svierk.github.io/ogs-planer-app/) entsteht mit [VitePress](https://vitepress.dev/) aus dem Ordner `docs/` und wird bei jeder Änderung auf `main` veröffentlicht.

| Befehl                     | Funktion                                                                       |
| -------------------------- | ------------------------------------------------------------------------------ |
| `npm run docs:dev`         | Dokumentation lokal anzeigen                                                   |
| `npm run docs:build`       | Dokumentation bauen, meldet auch tote Links                                    |
| `npm run docs:screenshots` | Bilder und Datei der Beispielschule neu erzeugen, benötigt Google Chrome       |
| `npm run test:docs`        | Skripte der Dokumentation testen                                               |

Die Bilder zeigen eine erfundene Beispielschule (`scripts/docs/example-school.mjs`) und müssen nach Änderungen an der Oberfläche neu erzeugt werden. Das Skript startet die App mit einer eigenen, temporären Datenbank. Die Daten einer installierten App bleiben unberührt.

### Code Formatierung

`npm run prettier` kann ausgeführt werden, um nach um mithilfe von Prettier nach Formatierungsproblemen zu suchen und `npm run prettier:fix`, um zu versuchen diese Fehler automatisch zu beheben.

### Code Linting

`npm run lint` kann ausgeführt werden, um mithilfe von ESLint nach Code Problemen zu suchen und `npm run lint:fix`, um zu versuchen diese Fehler automatisch zu beheben.

### Unit Tests ausführen

Durch `npm run test` oder `ng test` können die UI Unit Tests über [Vitest](https://vitest.dev) im Watch-Modus ausgeführt werden. Mittels `npm run test:coverage` werden alle Unit Tests inklusive Code Coverage Reporting ausgeführt. Der Report wird im Verzeichnis `coverage/` gespeichert.

Der Hauptprozess (`main.js`) und die Datenbankschicht werden mit `npm run test:db` direkt in Node.js getestet. Electron wird dabei durch einen Platzhalter ersetzt, ein Build ist nicht nötig.
