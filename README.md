# Betriebswuchtsimulation

Interaktive Seite: einen starren Rotor im Betrieb auswuchten, so wie ein Wuchttechniker vor Ort.

An interactive page: field balancing of a rigid rotor, step by step.

**[Live ausprobieren](https://y4nn1ka.github.io/betriebswuchtsimulation/)** · [Projektseite im Portfolio](https://y4nn1ka.github.io/#/de/projekt/2026-betriebswuchten)

[![Ansicht der Seite: Rotor mit Lagern, Zeigerbilder und Ablauf in sechs Phasen](docs/medien/ansicht.jpg)](https://y4nn1ka.github.io/betriebswuchtsimulation/)

## Was die Seite kann

- Rotor einrichten: eine bis drei Scheiben, Lage und Durchmesser, Drehzahl und Wuchtgüte.
- Ausgangsmessung an Lager A und B, Probelauf je Ebene, Ausgleich nach dem Einflusskoeffizientenverfahren, Kontrolllauf und bei Bedarf Korrekturläufe.
- Wuchtbericht zum Drucken mit dem ganzen Rechenweg, Messwerte als CSV.
- Deutsch und Englisch.

## Wie es entstand

Den Code habe ich mit KI generieren lassen. Den Ablauf und die fachlichen Regeln habe ich vorgegeben und an der fertigen Seite geprüft.

Der Rechenkern ist gegen eine unabhängige Python-Referenz getestet (`referenz/`, gleiche Fälle, Abweichung unter 1e-9 relativ). Automatische Tests in `tests/` prüfen außerdem, dass eine verdeckte Unwucht in einer, zwei und drei Ebenen wiedergefunden wird. Was der Rechenkern genau tut, steht in [docs/rechenkern.md](docs/rechenkern.md).

## Selbst starten

```
python3 -m http.server 8000
```

Im Ordner dieses Repos ausführen, dann `http://localhost:8000` öffnen. Ein Doppelklick auf `index.html` reicht nicht, die Seite braucht einen kleinen Webserver.

Tests (Node 22): `node --test tests/*.test.js` · Referenz (Python mit numpy): `python3 -m unittest discover referenz`

## Aufbau

Reines HTML, CSS und JavaScript. Kein Framework, kein Build-Schritt, keine fremden Server. Der Rechenkern liegt ohne Bildschirmbezug in `src/kern/`, die Oberfläche in `src/ui/`, die Texte in `src/texte/`.

Dieses Repo zeigt den aktuellen Stand. Entwickelt wird in einer privaten Werkstatt, von dort kommt jede neue Fassung automatisch hierher.

## Lizenz

[MIT](LICENSE): frei nutzen, ändern und weitergeben. Mein Name und der Lizenztext bleiben dabei.
