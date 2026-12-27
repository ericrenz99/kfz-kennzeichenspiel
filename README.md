# Kfz-Kennzeichenspiel

Sammle gesehene Kfz-Kennzeichen, entdecke ihre Herkunftsorte und schalte Errungenschaften sowie Meilensteine frei.

Die Anwendung ist eine abhängigkeitsfreie Web-App mit HTML, CSS und JavaScript. Die Sammlung wird lokal im Browser über `localStorage` gespeichert; ein Konto oder eine Cloud ist nicht nötig.

## Funktionen

- Sichtungen mit Kennzeichen, Ort, Datum und optionaler Notiz erfassen
- Sammlung mit Statistik zu Sichtungen, unterschiedlichen Kennzeichen und Orten
- Errungenschaften und Meilensteine mit Fortschrittsanzeige
- Durchsuchbares Orts-Wissen zu typischen deutschen Kennzeichen-Kürzel
- Lokale Speicherung und Löschung einzelner Sichtungen

## Lokal starten

Da kein Build-Schritt nötig ist, kann ein beliebiger statischer Webserver verwendet werden. Zum Beispiel:

```bash
python3 -m http.server 8080
```

Dann `http://localhost:8080` im Browser öffnen.

## Tests und Syntaxprüfung

Vorausgesetzt wird eine aktuelle Node.js-Version:

```bash
npm test
npm run check
```
