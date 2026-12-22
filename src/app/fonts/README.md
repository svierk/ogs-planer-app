# Schriften für den PDF-Export

Die Standardschriften von PDF kennen nur westeuropäische Zeichen. Namen wie „Ayşe Yılmaz“ oder „Łukasz“ würden damit falsch gedruckt. Deshalb bettet der `PdfService` Roboto (Version 2, [Apache License 2.0](https://github.com/googlefonts/roboto-2/blob/main/LICENSE)) in jede PDF-Datei ein.

Damit die App klein bleibt, enthalten die Dateien nur lateinische Schriftzeichen samt allen Erweiterungen. Erzeugt wurden sie mit [fonttools](https://github.com/fonttools/fonttools):

```bash
pyftsubset Roboto-Regular.ttf --layout-features='' --no-hinting --output-file=roboto-regular.ttf \
  --unicodes='U+0020-007E,U+00A0-024F,U+02BC,U+1E00-1EFF,U+2010-2015,U+2018-201E,U+2020-2022,U+2026,U+2030,U+2039,U+203A,U+20AC,U+2122'
```
