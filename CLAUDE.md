# Ursuppe – Arbeitsanweisung für Claude

Ursuppe ist ein Labor für künstliches Leben. Der Nutzer (Nils) will damit ernsthaft forschen: Vermutung aufstellen, Kontrollwelt, Wiederholung, Auswertung. Die Welt soll komplex sein, keine vereinfachte Spielzeugwelt. Lies zuerst `README.md` (was es gibt) und `NOTIZEN.md` (Beobachtungen und offene Fragen).

## Umgang

- Sprache: Deutsch, locker und kurz. Alle Texte in der Oberfläche, Kommentare im Code und Commit-Nachrichten sind deutsch.
- Entscheide selbst und baue, statt viele Rückfragen zu stellen. Frage nur, wenn ein Fehlgriff teuer wäre.
- Sag ehrlich, was geprüft ist und was nicht, und was nicht so lief wie erhofft.
- Aussehen: Laborbuch (papierweiß, schwarze Tinte, Buchschrift, Rot als einzige Farbe, Kontrolle gestrichelt). Es soll nicht nach Spiel aussehen. Die Pixel-Ansicht bleibt nur als Umschalter.

## Aufbau

| Datei | Aufgabe |
| --- | --- |
| `src/sim.js` | Simulationskern. Kein DOM. Läuft im Browser und in Node. |
| `src/view.js` | Anzeige einer Welt: Zeichnung (Vektor) und Pixel, Zoom, Kamera |
| `src/lab.js` | Oberfläche: Kontrollwelt, Proben, Auswertung, Akten, Versuchsreihe |
| `src/worker.js` | Versuchsreihe im Hintergrund |
| `tools/test.js` | Selbsttest, muss immer bestehen |
| `tools/run.js` | Versuch gegen Kontrolle ohne Bild, mehrere Startnummern |
| `index.html`, `style.css` | Seite, kein Build, keine Abhängigkeiten |

Kein Framework, kein Build-Schritt, klassische Skripte mit globalen Namen (`Ursuppe`, `UrsuppeView`, `UrsuppeLab`). So bleibt `index.html` direkt öffnbar.

## Regeln für den Kern

1. **Wiederholbarkeit geht vor.** In `sim.js` nie `Math.random`, nie Uhrzeit. Aller Zufall kommt aus dem Zufallsgenerator der Welt (`rng`, `rnd`, `gauss`, `pick`). Gleiche Startnummer und gleiche Bedingungen müssen exakt denselben Verlauf geben.
2. **Alles, was den weiteren Verlauf beeinflusst, gehört in `serialize()`** und wird beim Laden wiederhergestellt. Ein Abzweig (`fork`) muss identisch weiterlaufen. `tools/test.js` prüft das.
3. **Ändert sich das Gehirn (Zahl der Sinne `NI` oder Ausgänge `NO`) oder das Speicherformat, die Versionsnummer in `serialize()` und beim Laden erhöhen** und in `lab.js` die Schlüssel `KEY` und `PKEY` mitziehen. Alte Stände werden dann sauber abgelehnt.
4. **Jede neue Ebene der Welt ist über `cfg` abschaltbar** und bekommt einen Schalter unter „Bedingungen“, damit man ihre Wirkung im Versuch prüfen kann.
5. **Alles kostet.** Jede neue Fähigkeit oder Eigenschaft der Wesen braucht einen Preis (Energie, Zeit, Reife), sonst wird jeder einfach in allem besser.
6. **Neue Messgrößen** kommen als Spalte ans Ende von `COLS` und in `sample()`. Die Oberfläche sucht Spalten über den Namen.
7. Die Sinne stehen in `IN`, die Ausgänge in `OUT`, in genau der Reihenfolge der Gehirn-Eingänge. Index 15 ist der feste Eingang 1 (Bias) mit leerem Namen.

## Prüfen

- `node tools/test.js` muss „Alles in Ordnung.“ ausgeben.
- Nach Änderungen an den Regeln der Welt einen Langlauf ohne Bild über mehrere Startnummern machen (mindestens 200 Tage) und prüfen, dass die Welt bewohnt bleibt, Generationen durchlaufen und nicht ständig Zuwanderer nötig sind. Ein Skript dafür steht in den Notizen unten.
- Oberfläche im Browser in Desktop- und Handybreite ansehen. `UrsuppeLab.A` ist die Versuchswelt für die Konsole.
- Balance-Erfahrungen: Winter und Dürre dürfen die Bevölkerung nicht unter etwa 20 drücken, sonst ersetzen Zuwanderer die Linien und die Evolution fängt immer wieder von vorn an.
- Pflanzen: Kahlfraß (`hp-=.06`), Erholung (`.04*f`) und Wuchs (Faktor `2.2` in `growRate`) halten Pflanzen und Wesen im Gleichgewicht. Stärkerer Kahlfraß ließ die Pflanzen und danach die Wesen zusammenbrechen.
- Felder, die beim Laden neu berechnet werden (Wasserabstand, Lebensräume), dürfen nur von der Karte abhängen. Ein Überlauf beim Ausfüllen hatte schon einmal dazu geführt, dass ein Abzweig anders weiterlief.

Langlauf-Skript (als Datei speichern und mit `node` starten):

```js
const U=require('./src/sim.js');
for(const seed of [1,2,3]){const w=U.createWorld({seed});
  for(let d=40;d<=240;d+=40){while(w.stats().day<d)w.step(1/30);const s=w.stats();
    console.log(seed,'Tag',d,'n',s.n,'arten',s.arten,'gen',s.maxGen,'jäger',s.carn,'größe',s.avg.size.toFixed(2),'lern',s.avg.lern.toFixed(2))}}
```

## Veröffentlichen

- Arbeiten auf einem eigenen Branch, dann Pull Request auf `main`. Der Nutzer führt selbst zusammen.
- Pull Requests über die REST-Schnittstelle anlegen: `gh api repos/sirseagull69/ursuppe/pulls -f title=… -f head=… -f base=main -F body=@datei`.
- GitHub Pages soll `main` ausliefern (Adresse `https://sirseagull69.github.io/ursuppe/`). Einschalten und Zusammenführen kann nur der Nutzer.

## Stand am 4. Dezember 2026

Fertig: Etappe 1 und 2 (Lebensräume, Temperatur, Durst, evolvierende Pflanzen mit Gift und Farbe, größere Welt), wiederholbarer Kern, zwei Eltern mit Artgrenzen, Lernen im Leben, Rufe, Tragen, Jahreszeiten, Wetter, Katastrophen, drei Inseln mit Landbrücken, Testkammer (Futtersuche, Flucht, Hindernis), Akten, Versuchsreihe, Zurückspulen, Laborbuch-Oberfläche mit Titel und Vermutung je Versuch.

Offene Rätsel (siehe `NOTIZEN.md`): Futtersuche in der Testkammer wird über Generationen schlechter. Seit zwei Eltern entstehen kaum noch Jäger. Die Hindernis-Prüfung besteht fast niemand.

## Nächster Auftrag: die Welt komplex machen

Reihenfolge und Entwurf sind mit dem Nutzer abgestimmt. Ebene für Ebene einbauen, jede einzeln abschaltbar, nach jeder Ebene Langlauf und Selbsttest.

### Etappe 1: echte Umwelt (erledigt)

- **Größere Welt:** `W`×`H` von 256×160 auf etwa 384×240, Obergrenze der Wesen entsprechend höher. Die Anzeige rechnet schon in Weltkoordinaten, die Testkammer nutzt die Mitte der Welt.
- **Lebensräume:** aus Höhe, Temperatur (Nord-Süd-Gefälle plus Rauschen, verschoben durch die Jahreszeit) und Feuchte je Feld einen Lebensraum bestimmen: Wiese, Wald, Sumpf, Wüste, Fels. Wirkung: Laufkosten (Sumpf und Fels teuer), Sichtweite (Wald kurz), Pflanzenwuchs.
- **Temperatur:** neues Gen „Wärmevorliebe“ (0 bis 1). Abweichung zwischen Vorliebe und Temperatur des Felds kostet Energie. So entstehen Kälte- und Wärmearten.
- **Wasser:** Durst steigt mit der Zeit, in Hitze und Wüste schneller. Trinken am Ufer. Voller Durst kostet Energie. Dafür ein Feld „Abstand zum Wasser“ vorab berechnen und beim Öffnen und Schließen der Landbrücken neu.
- **Neue Sinne:** Wasser voraus, Wasser seitlich, Wasser nah, Durst, Unbehagen durch Temperatur.

### Etappe 2: Pflanzen, die mitspielen (erledigt)

- Die festen Büsche werden zu Pflanzen mit eigenen Genen: Wärme- und Feuchtevorliebe, Wuchstempo, Samenweite, Nährwert, Gift (0 bis 1) und Farbe (0 bis 1).
- Pflanzen säen sich in der Nähe aus (mit Mutation), sterben an Alter, falschem Klima oder Kahlfraß. Ein Belegungsraster begrenzt die Dichte. Pflanzen nur etwa zweimal pro Sekunde rechnen.
- Gift kostet Wuchstempo. Giftige Beeren schaden dem Fresser, gemildert durch ein neues Gen „Entgiftung“, das Energie kostet.
- **Die Wesen sehen nur die Farbe, nicht das Gift** (neuer Sinn „Beerenfarbe“). Sie müssen den Zusammenhang lernen oder erben. Dadurch kann Nachahmung entstehen: harmlose Pflanzen mit Warnfarbe.
- Neue Messgrößen: Zahl der Pflanzen, mittleres Gift, mittlere Entgiftung, mittlere Wärmevorliebe.

### Etappe 3: Körper statt Zahlenwerte

Bauplan aus Teilen (Beine, Maul, Panzer, Sinnesorgane), die Evolution hinzufügen und verlieren kann. Mehrere Nährstoffe und Fettreserven. Junge brauchen je nach Art Brutpflege.

### Etappe 4: Gehirne ohne feste Form

Statt einer Schicht mit höchstens 12 Zellen beliebige Verbindungen und Zellen, die durch Mutation dazukommen. Gedächtnis für Orte und einzelne Wesen.

### Etappe 5: ganzes Ökosystem

Aasfresser, Parasiten und Krankheiten mit eigener Evolution. Bodenfruchtbarkeit: Tote düngen, Überweidung zerstört.

### Danach

Dauerlauf als Programm auf dem PC, das alle Prozessorkerne nutzt und tagelang rechnet. Der Kern läuft schon in Node, `tools/run.js` ist der Ansatz dafür.
