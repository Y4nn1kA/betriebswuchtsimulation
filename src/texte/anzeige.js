// Bildtitel im Ablauf und Antworten der Phasen (Drehbuch Abschnitt 3). DE und EN.
import { ergaenze, t, EBENEN, zahlText, mmsText, grammText } from './texte.js';

ergaenze({
  'bild.auftrag': 'Auftrag', 'bild.rotor': 'Rotor', 'bild.betrieb': 'Betrieb und Ziel', 'bild.unwucht': 'Unwucht',
  'bild.bereit': 'Bereit', 'bild.rohsignal': 'Rohsignal', 'bild.wieStark': 'Wie stark?', 'bild.spektrum': 'Spektrum',
  'bild.pruefung': 'Eingangsprüfung', 'bild.pfeil': 'Aus der Kurve wird ein Pfeil', 'bild.beideLager': 'Beide Lager',
  'bild.setzen': 'Setzen', 'bild.messen': 'Messen', 'bild.wirkung': 'Wirkung', 'bild.herausnehmen': 'Herausnehmen',
  'bild.wasSteckt': 'Was steckt drin?', 'bild.berechnen': 'Berechnen', 'bild.verteilen': 'Verteilen',
  'bild.vergleichen': 'Vergleichen', 'bild.urteil': 'Urteil', 'bild.korrektur': 'Korrektur setzen',
  'bild.ergebnis': 'Ergebnis', 'bild.aufloesung': 'Auflösung', 'bild.rechenweg': 'Rechenweg', 'bild.musterloesung': 'Musterlösung',
  'bild.unterlagen': 'Unterlagen und weiter', 'bild.mitEbene': '{titel} · Ebene {e}', 'bild.mitKorrektur': '{titel} · Korrekturlauf {k}',
  'antwort.einrichten': '{anzahl} {scheiben} Ø {D} mm · {n} 1/min · Ziel G {G}', 'antwort.scheibe1': 'Scheibe', 'antwort.scheibeN': 'Scheiben',
  'antwort.ausgang.wuchten': '{v} mm/s, {bereich} · spricht für Unwucht', 'antwort.ausgang.ruhig': '{v} mm/s, {bereich} · läuft ruhig',
  'antwort.ausgang.ursache': '{v} mm/s, {bereich} · erst Ursache beheben',
  'antwort.probe': '{g} g bewirken {v} mm/s · Unwucht {fach}-fach zu hoch', 'antwort.probe.imZiel': '{g} g bewirken {v} mm/s · schon im Ziel',
  'antwort.ausgleich.teil': '{g} g Loch {loch}', 'antwort.ausgleich.ebene': 'Ebene {e}: ',
  'antwort.kontrolle.ziel': '{v} mm/s, {bereich} · Ziel erreicht', 'antwort.kontrolle.nicht': '{v} mm/s · weicht von der Erwartung ab: Ursache prüfen',
  'antwort.kontrolle.abbruch': '{v} mm/s, {bereich} · zu viele Korrekturläufe',
  'antwort.abschluss': '{prozent} % genau gefunden, {grad}° daneben',
  'antwort.abschluss.laeuft_ruhig': 'Läuft ruhig, kein Wuchten nötig', 'antwort.abschluss.nicht_wuchten': 'Nicht gewuchtet: erst Ursache beheben',
  'antwort.abschluss.schon_im_ziel': 'Schon im Ziel, kein Ausgleich nötig', 'antwort.abschluss.ursache_pruefen': 'Abgebrochen: Ursache prüfen',
  'antwort.abschluss.zu_viele_laeufe': 'Abgebrochen: zu viele Korrekturläufe',
}, {
  'bild.auftrag': 'Job', 'bild.rotor': 'Rotor', 'bild.betrieb': 'Operation and target', 'bild.unwucht': 'Unbalance',
  'bild.bereit': 'Ready', 'bild.rohsignal': 'Raw signal', 'bild.wieStark': 'How strong?', 'bild.spektrum': 'Spectrum',
  'bild.pruefung': 'Entry check', 'bild.pfeil': 'From curve to arrow', 'bild.beideLager': 'Both bearings',
  'bild.setzen': 'Place', 'bild.messen': 'Measure', 'bild.wirkung': 'Effect', 'bild.herausnehmen': 'Remove',
  'bild.wasSteckt': 'What is in there?', 'bild.berechnen': 'Calculate', 'bild.verteilen': 'Split',
  'bild.vergleichen': 'Compare', 'bild.urteil': 'Verdict', 'bild.korrektur': 'Place correction',
  'bild.ergebnis': 'Result', 'bild.aufloesung': 'Reveal', 'bild.rechenweg': 'Calculation', 'bild.musterloesung': 'Model solution',
  'bild.unterlagen': 'Documents and next', 'bild.mitEbene': '{titel} · plane {e}', 'bild.mitKorrektur': '{titel} · correction run {k}',
  'antwort.einrichten': '{anzahl} {scheiben} Ø {D} mm · {n} rpm · target G {G}', 'antwort.scheibe1': 'disc', 'antwort.scheibeN': 'discs',
  'antwort.ausgang.wuchten': '{v} mm/s, {bereich} · points to unbalance', 'antwort.ausgang.ruhig': '{v} mm/s, {bereich} · runs smoothly',
  'antwort.ausgang.ursache': '{v} mm/s, {bereich} · fix the cause first',
  'antwort.probe': '{g} g cause {v} mm/s · unbalance {fach} times too high', 'antwort.probe.imZiel': '{g} g cause {v} mm/s · already on target',
  'antwort.ausgleich.teil': '{g} g hole {loch}', 'antwort.ausgleich.ebene': 'Plane {e}: ',
  'antwort.kontrolle.ziel': '{v} mm/s, {bereich} · target reached', 'antwort.kontrolle.nicht': '{v} mm/s · differs from the expectation: check the cause',
  'antwort.kontrolle.abbruch': '{v} mm/s, {bereich} · too many correction runs',
  'antwort.abschluss': 'found to {prozent} %, {grad}° off',
  'antwort.abschluss.laeuft_ruhig': 'Runs smoothly, no balancing needed', 'antwort.abschluss.nicht_wuchten': 'Not balanced: fix the cause first',
  'antwort.abschluss.schon_im_ziel': 'Already on target, no correction needed', 'antwort.abschluss.ursache_pruefen': 'Stopped: check the cause',
  'antwort.abschluss.zu_viele_laeufe': 'Stopped: too many correction runs',
});

/** Titel eines Bildes im Ablauf. */
export function bildTitel(b) {
  const titel = t(`bild.${b.id}`);
  if (b.phase === 'probe' && b.ebene !== undefined) return t('bild.mitEbene', { titel, e: EBENEN[b.ebene] });
  if (b.phase === 'kontrolle' && b.korrektur > 0) return t('bild.mitKorrektur', { titel, k: b.korrektur });
  return titel;
}

/** Antwort einer Phase als Text. */
export function antwortText(a) {
  if (!a) return '';
  const w = { ...a.werte };
  if ('bereich' in w) w.bereich = t(`bereich.${w.bereich}`);
  if (typeof w.v === 'number') w.v = mmsText(w.v);
  if (typeof w.G === 'number') w.G = zahlText(w.G, 1);
  if (typeof w.g === 'number') w.g = grammText(w.g);
  if (typeof w.fach === 'number') w.fach = zahlText(w.fach, w.fach < 10 ? 1 : 0);
  if (typeof w.prozent === 'number') w.prozent = Math.round(w.prozent);
  if (typeof w.grad === 'number') w.grad = Math.round(w.grad);
  if ('anzahl' in w) w.scheiben = t(w.anzahl === 1 ? 'antwort.scheibe1' : 'antwort.scheibeN');
  if (a.schluessel === 'antwort.ausgleich') {
    const mehr = new Set(w.gewichte.map((x) => x.ebene)).size > 1;
    return w.gewichte.map((x) => (mehr ? t('antwort.ausgleich.ebene', { e: EBENEN[x.ebene] }) : '') + t('antwort.ausgleich.teil', { g: grammText(x.g), loch: x.loch })).join(' + ');
  }
  return t(a.schluessel, w);
}
