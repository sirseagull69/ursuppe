# Ursuppe

Ein Labor für künstliches Leben. Kleine Pixelwesen mit eigenem neuronalen Netz leben in einer Welt, fressen, vermehren sich, mutieren und sterben. Niemand bewertet sie: Wer überlebt und Nachwuchs bekommt, gibt seine Gene weiter. Was dabei entsteht, soll hier untersucht werden.

## Starten

- **Im Browser:** `index.html` öffnen. Kein Build, keine Abhängigkeiten.
- **Ohne Bild (schnell):** `node tools/run.js --tage 150 --ab 30 --wiederholungen 5 --set regrow=0.5`
- **Selbsttest:** `node tools/test.js`

## Was das Labor kann

- **Wiederholbar:** Jede Welt hat eine Startnummer. Gleiche Startnummer und gleiche Bedingungen ergeben exakt denselben Verlauf.
- **Kontrollwelt:** Eine Welt lässt sich jederzeit abzweigen. Beide Kopien laufen identisch weiter, bis im Versuch eine Bedingung geändert wird.
- **Versuchsbedingungen:** Beerenwachstum, Mutationen, Energieverbrauch, dazu Schalter für Angriffe, zwei Eltern, Lernen, Jahreszeiten, Wetter und Katastrophen.
- **Proben einfrieren:** Ein Stand der Welt wird festgehalten und kann später wieder geladen werden.
- **Messdaten:** Bevölkerung, Arten, Geburten, Todesursachen, Durchschnittsgene und Können werden laufend aufgezeichnet und lassen sich als CSV kopieren.
- **Testkammer:** Drei genormte Prüfungen für ein einzelnes Wesen: Futtersuche (10 Beeren in fester Zeit), Flucht vor einem Prüf-Jäger, Beeren hinter einem Hindernis. Die Welt prüft regelmäßig eine Stichprobe, so lässt sich Können über Generationen vergleichen.
- **Versuchsreihe:** Die jetzigen Versuchsbedingungen werden mit mehreren frischen Welten im Hintergrund gegen die Standardbedingungen geprüft, mit Urteil je Messgröße.
- **Zurückspulen:** Alle 20 Tage merkt sich das Labor einen Stand, die letzten acht lassen sich wieder laden.
- **Artenband:** Jedes Wesen als Strich nach Farbe, Lücken trennen Arten.
- **Akten:** Markierte Wesen und ihre Nachfahren werden verfolgt, mit Geburten und Lebenden je Generation.
- **Versuche ohne Bild:** `tools/run.js` lässt Versuch und Kontrolle mit mehreren Startnummern durchlaufen und vergleicht die Ergebnisse.
- **Laborbuch:** Jeder Versuch hat Titel und Vermutung, die Welt ist Abbildung 1, daneben stehen Kurve, Ergebnistabelle und Protokoll. Eine Anleitung in der Oberfläche erklärt den Ablauf.
- **Zwei Ansichten:** Die Labor-Ansicht zeichnet Wesen als Kreise in Artfarbe mit Blickrichtung, Sichtfeld, Spuren und Höhenlinien. Die Pixel-Ansicht zeigt dieselbe Welt als Pixelwelt.
- **Konsole:** Im Browser ist `UrsuppeLab.A` die Versuchswelt und `UrsuppeLab.B` die Kontrolle.

## Die Wesen

- **Gehirn:** 22 Sinne, 2 bis 12 Zwischenzellen, 7 Ausgänge (Drehen, Laufen, Beißen, Merken, Paaren, Rufen, Tragen). Die Liste der Sinne steht in `src/sim.js` unter `IN`.
- **Vererbte Gene:** Größe, Tempo, Sicht, Lebensdauer, Lernfähigkeit, Fleischanteil, Farbe, Gehirngröße und alle Verbindungen im Gehirn.
- **Kosten:** Größe, Tempo, Sicht, Gehirnzellen, Lernfähigkeit und Rufen verbrauchen Energie. Lange Lebensdauer heißt spätere Reife und seltener Nachwuchs.
- **Zwei Eltern:** Beide müssen wollen, reif und satt genug sein und zur selben Art gehören. Jedes Gen und jede Gehirnzelle kommt von Mutter oder Vater. Findet ein Wesen lange keinen Partner, bekommt es notfalls allein Nachwuchs.
- **Arten:** Zwei Wesen mit genetischem Abstand ab 1 (Farbe, Größe, Fleischanteil, Lebensdauer) können sich nicht paaren.
- **Verwandte und Rufe:** Wesen spüren, ob das nächste Wesen ihnen ähnelt oder verwandt ist, und hören hohe und tiefe Rufe anderer.
- **Tragen:** Wesen können eine Beere aufheben statt sie zu fressen und woanders ablegen. Abgelegte Beeren bleiben einige Tage liegen. Damit sind Vorräte und Füttern möglich, ob sie entstehen, entscheidet die Evolution.
- **Lernen:** Nach guten Erfahrungen (Futter, Paarung) wird verstärkt, was gerade im Gehirn aktiv war, nach schlechten (Biss) abgeschwächt. Gelerntes wird nicht vererbt, die Lernfähigkeit schon.
- **Start:** vier Gründersippen, wahlweise mit einem kleinen Urinstinkt oder mit reinem Zufall.

## Die Umwelt

- **Jahreszeiten:** Ein Jahr dauert 16 Tage. Im Winter wachsen Beeren langsamer und das Leben kostet mehr Energie.
- **Wetter:** Regen, Dürre und Kälte kommen und gehen.
- **Katastrophen:** Feuer, Seuche (trifft einander ähnliche Wesen), Kälteeinbruch, lange Dürre und Meteor, zufällig oder per Knopf.
- **Inseln:** Meeresarme teilen die Welt in drei Teile, die Wesen können nicht schwimmen. Alle 40 bis 80 Tage sinkt das Meer für einige Tage und Landbrücken verbinden die Inseln. So können getrennte Arten entstehen und wieder aufeinandertreffen.

## Aufbau

| Datei | Aufgabe |
| --- | --- |
| `src/sim.js` | Simulationskern, ohne Anzeige, läuft im Browser und in Node |
| `src/view.js` | Anzeige einer Welt mit Zoom und Kamera: Labor-Ansicht (Vektor) und Pixel-Ansicht |
| `src/lab.js` | Labor-Oberfläche |
| `src/worker.js` | Versuchsreihe im Hintergrund |
| `tools/run.js` | Versuche ohne Bild |
| `tools/test.js` | Prüft Wiederholbarkeit, Abzweigen, Testkammer und Bewohnbarkeit |

## Laborbuch

Beobachtungen, offene Fragen und Ideen für Versuche stehen in `NOTIZEN.md`.

## Geplant

1. Nester und feste Reviere
2. Größere Welt mit Kamera über mehrere Bildschirme
3. Gezeichneter Stammbaum zu einer Akte
4. Dauerlauf als Desktop-App, mehrere Welten parallel
