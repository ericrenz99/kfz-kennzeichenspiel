# Kürzel Quest

Jage deutsche Kfz-Kürzel in einem digitalen Atlas, sammle XP und schalte Level sowie Errungenschaften frei.

Die Anwendung ist eine abhängigkeitsfreie Web-App mit HTML, CSS und JavaScript. Für eine Sichtung wird nur das Kürzel eingegeben, zum Beispiel `M`, `HH` oder `B`. Die Sammlung wird lokal im Browser über `localStorage` gespeichert; ein Konto oder eine Cloud ist nicht nötig. Bestehende Einträge mit vollständigen Kennzeichen werden weiterhin unterstützt.

## Funktionen

- 791 Buchstaben-Kürzel im lokalen Atlas, inklusive aktueller, historischer und auslaufender Kürzel
- Kürzel-Eingabe mit Autovervollständigung und automatischer Herkunftszuordnung
- Spiel-HUD mit Level, XP-Leiste, Quests und Belohnungsmeldungen
- Zufallsziel für spontane Kürzel-Missionen
- Sammlungsfortschritt mit Level, Meilensteinen und Errungenschaften
- Durchsuchbarer Atlas mit Filtern nach Bundesland und Entdeckungsstatus
- Sichtungen mit optionalem Fundort, Datum und Notiz erfassen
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

## Datenquelle und Lizenz

Die Kürzel-Datenbasis stammt aus [KennzeichenDex-Data](https://github.com/Nyar-cloud/KennzeichenDex-Data), das die Listen aus Wikipedia und weiteren offenen Quellen aufbereitet. Die übernommenen Buchstaben-Kürzel stehen unter [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Weitere Informationen zu den Ausgangsdaten finden sich in der [Liste der Kfz-Kennzeichen in Deutschland](https://de.wikipedia.org/wiki/Liste_der_Kfz-Kennzeichen_in_Deutschland) auf Wikipedia.
