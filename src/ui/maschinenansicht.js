// Was links „Maschine“ zeigt, abgeleitet aus dem Bild auf der Bühne (Drehbuch Abschnitt 8: immer der Zustand
// des Schritts, der gerade auf der Bühne steht).
import { betrag, winkel, skal } from '../kern/komplex.js';
import { lochkreisRadius } from '../kern/rotor.js';

export const LAEUFT = new Set(['ausgang.bereit', 'ausgang.rohsignal', 'ausgang.wieStark', 'ausgang.spektrum', 'ausgang.pruefung', 'ausgang.pfeil', 'ausgang.beideLager',
  'probe.messen', 'probe.wirkung', 'kontrolle.messen', 'kontrolle.ergebnis']);
const GESICHERT = new Set(['probe.setzen', 'probe.herausnehmen', 'ausgleich.setzen', 'kontrolle.korrektur']);
const FELDER = { 'einrichten.rotor': 1, 'einrichten.betrieb': 2, 'einrichten.unwucht': 3 };

/** Ab „Auflösung“ ist die wahre Unwucht bekannt. */
const aufgedeckt = (bild) => bild.phase === 'abschluss';   // das Abschlussbild enthält die Auflösung (Frage 5 A)

/** Was man je Ebene über die Unwucht weiß: nach dem Probelauf gefunden, im Ausgleich das Soll, am Ende die wahre. */
function pfeile(bild, z) {
  const r = z.rotor, rl = r.konfig.scheiben.map((s) => lochkreisRadius(s.D));
  const als = (U, art) => U.map((u, j) => (betrag(u) < 1e-9 ? null : { g: betrag(u) / rl[j], w: (winkel(u) + 360) % 360, art }));
  if (aufgedeckt(bild)) return als(r.wahr, 'wahr');
  // „Ausgleich berechnen“ zeigt die gefundene Unwucht (früher „Was steckt drin?“ am Ende des Probelaufs)
  if (bild.phase === 'ausgleich' && bild.id === 'berechnen' && z.loesung) return als(z.loesung.U.map((u) => skal(u, -1)), 'gefunden');
  if ((bild.phase === 'ausgleich' || bild.phase === 'kontrolle' || bild.phase === 'abschluss') && z.soll) return als(z.soll, 'soll');
  if (bild.phase === 'probe' && z.loesung) return als(z.loesung.U.map((u) => skal(u, -1)), 'gefunden');
  return null;
}

export function maschinenAnsicht(ctx) {
  const { bild, zBild: z, app } = ctx, key = `${bild.phase}.${bild.id}`;
  const zustand = LAEUFT.has(key) ? 'laeuft' : GESICHERT.has(key) ? 'gesichert' : 'steht';
  const letzter = z.laeufe.at(-1);
  let belegungen = letzter?.belegungen ?? null;
  if (bild.phase === 'probe' && (bild.id === 'setzen' || bild.id === 'herausnehmen') && app.entwurf?.belegungen) belegungen = app.entwurf.belegungen;
  else if ((bild.phase === 'ausgleich' && bild.id === 'setzen') || bild.id === 'korrektur') belegungen = ctx.z.belegungNeu;
  else if (bild.phase === 'probe' && bild.id === 'herausnehmen') belegungen = letzter?.belegungen;
  // Beim Einrichten immer die Eingabe zeigen, auch wenn sie gerade nicht wählbar ist (sonst sprängen die Scheiben zurück)
  const roh = bild.phase === 'einrichten' && !!ctx.ungueltig, e = roh ? ctx.eingabe : z.eingabe;
  return {
    konfig: e.konfig, n: e.n, G: e.G, ziel: roh ? null : z.rotor.ziel.UperLager, unwucht: e.unwucht ? 'eigen' : aufgedeckt(bild) ? 'aufgedeckt' : 'verdeckt',
    felder: bild.phase === 'einrichten' ? (FELDER[key] ?? 3) : 3, zustand,
    laeufe: z.laeufe.length, belegungen, pfeile: pfeile(bild, ctx.zBild),
    aktiveEbene: bild.ebene ?? (bild.phase === 'probe' || bild.phase === 'ausgleich' || bild.id === 'korrektur' ? (app.entwurf?.ebene ?? 0) : -1),
  };
}
