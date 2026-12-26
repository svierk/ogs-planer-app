---
description: Wo die Daten liegen, wie Sie sie sichern, auf ein anderes Gerät bringen und endgültig löschen.
---

# Datenschutz und Sicherung

## Wo die Daten liegen

Alle Eingaben liegen in einer einzigen Datei auf Ihrem Gerät. Es gibt weder Konto noch Cloud, und die App gleicht keine Daten zwischen Geräten ab.

| Betriebssystem | Pfad                                                   |
| -------------- | ------------------------------------------------------ |
| Windows        | `%APPDATA%\OGS Planer\mysqlite.db`                     |
| macOS          | `~/Library/Application Support/OGS Planer/mysqlite.db` |
| Linux          | `~/.config/OGS Planer/mysqlite.db`                     |

::: warning Die Datei ist nicht verschlüsselt
Sie enthält Namen, Telefonnummern und Allergien von Kindern. Das gilt auch für Sicherungen und die erstellten Excel-Dateien. Speichern Sie sie nur dort, wo Unbefugte keinen Zugriff haben.
:::

## Verbindung ins Internet

Die App funktioniert vollständig offline. Nur für die [Suche nach Updates](/updates) fragt sie bei GitHub die neueste Version ab. Dabei werden keine erfassten Daten übertragen; GitHub sieht aber, wie bei jedem Seitenaufruf, die IP-Adresse. Die automatische Suche lässt sich [abschalten](/updates#automatische-suche-abschalten).

## Daten sichern

In der _Übersicht_ speichert _Datenbank exportieren_ alles in einer Datei. Sinnvoll ist das regelmäßig, vor jedem Import und nach größeren Änderungen.

## Sicherung einspielen

_Datenbank importieren_ liest eine Sicherung ein. Vorher zeigt die App, wie viele Schüler, Klassen und Kurse die Datei enthält. Nach dem Import startet sie neu.

::: danger Der Import ersetzt alles
Alle vorhandenen Schüler, Klassen, Kurse und Aktivitäten werden durch den Inhalt der Datei ersetzt.
:::

Beschädigte Dateien und Datenbanken anderer Programme lehnt die App ab, ohne Ihre Daten zu verändern.

## Automatische Sicherungen

Die App sichert die Daten von selbst

- vor jedem Import,
- vor einem Update über _Jetzt installieren_,
- wenn eine neue Version den Aufbau der Datenbank ändert.

Die Dateien liegen im Ordner `backups` neben der Datenbank und lassen sich über _Datenbank importieren_ einlesen. Die App behält die letzten fünf. Sie ersetzen keine eigene Sicherung auf einem anderen Datenträger.

## Auf ein anderes Gerät umziehen

1. Auf dem alten Gerät die Datenbank exportieren.
2. Auf dem neuen Gerät die App [installieren](/installation) und die Datei dort importieren.

## Daten endgültig löschen

Löschen Sie ein Kind in der App, steht es weiterhin in älteren Sicherungen und Listen. Müssen Daten endgültig entfernt werden, löschen Sie außerdem

- die Dateien im Ordner `backups`,
- eigene Exporte der Datenbank,
- gespeicherte Excel-Dateien.
