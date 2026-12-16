// Bewertung einer Ausgangsmessung nur aus dem, was ein Techniker vor dem Probelauf weiß:
// Bereich der Schwingstärke (Gesamtwert) und Eingangsprüfung. Kein Wissen über den Rotor,
// darum nur die Messung als Eingabe (keine Einflusskoeffizienten, kein Modell).
import { betrag } from './komplex.js';
import { MESSUNG } from './messkette.js';

/** Grenzen der vier Bereiche (mm/s, Effektivwert, kleine Maschinen). */
export const BEREICHE = Object.freeze([
  { id: 'gut', bis: 0.71 }, { id: 'zulaessig', bis: 1.8 }, { id: 'eingeschraenkt', bis: 4.5 }, { id: 'unzulaessig', bis: Infinity },
]);

/** Bereich zu einem Gesamtwert (mm/s). */
export const bereich = (v) => BEREICHE.find((b) => v <= b.bis).id;

/** Prüfgrenzen der Eingangsprüfung. */
export const PRUEFUNG = Object.freeze({
  drehzahl: 0.02,      // größte Abweichung einer Umdrehung vom Mittel (relativ)
  betrag: 0.05, winkel: 5, // wiederholbar über drei Messungen
  anteil: 0.8,         // Anteil der Drehfrequenz an der Schwingung
  probeRaum: 2.5,      // größter Pfeil (mm/s): Probelauf mit ≤ 0,8-facher Verschiebung bleibt unter 4,5
});

/**
 * Bewertung eines Messlaufs (drei Messungen): Gesamtwert je Lager, Bereich des stärkeren Lagers,
 * vier Prüfpunkte mit Belegzahlen. ok: alle vier erfüllt („spricht für Unwucht“).
 */
export function bewerteAusgang(messung) {
  const e = messung.einzel;
  const gesamt = [0, 1].map((s) => e.reduce((a, x) => a + x.gesamt[s], 0) / e.length);
  const vMax = Math.max(...gesamt);
  const n = e.map((x) => x.drehzahl), nMittel = n.reduce((a, x) => a + x.mittel, 0) / n.length;
  const nAbw = Math.max(...n.map((x) => Math.max(nMittel - x.min, x.max - nMittel)));
  const k = messung.genauigkeit.kanaele;
  const anteil = Math.min(...e.map((x) => x.anteil));
  const pfeil = Math.max(...messung.mittel.map(betrag));
  const punkte = [
    { id: 'gleichmaessig', ok: nAbw <= PRUEFUNG.drehzahl * nMittel, werte: { n: nMittel, dn: nAbw } },
    { id: 'wiederholbar', ok: messung.stabil, werte: { b: Math.max(...k.map((x) => x.betragAbw)), w: Math.max(...k.map((x) => x.winkelAbw)) } },
    { id: 'drehtakt', ok: messung.unwuchtTypisch, werte: { anteil } },
    { id: 'gefahrlos', ok: pfeil <= PRUEFUNG.probeRaum, werte: { pfeil, grenze: PRUEFUNG.probeRaum } },
  ];
  return { gesamt, vMax, bereich: bereich(vMax), punkte, ok: punkte.every((p) => p.ok) };
}

/** Ausgang der Ausgangsmessung: 'ruhig' (Bereich gut), 'ursache' (ein Prüfpunkt fällt) oder 'wuchten'. */
export function ausgangUrteil(b) {
  if (b.bereich === 'gut') return 'ruhig';
  return b.ok ? 'wuchten' : 'ursache';
}

/**
 * Kleine Haken eines Laufs (SPEC „Festlegungen aus Phase B“). Kontroll- und Korrekturlauf: keine (null).
 * Probelauf: imTakt und wiederholbar je true/false; null, wenn die Prüfung nur anschlägt, weil der Pfeil
 * sehr klein ist (dann entscheidet allein die 30/30-Regel).
 */
export function laufHaken(lauf) {
  if (lauf.art !== 'probelauf') return null;
  const m = lauf.messung, klein = (z) => betrag(z) < MESSUNG.kleinerPfeil;
  const imTakt = m.unwuchtTypisch ? true : (m.mittel.every(klein) ? null : false);
  const wackelt = m.genauigkeit.kanaele.filter((k) => !k.stabil);
  const wiederholbar = m.stabil ? true : (wackelt.every((k) => klein(k.mittel)) ? null : false);
  return { imTakt, wiederholbar };
}
