# Ursuppe · Menschheit

Eine wachsende Zivilisation als Labor. Auf einer Insel leben am Anfang drei oder vier Sippen von Jägern und Sammlern. Jeder Mensch wird einzeln gerechnet: Er arbeitet, isst, lernt, bekommt Kinder, wird krank und stirbt. Aus den Sippen werden Dörfer und Städte, aus Zufallsfunden bei der Arbeit Erfindungen. Hunger, Seuchen, Holzmangel, Kälte und Krieg entstehen von selbst aus den Regeln. Du kannst zuschauen, eingreifen und mit einer Kontrollwelt prüfen, was dein Eingriff verändert.

Öffnen: `index.html` direkt im Browser, oder über GitHub Pages: https://sirseagull69.github.io/ursuppe/
Mit `?welt=123` am Ende der Adresse startet eine bestimmte Welt. Gleiche Nummer, gleiche Geschichte, solange niemand eingreift.

Das frühere Evolutions-Labor (Wesen mit kleinen Gehirnen) liegt unverändert in `evolution/`.

## Was es gibt

**Welt.** Pixelkarte der Insel mit Wiesen, Wäldern, Steppe, Hügeln, Gebirge, Flüssen und Erzen. Felder, Häuser, Stadtmauern und Handelswege erscheinen, wo die Menschen sie anlegen. Abgeholzter Wald wird sichtbar zu Wiese und wächst langsam nach. Rote gestrichelte Ringe markieren akute Probleme.

**Lagebericht.** Ein Ort antippen: Volk, Menschen, Probleme mit Schwere, woran gearbeitet wird, Vorräte, was die Menschen dort können. Dazu die Eingriffe.

**Dorf aus der Nähe.** Ort zweimal antippen oder „Ins Dorf schauen“: jeder Mensch als kleine Figur, die zur Arbeit geht (Feld, Wald, Erz, Baustelle) und zurück. Einen Menschen antippen: Name, Alter, Familie, was er kann, wie satt und gesund er ist, und ein Gedanke, der aus seiner Lage kommt.

**Zeitalter.** Leiste von Feuer bis Strom. Für jedes Volk steht dort, wie weit es ist. Mühlen, Dampf und Strom sind noch nicht gebaut und grau.

**Chronik.** Die Geschichte der Welt in Einträgen, die aktuelle Krise oben, daneben die Bevölkerung je Volk und was die Welt weiß oder vergessen hat.

**Versuch.** „Versuch starten“ zweigt eine exakte Kopie der Welt ab. Eingriffe wirken danach nur in der Versuchswelt. Der Reiter „Versuch“ zeigt beide Welten nebeneinander, wann was erfunden wurde und einen Zwischenstand in Worten.

## Die Regeln der Welt

- **Ein Schritt ist ein Monat.** Jahreszeiten bestimmen, wie viel wildes Essen nachwächst und wann geerntet wird (September). Jedes Jahr wird das Wetter neu gewürfelt, manchmal gibt es eine Dürre.
- **Arbeit.** Erwachsene werden je Monat verteilt: erst so viele aufs Essen, wie nach dem bisherigen Ertrag nötig sind, dann Holz, Bauen, Töpfern, Bergbau, Schmieden. Kinder spielen und lernen, Alte erzählen.
- **Essen.** Sammeln und Jagen leert die Felder der Umgebung, sie wachsen nach. Mit Ackerbau gibt es Felder, die den Boden auslaugen und brachliegen müssen. Vorräte verderben, mit Töpferei langsamer.
- **Holz.** Für Feuer im Winter, Häuser und später Öfen. Holzfällen frisst den Wald, er wächst nur langsam nach.
- **Krankheit.** Seuchen brechen in dichten Siedlungen aus, besonders ohne Brunnen und mit Vieh. Händler tragen sie weiter. Wer überlebt, ist eine Weile geschützt.
- **Kinder und Tod.** Paare bekommen Kinder, wenn genug Essen da ist und es nicht zu eng ist. Säuglinge und Alte sterben leichter, Hunger und Kälte töten.
- **Erfindungen.** Wer bei passender Arbeit ist, das nötige Vorwissen hat und die Gegend die Rohstoffe hergibt, kann etwas entdecken. Kinder lernen von den Eltern, alle ein wenig von allen, Handel trägt Wissen zu anderen Orten. Stirbt der Letzte, der etwas kann, ist es vergessen. Mit Schrift geht nichts mehr verloren.
- **Siedlungen.** Sippen ziehen weiter, wenn die Gegend leer gegessen ist. Mit Ackerbau werden sie sesshaft. Große Dörfer werden zu Städten (mit Bronze, Schrift oder Mauerwerk). Zu große Orte spalten sich, bei Hunger fliehen Familien zu Verwandten oder suchen neues Land.
- **Völker.** Orte desselben Volks handeln. Bei verschiedenen Völkern wächst bei Knappheit die Spannung, bis es Überfälle gibt. Handel baut die Spannung wieder ab. Mit Booten reichen Kontakte übers Wasser, mit dem Rad weiter übers Land.
- **Stirbt die Menschheit ganz aus,** landen nach zehn Jahren Fremde mit Booten an.

### Erfindungen

Feuer, Steinwerkzeug, Speer, Kleidung aus Fell, Hütten, Ackerbau, Töpferei, Viehzucht, Brunnen, Kupfer, Bronze, Rad, Schrift, Pflug, Heilkräuter, Eisen, Mauerwerk, Bewässerung, Boote. Jede hat einen Preis oder eine Bedingung: Viehzucht bringt Seuchen, Eisen braucht viel Holz, Schrift braucht große Orte, Kupfer und Eisen brauchen Erz in der Nähe oder Handel.

### Eingriffe

Regen schicken, Seuche heilen, Wald nachwachsen lassen, Wissen schenken.

## Aufbau

| Datei | Aufgabe |
| --- | --- |
| `src/welt.js` | Simulationskern. Kein DOM, läuft im Browser und in Node. |
| `src/karte.js` | Zeichnung: Pixel-Weltkarte und Dorfansicht |
| `src/app.js` | Oberfläche: Lagebericht, Zeitalter, Chronik, Versuch |
| `tools/test.js` | Selbsttest (`node tools/test.js`) |
| `tools/lauf.js` | Langlauf ohne Bild (`node tools/lauf.js 3 1500`) |
| `evolution/` | das frühere Evolutions-Labor |

Kein Framework, kein Build. Gespeichert wird im Browser, alte Stände anderer Versionen werden abgelehnt.
