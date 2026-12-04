# Laborbuch

Beobachtungen und offene Fragen. Alles hier stammt aus wenigen Läufen und ist als Vermutung zu lesen, nicht als Ergebnis.

## Beobachtungen vom 3. Dezember 2026

**Futtersuche in der Testkammer wird über die Generationen schlechter.**
In einem Lauf (Startnummer 3, noch ohne Inseln) fanden die Wesen an Tag 2 zwischen 5 und 10 von 10 Beeren, an Tag 160 nur noch 0 bis 2,5. Die Welt war trotzdem dauerhaft bewohnt. Mögliche Gründe, noch ungeprüft:
- Die Wesen sparen Energie und bewegen sich weniger, das kostet in einer Prüfung auf Zeit Punkte.
- Sie verlassen sich auf das im Leben Gelernte. Die Testkammer prüft nur die geerbten Verbindungen.
- Ihr Verhalten hängt an Reizen, die es in der leeren Arena nicht gibt, etwa andere Wesen.

**Lernfähigkeit steigt in mehreren Läufen.**
Sie startet im Schnitt bei etwa 0,07 und lag nach 150 bis 240 Tagen oft zwischen 0,2 und 0,3, obwohl sie Energie kostet.

**Lernen abschalten: kein klarer Unterschied.**
Versuch `--set learn=false`, 4 Welten (Startnummern 31 bis 34), Änderung ab Tag 10, Messung an Tag 120:

| Messgröße | ohne Lernen | Kontrolle |
| --- | --- | --- |
| Wesen | 63 (31 bis 80) | 67 (45 bis 105) |
| Futtersuche | 1,63 (0,75 bis 2,50) | 0,94 (0,25 bis 2,00) |
| Ø Tempo | 0,99 (0,82 bis 1,13) | 0,82 (0,56 bis 1,20) |
| Ø Gehirnzellen | 6,75 (5,23 bis 8,38) | 5,97 (4,63 bis 7,82) |

Die Spannen überschneiden sich überall. Vier Welten reichen nicht, um etwas zu sagen. Die Richtung bei der Futtersuche passt aber zur zweiten Vermutung oben.

**Halbiertes Beerenwachstum senkt die Bevölkerung deutlich.**
In zwei kleinen Versuchsreihen (je 3 Welten, 60 Tage) lebten im Versuch grob halb so viele Wesen wie in der Kontrolle. Das war zu erwarten und zeigt vor allem, dass die Versuchsreihe funktioniert.

**Inseln bringen mehr Arten.**
Mit Inseln lebten zeitweise 4 bis 6 Arten nebeneinander, ohne Inseln meist 1 bis 3. Nicht als sauberer Versuch geprüft.

**Jäger entstehen mit zwei Eltern kaum noch.**
In der ersten Version (ein Elternteil, keine Jahreszeiten) tauchten nach etwa 30 simulierten Minuten Fleischfresser auf. In den Läufen seit der Umstellung blieb der Fleischanteil niedrig.

**Die Hindernis-Prüfung hat noch kein Wesen bestanden.**

## Beobachtungen vom 4. Dezember 2026 (nach Etappe 1 und 2)

**Wettrüsten zwischen Pflanzen und Wesen.**
Ohne dass es programmiert ist, wurden die Pflanzen in den ersten Läufen giftiger (mittleres Gift von etwa 0,2 auf 0,45) und die Wesen entwickelten Entgiftung (von etwa 0,07 auf 0,8 bis 0,95). Das war vor der Feinabstimmung, als Kahlfraß Pflanzen noch schneller tötete. Nach der Abstimmung ist es milder: Gift meist 0,1 bis 0,3, Entgiftung in einzelnen Welten bis 0,77.

**Versuch 1: Pflanzen-Evolution abschalten.**
`--set pflanzen=false`, 3 Welten (Startnummern 41 bis 43), Änderung ab Tag 15, Messung an Tag 100. Ohne Evolution sind die Pflanzen feste Büsche ohne Gift.

| Messgröße | ohne Pflanzen-Evolution | Kontrolle | Urteil |
| --- | --- | --- | --- |
| Wesen | 223 (120 bis 302) | 63 (40 bis 79) | deutlich |
| Arten | 7,0 (6 bis 8) | 3,3 (2 bis 4) | deutlich |
| Ø Sicht | 0,69 (0,58 bis 0,81) | 1,08 (0,93 bis 1,27) | deutlich |
| Ø Tempo | 0,90 (0,88 bis 0,92) | 1,01 (0,87 bis 1,20) | Tendenz |
| Ø Gehirnzellen | 5,4 (3,9 bis 6,4) | 6,4 (6,1 bis 6,9) | Tendenz |

Vermutung dazu: Lebende Pflanzen wandern, sterben und tauchen anderswo neu auf. Futter ist dann verstreut und schwer vorherzusagen, und gute Augen und größere Gehirne lohnen sich. Feste Büsche ernähren mehr Wesen und erlauben mehr Arten nebeneinander, vermutlich weil jede Art ihr festes Revier behält. Drei Welten sind wenig, die Unterschiede bei Wesen, Arten und Sicht überschneiden sich aber in keiner Welt.

**Wärmearten.**
Die Wärmevorliebe driftet je Welt in verschiedene Richtungen (zwischen 0,05 und 0,59 im Mittel). Ob sich innerhalb einer Welt Kälte- und Wärmearten trennen, ist noch nicht ausgewertet.

**Jäger bleiben selten.**
Auch mit der neuen Umwelt tauchten Jäger nur einmal auf (4 Stück an Tag 240 in einer Welt).

## Ideen für nächste Versuche

1. Lernen abschalten mit 8 Welten über 240 Tage: Wird der Unterschied bei der Futtersuche deutlich?
2. Testkammer zusätzlich mit gelernten Verbindungen prüfen und beide Werte vergleichen.
3. `--set sex=false`: Kommen die Jäger zurück, wenn ein Elternteil reicht?
4. `--set seasons=false`: Sinkt die Lernfähigkeit ohne Jahreszeiten?
5. Inseln an und aus als Versuchsreihe: Wie viele Arten mehr sind es wirklich?
6. Messgröße „Beeren getragen" beobachten: Entsteht irgendwann ein Vorrat vor dem Winter?
7. Warnfarbe: Hängt in einer Welt die Beerenfarbe mit dem Gift zusammen? Und meiden die Wesen dann diese Farbe?
8. Versuch 1 mit 8 Welten und 240 Tagen wiederholen, und einzeln `klima=false` und `wasser=false` prüfen.
9. Trennen sich in einer Welt Kälte- und Wärmearten, etwa im Norden und Süden?
