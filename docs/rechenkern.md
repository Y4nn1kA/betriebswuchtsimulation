# Rechenkern: Festlegungen

## Einheiten
Längen mm, Unwucht g·mm, Massen am Rotor g, Schwinggeschwindigkeit als Effektivwert des
1×-Anteils in mm/s, Drehzahl 1/min.

## Winkel
Loch 1 bei 0° an der Bezugsmarke, Löcher im Abstand 30°, gezählt gegen den Drehsinn.
Phase nacheilend: Winkel vom Durchgang der Bezugsmarke am Sensor bis zum Höchstwert der
Schwingung, ebenfalls gegen den Drehsinn. Damit sind Massenwinkel und Phase in derselben
Richtung gezählt und es gilt A = α·U ohne Spiegelung. Rechnerisch: A = conj(H)·U, H ist die
Übertragung im üblichen e^{iΩt}-Ansatz. Da die Geschwindigkeit dem Weg um 90° vorauseilt,
liegt der Zeiger einer Unwucht bei Loch 1 unterhalb der Resonanz bei etwa 270°.

## Modell
Starrer Rotor (Welle Ø 50 mm, 720 mm lang, Scheiben 25 mm dick) auf zwei Lagern im Abstand
600 mm, je 1·10⁷ N/m und 2000 N·s/m. Zwei Freiheitsgrade (Verschiebung, Kippung), Kreiselwirkung
für Gleichlauf über Jt − Jp. Obergrenze der Drehzahl: 50 % der niedrigsten Resonanz
(Starrkörperformen und Wellenbiegung nach Dunkerley, in Reihe mit den Lagern), höchstens 6000 1/min.

## Grenzen der Bedienung
Durchmesser 100 bis 300 mm (10-mm-Schritte), Scheibenmitte 80 bis 520 mm (10-mm-Schritte),
Nachbarscheiben ≥ 70 mm, äußerste Scheiben ≥ 200 mm auseinander (gute Kondition, < 10 im Raster).
Lochkreisradius = D/2 − 20 mm.

## Toleranz und Urteil
U_per = 1000·G·m/Ω, aufgeteilt auf die Lagerebenen nach der Lage des Schwerpunkts
(Grenzen 0,3 und 0,7). Urteil: geschätzte Restunwucht der Ausgleichsebenen (aus Messung und
gemessenen Einflusskoeffizienten) nach dem Hebelgesetz in die Lagerebenen übertragen und dort
mit U_per,A und U_per,B verglichen. Für 1, 2 und 3 Ebenen eindeutig.
Urteil im Urlauf („Wuchten nötig“ oder „läuft schon ruhig“) genauso, aber mit den Koeffizienten
aus dem Modell, weil es noch keine Probeläufe gibt. Angezeigt wird das Urteil als zwei Balken:
Restunwucht Lager A und B gegen ihre Grenze.
Zielkreis je Sensor (Entscheidung Yannik 2026-12-14: innen bedeutet immer „erreicht“): Radien r_s
mit Σ_s |Γ_ts|·r_s ≤ U_per,t für beide Lagerebenen, mit demselben Γ wie im Urteil (im Urlauf aus
dem Modell, danach aus den gemessenen Koeffizienten). Form wie die größte Schwingung, die eine
zulässige Restunwucht am Sensor erzeugen kann, verkleinert um c ≤ 1 (im Raster 0,85 bis 1). Der Kreis
ist hinreichend, nicht notwendig: Ein Zeiger knapp außerhalb kann trotzdem „erreicht“ sein.
Untere Drehzahlgrenze: kleinster Zielkreis (Modell) ≥ 0,01 mm/s, damit sich das Ziel vom Rauschen abhebt.
Passt eine Wuchtgüte bei keiner Drehzahl, ist sie nicht wählbar.

## Messkette
Zeitsignal je Lager: 1×-Anteil plus kleine Oberschwingungen (2× 4 %, 3× 2 %), Sensorrauschen
0,002 mm/s je Abtastwert, Streuung von Messung zu Messung 0,3 % und 0,3°, Drehzahl ±0,2 % im
Mittel plus langsame Welle ±0,4 %. Auswertung über 16 ganze Umdrehungen: Das Signal wird zwischen
je zwei Bezugsmarken auf 64 gleiche Winkelschritte umgetastet (Ordnungsanalyse), dann FFT mit
Rechteckfenster. Weil das Fenster genau ganze Umdrehungen umfasst, gibt es bei Ordnung 1 kein
Leck; deshalb kein Hann-Fenster. 1×-Anteil = Energie bei Ordnung 1 / Energie aller Ordnungen > 0
(beide Kanäle zusammen), Grenze 80 %. Genauigkeit: drei Messungen, größte Abweichung vom
Mittelwert ≤ 5 % und ≤ 5°; Abweichungen unter 0,01 mm/s gelten immer als stabil (Untergrenze
für fast null große Zeiger).
Störfälle: Ausrichtfehler (2× = 150 % des 1×-Anteils), lose Lagerung (Oberschwingungen 2× bis 6×,
1×-Anteil schwankt von Messung zu Messung um 20 % und 20°).

## Wuchten
Einflusskoeffizient je Spalte α_j = (A_j − A0)/T_j. Ausgleich aus α·U = −A0: zwei Messstellen und
eine Ebene kleinste Quadrate, zwei Ebenen exakt, drei Ebenen die Lösung mit kleinster Summe der
Massenquadrate in Gramm (gewichtete Minimum-Norm, Gewicht r_j²). Hinweis: Das ist die „kleinste
Gesamtmasse“ im Sinne der Quadratsumme, nicht der einfachen Summe.
Probemasse: Wirkung an mindestens einer Messstelle, deren Änderung |A1 − A0| ≥ 0,01 mm/s ist,
Betrag ≥ 30 % oder Phase ≥ 30°. Vorschlag aus dem Modell: An der Messstelle, an der die Probemasse am stärksten wirkt,
verschiebt sie den Zeiger um den größten Urlaufzeiger (für die 30/30-Regel in jeder Lochlage
genügen 0,66). So bleibt jeder Koeffizient über der Streuung, auch wenn ein Urlaufzeiger fast
null ist (Befund der Szenario-Matrix: sonst Vorhersagefehler bis 8 % des Urlaufs). Sicherheitsgrenze: vorhergesagte Schwingung im Probelauf ≤ 11 mm/s.
Feinkorrektur: ΔU aus den vorhandenen Koeffizienten, neue Sollsumme = gesetzte Summe + ΔU.

## Ausgleichsart Löcher (austauschbarer Baustein `loecher.js`)
Sollunwucht exakt auf die zwei Nachbarlöcher zerlegt (a, b ≥ 0). Massenkasten Reihe 1-2-5,
kleinstes Gewicht ≤ 1/4 U_per je Ebene / Lochkreisradius, größtes so, dass 3 Stück die größte
mögliche Würfelung decken. Setzen: Suche über alle Kombinationen mit ≤ 3 Gewichten je Loch in den
zwei Nachbarlöchern (und den Paaren daneben); erst Ergänzen, reicht das nicht: Scheibe neu belegen.

## Würfeln
Verdeckte Unwucht je Scheibe, so skaliert, dass die Ersatzunwucht in den Lagerebenen das 3- bis
10-fache von U_per ist, Urlauf höchstens 4,5 mm/s, Probemassen passen in den Kasten und bleiben
unter 11 mm/s.
Fall „läuft schon ruhig“ (im Schalter Störfälle, Entscheidung Yannik): 0,2- bis 0,5-fach U_per,
Messsignal ohne Störung; der Ablauf endet nach dem Urlauf mit „läuft ruhig“.
Untergrenze der 80-%-Prüfung: Ist die gesamte Schwingung an beiden Lagern kleiner als 0,01 mm/s
(Effektivwert), gilt die Prüfung als bestanden, weil dann nur noch Rauschen zu sehen ist
(typisch im Kontrolllauf nach gelungenem Ausgleich).

## Phase E (E2): Ausgangsmessung ohne Modellwissen, Würfel nach Rangfolge, Extrafälle
- **Ausgangsmessung** (`fall.js` `ausgangsmessung`, `bereich.js` `bewerteAusgang`): bewertet nur die Messung. Gesamtwert je Lager (Effektivwert über alle Ordnungen, Mittel über drei Messungen), Bereich des stärkeren Lagers (gut ≤ 0,71, zulässig ≤ 1,8, eingeschränkt ≤ 4,5 mm/s). Eingangsprüfung: gleichmäßig (jede Umdrehung höchstens 2 % vom Mittel, aus den Marken-Abständen), wiederholbar (± 5 %, ± 5°), Drehtakt überwiegt (≥ 80 %), Probelauf gefahrlos (größter Pfeil ≤ 2,5 mm/s). Kein Urteil, kein Zielkreis: Beides entsteht erst nach dem letzten Probelauf aus den gemessenen Koeffizienten (`nachProbe`), mit dem möglichen Ausgang „schon im Ziel“.
- **Probemasse** (`wuerfel.js`): Vorschlag verschiebt den Pfeil an der empfindlichsten Messstelle um das 0,75-fache des größten Ausgangspfeils (über 0,67: 30/30 in jeder Lochlage), kleinster Stapel aus dem Kasten darüber. Abgewiesen wird ein Gewicht, wenn der Probelauf im schlimmsten Fall über alle Löcher 4,5 mm/s überschreiten könnte (`probeSicher`, lochunabhängig).
- **Würfel**: zufällige Form der Unwucht je Scheibe, dann so skaliert, dass (1) der Vorschlag sicher und deutlich ist, (2) die Restunwucht in den Lagerebenen 3- bis 30-fach zulässig ist, (3) der größte Pfeil zwischen 0,78 und 2,4 mm/s liegt (nie gut, Raum für den Probelauf) und, wenn möglich, (4) über 1,9 mm/s (eingeschränkt). Obergrenze 30 statt 10: Bei kleiner Wuchtgüte und niedriger Drehzahl wäre sonst die Ausgangsmessung im Bereich gut und die Einstellung nicht wählbar. Seit 16.12. gilt die Obergrenze bezogen auf G 6,3 (`obergrenze(G)` = 30 · max(1, 6,3/G)); der Kasten (`kastenFuer`) und die Grenzen für „Unwucht selbst festlegen“ (`eigene.js`) rechnen mit derselben Obergrenze. Zuerst wird versucht, 2 und 3 an beiden Lagern zu erfüllen (`skalierenBeide`, Rang 3 mit Wunsch, Rang 2 ohne), sonst wie vorher am stärkeren Lager (Rang 1 mit Wunsch, Rang 0 nur Pflicht); `wuerfeln` nimmt die erste Form mit Rang 3, sonst die beste. `grundNichtWaehlbar` prüft weiter nur die Pflicht am stärkeren Lager. Die Unwucht hängt nicht von der aktuell gewählten Wuchtgüte ab (`sitzung.js` `rotorFuer`, Gw).
- **Wählbar** (`grundNichtWaehlbar`, `drehzahlSkala`): rot über der Resonanzgrenze; grau, wenn der Zielkreis unter 0,01 mm/s läge (Rauschen), wenn die zulässige Restunwucht schon über 1,8 mm/s schwingen könnte oder wenn keine von 48 festen Formen die Rangfolge 1 bis 3 erfüllt. Eine dieser festen Formen dient als Rückfall beim Würfeln, damit jede wählbare Einstellung sicher einen Rotor ergibt.
- **Extrafälle** (`extrafall`): gleicher Rotor; Ausrichtung (2× 1,5-fach), lose Lagerung (kleine Vielfache, Betrag und Winkel streuen von Messung zu Messung), ruhig (Restunwucht 0,2- bis 0,5-fach, größter Pfeil ≤ 0,6 mm/s). Die Saat wird so gesucht, dass genau der eigene Prüfpunkt fällt.
- **Durchlauf „Lüfter“**: Ø 250 mm in der Mitte, 1500 1/min, G 6,3, Saat 13.
