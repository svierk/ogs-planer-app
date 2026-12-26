---
description: Eine erfundene Grundschule mit acht Klassen zum Ausprobieren der App.
---

<script setup>
import { withBase } from 'vitepress';
</script>

# Beispielschule

Eine erfundene Grundschule mit acht Klassen, sechs Kursen und 39 Kindern. Alle Bilder dieser Dokumentation zeigen sie. Namen und Telefonnummern sind frei erfunden.

## In die App laden

::: danger Nur in eine leere App laden
Der Import ersetzt alle vorhandenen Daten. Haben Sie schon eigene Daten erfasst, führen Sie vorher _Datenbank exportieren_ aus. Mit dieser Sicherung stellen Sie danach den alten Stand wieder her.
:::

1. <a :href="withBase('/downloads/example-school.db')" download="Beispielschule.db">Beispielschule herunterladen</a>
2. In der App in der _Übersicht_ auf _Datenbank importieren_ klicken und die Datei auswählen.
3. Mit _Importieren_ bestätigen. Die App startet neu.

## Was Sie ausprobieren können

- **Mittagessen am Montag, Klasse 3a:** Die Liste zeigt die Hinweise „Keine Nüsse“ und „Vegetarisch“.
- **Hausaufgaben am Montag, Klasse 3a:** Bei Jakob Engelke steht eine Bemerkung.
- **Abholung am Montag, Klasse 3a:** Theo Stein geht allein zum Bus, alle anderen werden abgeholt.
- **Kursliste Fußball:** Sie enthält Kinder aus sieben Klassen.
- **Suche nach „Nüsse“ unter _Schüler_:** Sie findet Jonte Brinkmann und Hanna Berg.

## Klassen und Essenszeiten

Die unteren Klassen essen früher als die oberen, einige wechseln je nach Wochentag.

![Liste der Klassen mit Lehrkraft](/images/classes.webp){.window}

## Kurse

| Kurs     | Kursleitung  | Tag        | Zeit            |
| -------- | ------------ | ---------- | --------------- |
| Fußball  | Herr Falk    | Montag     | 14:30–15:30 Uhr |
| Basteln  | Frau Neumann | Dienstag   | 14:30–15:30 Uhr |
| Garten   | Frau Winter  | Dienstag   | 14:30–15:30 Uhr |
| Chor     | Herr Roth    | Mittwoch   | 14:00–14:45 Uhr |
| Schach   | Herr Brandt  | Donnerstag | 14:30–15:30 Uhr |
| Leseclub | Frau Sommer  | Freitag    | 14:00–14:45 Uhr |
