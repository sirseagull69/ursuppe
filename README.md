# Ursuppe

Ein Labor für künstliches Leben. Kleine Pixelwesen mit eigenem neuronalen Netz leben in einer Welt, fressen, vermehren sich, mutieren und sterben. Niemand bewertet sie: Wer überlebt und Nachwuchs bekommt, gibt seine Gene weiter. Was dabei entsteht, soll hier untersucht werden.

## Starten

- **Im Browser:** `index.html` öffnen. Kein Build, keine Abhängigkeiten.
- **Ohne Bild (schnell):** `node tools/run.js --tage 150 --ab 30 --wiederholungen 5 --set regrow=0.5`
- **Selbsttest:** `node tools/test.js`

## Was das Labor kann

- **Wiederholbar:** Jede Welt hat eine Startnummer. Gleiche Startnummer und gleiche Bedingungen ergeben exakt denselben Verlauf.
- **Kontrollwelt:** Eine Welt lässt sich jederzeit abzweigen. Beide Kopien laufen identisch weiter, bis im Versuch eine Bedingung geändert wird.
- **Proben einfrieren:** Ein Stand der Welt wird festgehalten und kann später wieder geladen werden.
- **Messdaten:** Bevölkerung, Geburten, Todesursachen und Durchschnittsgene werden laufend aufgezeichnet und lassen sich als CSV kopieren.
- **Versuche ohne Bild:** `tools/run.js` lässt Versuch und Kontrolle mit mehreren Startnummern durchlaufen und vergleicht die Ergebnisse.

## Die Wesen

- **Gehirn:** 15 Sinne (Beere, Fleisch, nächstes Wesen, Energie, Hindernis, Gedächtnis), 2 bis 12 Zwischenzellen, 4 Ausgänge (Drehen, Laufen, Beißen, Merken).
- **Vererbte Gene:** Größe, Tempo, Sicht, Lebensdauer, Fleischanteil, Farbe, Gehirngröße und alle Verbindungen im Gehirn.
- **Kosten:** Größe, Tempo, Sicht und Gehirnzellen verbrauchen Energie. Lange Lebensdauer heißt spätere Reife und seltener Nachwuchs.
- **Start:** wahlweise mit einem kleinen Urinstinkt (zur Beere drehen, am Wasser abdrehen) oder mit reinem Zufall.

## Aufbau

| Datei | Aufgabe |
| --- | --- |
| `src/sim.js` | Simulationskern, ohne Anzeige, läuft im Browser und in Node |
| `src/view.js` | Pixel-Anzeige einer Welt |
| `src/lab.js` | Labor-Oberfläche |
| `tools/run.js` | Versuche ohne Bild |
| `tools/test.js` | Prüft Wiederholbarkeit und Abzweigen |

## Geplant

1. Zwei Eltern und Partnerwahl
2. Verwandte erkennen und Rufe
3. Lernen im eigenen Leben
4. Jahreszeiten, Wetter und Katastrophen
5. Testkammer für einzelne Wesen
6. Akten und Stammbaum für markierte Linien
7. Dauerlauf als Desktop-App, mehrere Welten parallel
