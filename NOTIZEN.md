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

## Ideen für nächste Versuche

1. Lernen abschalten mit 8 Welten über 240 Tage: Wird der Unterschied bei der Futtersuche deutlich?
2. Testkammer zusätzlich mit gelernten Verbindungen prüfen und beide Werte vergleichen.
3. `--set sex=false`: Kommen die Jäger zurück, wenn ein Elternteil reicht?
4. `--set seasons=false`: Sinkt die Lernfähigkeit ohne Jahreszeiten?
5. Inseln an und aus als Versuchsreihe: Wie viele Arten mehr sind es wirklich?
6. Messgröße „Beeren getragen" beobachten: Entsteht irgendwann ein Vorrat vor dem Winter?
