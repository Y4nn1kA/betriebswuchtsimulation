// Texte der Phase 6 (Abschluss). DE und EN, gleiche Platzhalter. Die Extrafälle entfallen (Rückmeldung 15.12. nachmittags, Frage 5).
import { ergaenze } from './texte.js';

const DE = {
  'ergebnis.schon im ziel': 'Schon im Ziel',
  // Ergebnis
  'p6.ergebnis.ziel': 'Ziel erreicht nach {n} Messläufen. Schwingung von {v0} mm/s auf {v1} mm/s gesenkt.',
  'p6.ergebnis.zu_viele_laeufe': 'Noch nicht im Ziel nach {n} Messläufen. Schwingung von {v0} mm/s auf {v1} mm/s.',
  'p6.ergebnis.ursache_pruefen': 'Die Messung weicht deutlich von der Erwartung ab. Nicht weiterwuchten, Ursache prüfen.',
  'p6.ergebnis.schon_im_ziel': 'Schon im Ziel. Kein Ausgleich nötig.',
  'p6.ergebnis.laeuft_ruhig': 'Läuft ruhig. Kein Grund zum Wuchten, jeder Eingriff kostet Anläufe.',
  'p6.ergebnis.nicht_wuchten': 'Nicht wuchten. Ein Prüfpunkt fiel durch: erst die Ursache beheben.',
  // Auflösung
  'p6.ebene': 'Ebene {e}',
  // Rechenweg
  'p6.rw.satz': 'Der ganze Weg in vier Zeilen. Zum Nachrechnen.',
  'p6.rw.1': 'Ausgangsmessung', 'p6.rw.2': 'Wirkung der Probemasse', 'p6.rw.3': 'Ausgleich', 'p6.rw.4': 'Verteilung auf die Löcher',
  'p6.rw.f1': 'A₀ = Drehfrequenz-Anteil der Schwingung als Betrag ∠ Winkel zur Marke, Mittel aus drei Messungen.',
  'p6.rw.f3': 'Gesucht: Unwucht U mit A₀ + α · U = 0 (Wirkung drehen und strecken).',
  'p6.rw.f4': 'Die Sollunwucht liegt zwischen zwei Löchern und wird auf beide verteilt. Gesetzt werden Gewichte aus dem Kasten.',
  'p6.rw.a0': 'Lager {s}: {b} mm/s ∠ {w}°',
  // Musterlösung
  'p6.m.satz': 'Dein Weg und die Musterlösung im Vergleich.', 'p6.m.abspielen': 'Abspielen', 'p6.m.stand': 'Lauf {nr} von {n}', 'p6.m.korrektur': 'Korrekturlauf {k}', 'p6.m.du': 'Du', 'p6.m.muster': 'Musterlösung',
  'p6.m.laeufe': 'Läufe', 'p6.m.proben': 'Probemassen', 'p6.m.ausgleich': 'Ausgleich', 'p6.m.rest': 'Restunwucht', 'p6.m.ergebnis': 'Ergebnis',
  'p6.m.probe': '{g} g in Loch {l}', 'p6.m.ebene': 'Ebene {e}: {t}', 'p6.m.restWert': '{rest} g·mm ({p} % der Grenze)',
  // Abschluss (Frage 5 A): Überschrift je Ende, Treffer, Knöpfe und Links
  'p6.titel.ziel': 'Rotor betriebsgewuchtet', 'p6.titel.zu_viele_laeufe': 'Abgebrochen: zu viele Korrekturläufe',
  'p6.titel.ursache_pruefen': 'Abgebrochen: Ursache prüfen', 'p6.titel.schon_im_ziel': 'Schon im Ziel, kein Ausgleich nötig',
  'p6.titel.laeuft_ruhig': 'Läuft ruhig, kein Wuchten nötig', 'p6.titel.nicht_wuchten': 'Nicht gewuchtet: erst Ursache beheben',
  'p6.treffer': 'Unwucht {prozent} % genau gefunden, {grad}° daneben', 'p6.u.neuerRotor': 'Neuen Rotor wuchten', 'p6.zurueck': 'Zurück zum Ergebnis',
  'p6.u.pdf': 'Wuchtbericht (PDF)', 'p6.u.csv': 'Messwerte (CSV)',
};

const EN = {
  'ergebnis.schon im ziel': 'Already on target',
  'p6.ergebnis.ziel': 'Target reached after {n} measuring runs. Vibration reduced from {v0} mm/s to {v1} mm/s.',
  'p6.ergebnis.zu_viele_laeufe': 'Not on target after {n} measuring runs. Vibration from {v0} mm/s to {v1} mm/s.',
  'p6.ergebnis.ursache_pruefen': 'The measurement clearly differs from the expectation. Stop balancing and check the cause.',
  'p6.ergebnis.schon_im_ziel': 'Already on target. No correction needed.',
  'p6.ergebnis.laeuft_ruhig': 'Runs smoothly. No reason to balance, every intervention costs run-ups.',
  'p6.ergebnis.nicht_wuchten': 'Do not balance. One check failed: fix the cause first.',
  'p6.ebene': 'Plane {e}',
  'p6.rw.satz': 'The whole way in four lines. To recalculate.',
  'p6.rw.1': 'Initial run', 'p6.rw.2': 'Effect of the trial weight', 'p6.rw.3': 'Correction', 'p6.rw.4': 'Split onto the holes',
  'p6.rw.f1': 'A₀ = rotation-frequency part of the vibration as amplitude ∠ angle to the mark, mean of three readings.',
  'p6.rw.f3': 'Wanted: unbalance U with A₀ + α · U = 0 (turn and stretch the effect).',
  'p6.rw.f4': 'The target unbalance lies between two holes and is split onto both. The weights come from the box.',
  'p6.rw.a0': 'Bearing {s}: {b} mm/s ∠ {w}°',
  'p6.m.satz': 'Your way and the model solution compared.', 'p6.m.abspielen': 'Play', 'p6.m.stand': 'Run {nr} of {n}', 'p6.m.korrektur': 'Correction run {k}', 'p6.m.du': 'You', 'p6.m.muster': 'Model solution',
  'p6.m.laeufe': 'Runs', 'p6.m.proben': 'Trial weights', 'p6.m.ausgleich': 'Correction', 'p6.m.rest': 'Residual unbalance', 'p6.m.ergebnis': 'Result',
  'p6.m.probe': '{g} g in hole {l}', 'p6.m.ebene': 'Plane {e}: {t}', 'p6.m.restWert': '{rest} g·mm ({p} % of the limit)',
  'p6.titel.ziel': 'Rotor balanced in place', 'p6.titel.zu_viele_laeufe': 'Stopped: too many correction runs',
  'p6.titel.ursache_pruefen': 'Stopped: check the cause', 'p6.titel.schon_im_ziel': 'Already on target, no correction needed',
  'p6.titel.laeuft_ruhig': 'Runs smoothly, no balancing needed', 'p6.titel.nicht_wuchten': 'Not balanced: fix the cause first',
  'p6.treffer': 'Unbalance found to {prozent} %, {grad}° off', 'p6.u.neuerRotor': 'Balance a new rotor', 'p6.zurueck': 'Back to the result',
  'p6.u.pdf': 'Balancing report (PDF)', 'p6.u.csv': 'Readings (CSV)',
};
// Sätze als Liste (zwei kurze Sätze) werden zu einem Text mit „|“ getrennt und beim Lesen wieder geteilt.
const verbinde = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Array.isArray(v) ? v.join('|') : v]));
ergaenze(verbinde(DE), verbinde(EN));
