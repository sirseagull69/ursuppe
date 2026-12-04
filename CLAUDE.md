# Ursuppe · Menschheit – Arbeitsanweisung für Claude

Ursuppe ist ein Labor für eine wachsende Menschheit. Der Nutzer (Nils) will zuschauen, eingreifen und mit Kontrollwelten prüfen, was Eingriffe verändern. Langfristig soll es tief gehen: Zeitalter bis Strom, eigene Probleme der Völker, die man sieht und lösen kann. Es soll lebendig wirken (es passiert ständig etwas), aber nach Labor aussehen, nicht nach Spiel. Lies zuerst `README.md` (was es gibt) und `NOTIZEN.md` (Beobachtungen und offene Fragen).

Das frühere Evolutions-Labor liegt unverändert in `evolution/` mit eigenem Selbsttest (`node evolution/tools/test.js`). Dort nichts mehr umbauen, außer der Nutzer will es.

## Umgang

- Sprache: Deutsch, locker und kurz. Texte in der Oberfläche, Kommentare im Code und Commit-Nachrichten sind deutsch.
- Entscheide selbst und baue, statt viele Rückfragen zu stellen. Frage nur, wenn ein Fehlgriff teuer wäre.
- Sag ehrlich, was geprüft ist und was nicht, und was nicht so lief wie erhofft.
- Nils mag keine langen, belehrenden Antworten. Er sagt deutlich, wenn ihm etwas nicht gefällt („lw“ heißt langweilig). Dann nicht weiterbauen, sondern nachfragen, was er sich vorstellt, und Entwürfe zeigen.
- Aussehen: Papiergrund, schwarze Tinte, Buchschrift (Source Serif 4), Zahlen in IBM Plex Mono, Rot als einzige Farbe der Oberfläche. Die Welt selbst ist eine bunte Pixelkarte. Kontrolle immer gestrichelt.

## Aufbau

| Datei | Aufgabe |
| --- | --- |
| `src/welt.js` | Simulationskern. Kein DOM. Läuft im Browser und in Node. |
| `src/karte.js` | Zeichnung: Pixel-Weltkarte, Dorf aus der Nähe mit einzelnen Menschen |
| `src/app.js` | Oberfläche: Lagebericht, Zeitalter, Chronik, Versuch |
| `tools/test.js` | Selbsttest, muss immer bestehen |
| `tools/lauf.js` | Langlauf ohne Bild |
| `index.html`, `style.css` | Seite, kein Build, keine Abhängigkeiten |

Klassische Skripte mit globalen Namen (`Menschheit`, `MenschheitKarte`, `MenschheitApp`). `index.html` muss direkt öffenbar bleiben. `?welt=123` startet eine bestimmte Welt.

## Regeln für den Kern

1. **Wiederholbarkeit geht vor.** In `welt.js` nie `Math.random`, nie Uhrzeit. Aller Zufall kommt aus `rng` der Welt. Die Karte entsteht nur aus der Startnummer (über `hash`/`vnoise`, ohne `rng`), damit sie beim Laden gleich neu berechnet werden kann.
2. **Alles, was den weiteren Verlauf beeinflusst, gehört in `serialize()`.** Der Zustand steckt in `S`, die veränderlichen Karten-Felder (`ter`, `wood`, `food`, `fert`, `field`) werden als Bytes gespeichert. Ein Abzweig (`fork`) muss identisch weiterlaufen, `tools/test.js` prüft das. Nur aus der Startnummer abgeleitete Felder (Höhe, Temperatur, Erze, Ursprungsgelände) werden nicht gespeichert.
3. **Ändert sich das Speicherformat, `VERSION` in `welt.js` erhöhen** und in `app.js` den Schlüssel `KEY` mitziehen.
4. **Alles kostet.** Jede Erfindung bringt einen Preis oder eine Bedingung mit (Viehzucht bringt Seuchen, Eisen frisst Holz, Schrift braucht große Orte). Sonst wird alles einfach nur besser.
5. **Probleme entstehen aus den Regeln, nicht aus Zufallsereignissen.** Neue Probleme bekommen einen Eintrag in `probleme(s)` mit Titel, Text und Schwere 1 bis 3, damit sie im Lagebericht und auf der Karte erscheinen.
6. **Die Chronik muss lesbar bleiben.** Wiederkehrendes (Hunger, Missernte, Seuche, Überfälle, Frieden) nur über `selten(key, monate)` als wichtig markieren.
7. **Neue Eingriffe** kommen in `eingriff(art, sid, arg)`, schreiben einen Eintrag vom Typ `eingriff` und bekommen einen Knopf im Lagebericht.

## Prüfen

- `node tools/test.js` muss „Alles in Ordnung.“ ausgeben.
- Nach Änderungen an den Regeln: `node tools/lauf.js <n> 1600` für mehrere Startnummern (mindestens 1 bis 6). Welten sollen steigen und fallen, aber nicht reihenweise aussterben. Bei der letzten Abstimmung überlebten 5 von 6 Welten 1.600 Jahre aus eigener Kraft.
- Oberfläche im Browser in Desktop- und Handybreite ansehen. `MenschheitApp.A` ist die Welt in der Konsole.
- Balance-Erfahrungen:
  - Arbeit wird nach Bedarf verteilt, Essen zuerst (`s.ertrag` ist der gelernte Ertrag je Essensarbeiter). Feste Anteile für Holz und Handwerk ließen Städte verhungern.
  - Hunger tötet höchstens etwa 2,5 % im Monat, sonst sterben ganze Welten in einer Missernte.
  - Hungerflucht zu Verwandten hält Völker am Leben. Zu viele Neugründungen bei Flucht ergaben Hunderte Kleinstdörfer.
  - Krieg braucht wachsende Spannung (`S.rel` sinkt bei Knappheit), sonst gibt es Überfälle im Jahrestakt.
  - Erfindungen: Feuer und Werkzeug in den ersten Jahrzehnten, Ackerbau nach etwa 100 bis 300 Jahren, Eisen je nach Welt nach 800 bis 1.600 Jahren oder nie.
- Leistung: 1.600 Jahre ohne Bild dauern 10 bis 25 Sekunden. Teuer sind viele Siedlungen (Kontakte werden paarweise geprüft).

## Veröffentlichen

- Arbeiten auf einem eigenen Branch, dann Pull Request auf `main`. Der Nutzer führt selbst zusammen.
- Pull Requests über die REST-Schnittstelle: `gh api repos/sirseagull69/ursuppe/pulls -f title=… -f head=… -f base=main -F body=@datei`.
- GitHub Pages liefert `main` aus: https://sirseagull69.github.io/ursuppe/ (ist eingeschaltet).

## Stand am 4. Dezember 2026

Fertig: Kern mit einzelnen Menschen, Siedlungen (Lager, Dorf, Stadt), 19 Erfindungen bis Eisen, Hunger, Seuchen, Kälte, Holzmangel, ausgelaugte Böden, Handel, Krieg, Flucht, vergessenes Wissen, Einwanderer nach dem Aussterben. Oberfläche nach den Entwürfen A (Weltkarte mit Lagebericht) und D (Dorf aus der Nähe), dazu Chronik (B) und Versuch gegen Kontrolle (C). Entwürfe: Design-Canvas „Ursuppe Menschheit – Entwürfe“.

## Nächste Schritte (Vorschlag, mit Nils abstimmen)

1. **Spätere Zeitalter:** Mühlen, Buchdruck, Dampf, Strom, jeweils mit eigenen Problemen (Kohle, Dreck, Städte wachsen).
2. **Schalter für Regeln:** Seuchen, Krieg, Jahreszeiten, Erfindungen einzeln abschaltbar, damit Versuche sauber sind.
3. **Versuchsreihe:** denselben Eingriff in mehreren Welten im Hintergrund prüfen.
4. **Mehr Eingriffe:** Erz zeigen, Frieden stiften, Krankheit schicken, Boote schenken.
5. **Dorfansicht vertiefen:** Lebensläufe, Stammbäume, berühmte Erfinder in der Chronik verlinken.
