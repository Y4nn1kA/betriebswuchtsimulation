// Bilderliste nach dem Drehbuch (ohne DOM): sechs Phasen, je Phase die Bilder in Reihenfolge,
// je Bild wie viele Aktionen nötig sind, um es zu zeigen (braucht), und welche Aktion sein
// Hauptknopf auslöst. Dazu je Phase die Antwort (Textschlüssel und Werte). Die Bild-Position
// ist reine Anzeige; Status entsteht aus Position, gesehenem Fortschritt und dem Sitzungszustand.
import { betrag, winkel, add, skal, NULL, sub } from './komplex.js';
import { hebelMatrix } from './toleranz.js';
import { bewerteAusgang } from './bereich.js';
import * as loecher from './loecher.js';

export const PHASEN = ['einrichten', 'ausgang', 'probe', 'ausgleich', 'kontrolle', 'abschluss'];
const NIE = Infinity;
const grad = (u) => (winkel(u) + 360) % 360;
const masse = (g) => g.reduce((a, b) => a + b, 0);

/** Gesetzte Gewichte einer Belegungsliste als [{ebene, loch, g}]. */
export const gesetzte = (bel) => bel.flatMap((b, j) => b.map((g, h) => ({ ebene: j, loch: h + 1, g: masse(g) })).filter((x) => x.g > 0));

/** Gefundene gegen wahre Unwucht, in der Lagerebene mit der größeren wahren Unwucht: Betrag in %, Winkel daneben. */
export function treffer(z) {
  const k = z.laeufe.findLast((l) => l.art === 'kontrolllauf' || l.art === 'korrekturlauf');
  if (!k) return null;
  const P = hebelMatrix(z.rotor.konfig);
  const lager = (U) => [0, 1].map((s) => U.reduce((a, u, j) => add(a, skal(u, P[s][j])), NULL));
  const w = lager(z.rotor.wahr), g = lager(k.belegungen.map((b, j) => skal(loecher.summe(b, z.rotor.radien[j]), -1)));
  const s = betrag(w[0]) >= betrag(w[1]) ? 0 : 1;
  const d = Math.abs(((grad(g[s]) - grad(w[s]) + 540) % 360) - 180);
  return { prozent: (100 * betrag(g[s])) / betrag(w[s]), grad: d, lager: s };
}

function antworten(z, weg) {
  const e = z.eingabe, a = {};
  a.einrichten = { schluessel: 'antwort.einrichten', werte: { anzahl: e.konfig.scheiben.length, D: e.konfig.scheiben.map((s) => s.D).join(' / '), n: e.n, G: e.G } };
  const l0 = z.laeufe[0];
  if (l0) a.ausgang = { schluessel: `antwort.ausgang.${l0.ausgang}`, werte: { v: l0.bewertung.vMax, bereich: l0.bewertung.bereich } };
  if (z.nachProbe) {
    const p = z.laeufe.find((l) => l.art === 'probelauf' && l.zaehlt);
    const wirkung = Math.max(...p.messung.mittel.map((x, s) => betrag(sub(x, z.A0[s]))));
    a.probe = { schluessel: z.nachProbe.schonImZiel ? 'antwort.probe.imZiel' : 'antwort.probe', werte: { g: masse(p.gewichte), v: wirkung, fach: Math.max(...z.nachProbe.urteil.verhaeltnis) } };
  }
  const k1 = z.laeufe.find((l) => l.art === 'kontrolllauf');
  if (k1) a.ausgleich = { schluessel: 'antwort.ausgleich', werte: { gewichte: gesetzte(k1.belegungen) } };
  const kl = z.laeufe.findLast((l) => l.art === 'kontrolllauf' || l.art === 'korrekturlauf');
  if (kl && z.schritt === 'abschluss') {
    const b = bewerteAusgang(kl.messung);
    a.kontrolle = { schluessel: `antwort.kontrolle.${({ 'ziel erreicht': 'ziel', 'zu viele laeufe': 'abbruch' })[z.ergebnis] ?? 'nicht'}`, werte: { v: b.vMax, bereich: b.bereich } };
  }
  if (z.schritt === 'abschluss') {
    const t = treffer(z);
    a.abschluss = t ? { schluessel: 'antwort.abschluss', werte: { prozent: t.prozent, grad: t.grad } }
      : { schluessel: `antwort.abschluss.${z.ergebnis.replace(/ /g, '_')}`, werte: {} };
  }
  return a;
}

/**
 * Bilder der Sitzung. weg: 'selbst' | 'durchlauf'. Rückgabe {phasen, liste}: liste ist die flache
 * Folge aller Bilder {id, phase, ebene, korrektur, braucht, aktion}; phasen je Phase {id, bilder, antwort, entfaellt}.
 */
export function bilder(z, weg = 'selbst') {
  const A = z.aktionen, m = z.rotor.konfig.scheiben.length, liste = [];
  const b = (phase, id, braucht, extra = {}) => liste.push({ phase, id, braucht, aktion: null, ...extra });
  const nach = (i) => (i < 0 ? NIE : i + 1);            // braucht, um das Ergebnis der Aktion i zu sehen
  const idx = (pred, ab = 0) => { for (let i = ab; i < A.length; i++) if (pred(A[i])) return i; return -1; };

  if (weg === 'durchlauf') b('einrichten', 'auftrag', 0);
  else ['rotor', 'betrieb', 'unwucht'].forEach((id) => b('einrichten', id, 0));

  const l0 = z.laeufe[0], iMess = idx((a) => a.art === 'messen');
  b('ausgang', 'bereit', 0, { aktion: 'messen' });
  const ausgang = l0?.ausgang ?? 'wuchten';
  const ids2 = ausgang === 'ruhig' ? ['rohsignal', 'wieStark'] : ausgang === 'ursache' ? ['rohsignal', 'wieStark', 'spektrum', 'pruefung']
    : ['rohsignal', 'wieStark', 'spektrum', 'pruefung', 'pfeil', 'beideLager'];
  ids2.forEach((id) => b('ausgang', id, nach(iMess)));

  const entfaellt = { probe: ausgang !== 'wuchten', ausgleich: ausgang !== 'wuchten' || z.ergebnis === 'schon im ziel' };
  entfaellt.kontrolle = entfaellt.ausgleich;
  let ab = iMess < 0 ? -1 : iMess + 1, iRaus = -1;      // ab: Aktionen, nach denen die Ebene beginnt
  if (!entfaellt.probe) {
    for (let j = 0; j < m; j++) {
      let iProbe = -1, iRausJ = -1;
      if (ab >= 0) for (let i = ab; i < A.length; i++) { if (A[i].art === 'probe') iProbe = i; if (A[i].art === 'herausnehmen') { iRausJ = i; break; } }
      b('probe', 'setzen', ab < 0 ? NIE : ab, { ebene: j, aktion: 'probe' });
      ['messen', 'wirkung'].forEach((id) => b('probe', id, nach(iProbe), { ebene: j }));
      b('probe', 'herausnehmen', nach(iProbe), { ebene: j, aktion: 'herausnehmen' });
      iRaus = iRausJ; ab = iRausJ < 0 ? -1 : iRausJ + 1;
    }
  }
  if (!entfaellt.ausgleich) {
    b('ausgleich', 'berechnen', nach(iRaus));
    b('ausgleich', 'setzen', nach(iRaus), { aktion: 'kontrolle' });
    const kontrollen = [];
    A.forEach((a, i) => a.art === 'kontrolle' && kontrollen.push(i));
    const iK0 = kontrollen[0] ?? -1;
    ['messen', 'ergebnis'].forEach((id) => b('kontrolle', id, nach(iK0), { korrektur: 0 }));
    for (let k = 1; k <= z.korrekturen; k++) {
      const iK = kontrollen[k] ?? -1;
      b('kontrolle', 'korrektur', nach(kontrollen[k - 1]), { korrektur: k, aktion: 'kontrolle' });
      ['messen', 'ergebnis'].forEach((id) => b('kontrolle', id, nach(iK), { korrektur: k }));
    }
  }
  const fertig = z.schritt === 'abschluss' ? A.length : NIE;
  // Abschluss (Frage 5 A): ein Bild „Ergebnis“ mit Auflösung und Unterlagen; Rechenweg und Musterlösung als eigene
  // Ansichten, die man über Links öffnet. Im Durchlauf endet die Folge beim Ergebnis.
  const ende = weg === 'durchlauf' || ausgang !== 'wuchten' || z.ergebnis === 'schon im ziel' ? ['ergebnis']
    : z.ergebnis === 'ziel erreicht' || z.ergebnis === null ? ['ergebnis', 'rechenweg', 'musterloesung'] : ['ergebnis', 'musterloesung'];
  ende.forEach((id) => b('abschluss', id, fertig));

  const ant = antworten(z, weg);
  const phasen = PHASEN.map((id) => ({ id, bilder: liste.filter((x) => x.phase === id), antwort: ant[id] ?? null, entfaellt: !!entfaellt[id] }));
  return { phasen, liste };
}

/** Letztes erreichbares Bild (Index in liste) für die Zahl der Aktionen der Sitzung. */
export const grenze = (liste, anzahl) => liste.reduce((g, x, i) => (x.braucht <= anzahl ? i : g), 0);

/**
 * Status je Bild: 'fertig' (vor dem weitesten gesehenen), 'aktiv' (auf der Bühne), 'offen',
 * 'gelb' (in der gelben Spur schon erreicht, jetzt nicht mehr) oder 'entfaellt'.
 */
export function status(liste, pos, gesehen, gelbGrenze = -1, anzahl = 0) {
  const g = grenze(liste, anzahl);
  return liste.map((x, i) => {
    if (i === pos) return 'aktiv';
    if (i > g && i <= gelbGrenze) return 'gelb';
    if (i <= Math.min(gesehen, g)) return 'fertig';
    return 'offen';
  });
}
