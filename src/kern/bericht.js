// Daten für Rechnung, Protokoll und CSV aus einer Sitzung (ohne DOM). Gleiche Werte wie die Anzeige.
import { betrag, winkel, skal, sub } from './komplex.js';
import { lochWinkel } from './rotor.js';
import * as loecher from './loecher.js';

const w360 = (u) => (winkel(u) + 360) % 360;
/** Zeiger als {betrag, winkel} mit Winkel 0 bis 360°. */
export const polar = (u) => ({ betrag: betrag(u), winkel: w360(u) });
const masse = (u, r) => ({ masse: betrag(u) / r, winkel: w360(u) });
const summeG = (g) => g.reduce((a, b) => a + b, 0);

function lauf(l) {
  const kan = l.messung.genauigkeit.kanaele;
  return {
    nummer: l.nummer, art: l.art, ebene: l.ebene ?? null, korrektur: l.korrektur ?? null,
    A: l.messung.mittel.map(polar),
    streuung: kan.map((k) => ({ betrag: k.betragAbw, winkel: k.winkelAbw })),
    einzel: l.messung.einzel.map((e) => e.zeiger.map(polar)),
    probe: l.art === 'probelauf' ? { gewichte: l.gewichte, masse: summeG(l.gewichte), loch: l.loch, winkel: lochWinkel(l.loch) } : null,
    vorhersage: l.vorhersage ? l.vorhersage.map(polar) : null,
    urteil: l.urteil ? { rest: l.urteil.restLager.map(betrag), verhaeltnis: l.urteil.verhaeltnis, erreicht: l.urteil.erreicht } : null,
    belegungen: l.belegungen,
  };
}

/** Aufteilung je Ausgleichs- oder Korrekturlauf: Soll je Ebene, Zerlegung, gesetzt je Loch, Rundungsrest. */
function aufteilung(l, r) {
  return l.soll.map((u, j) => {
    const gesetzt = l.belegungen[j].map((g, i) => ({ loch: i + 1, gewichte: g, masse: summeG(g) })).filter((x) => x.masse > 0);
    const rest = sub(u, loecher.summe(l.belegungen[j], r[j]));
    return { ebene: j, soll: masse(u, r[j]), zerlegt: loecher.zerlegen(u, r[j]).filter((x) => x.masse > 1e-9),
      gesetzt, rest: masse(rest, r[j]) };
  });
}

/** Alles für Rechnung und Protokoll. */
export function berichtDaten(z) {
  const r = z.rotor, k = r.konfig, laeufe = z.laeufe.map(lauf);
  const probe = k.scheiben.map((_, j) => z.laeufe.filter((l) => l.art === 'probelauf' && l.ebene === j).at(-1)).filter(Boolean);
  return {
    eingaben: { scheiben: k.scheiben.map((s, j) => ({ ebene: j, z: s.z, D: s.D, radius: r.radien[j] })), n: r.n, G: r.G,
      m: r.ziel.m, Uper: r.ziel.Uper, UperLager: r.ziel.UperLager, stoerung: r.stoerung, saat: r.saat },
    laeufe,
    entscheidung: z.entscheidung,
    einfluss: z.alpha ? {
      A0: z.A0.map(polar),
      spalten: probe.map((l) => ({ ebene: l.ebene, A1: l.messung.mittel.map(polar), T: masse(l.T, r.radien[l.ebene]),
        alpha: z.alpha.map((zeile) => polar(skal(zeile[l.ebene], r.radien[l.ebene]))) })),
    } : null,
    loesung: z.loesung ? { methode: z.loesung.methode, U: z.loesung.U.map((u, j) => masse(u, r.radien[j])) } : null,
    aufteilungen: z.laeufe.filter((l) => l.soll).map((l) => ({ nummer: l.nummer, ebenen: aufteilung(l, r.radien) })),
    ergebnis: z.ergebnis,
  };
}

/** CSV der Messwerte: jede Einzelmessung und der Mittelwert je Lauf. de: Semikolon und Dezimalkomma. */
export function csv(z, sprache = 'de') {
  const d = berichtDaten(z), sep = sprache === 'de' ? ';' : ',';
  const zahl = (x, s) => (sprache === 'de' ? x.toFixed(s).replace('.', ',') : x.toFixed(s));
  const kopf = sprache === 'de'
    ? ['Lauf', 'Art', 'Ebene', 'Messung', 'A Betrag mm/s', 'A Winkel °', 'B Betrag mm/s', 'B Winkel °']
    : ['Run', 'Type', 'Plane', 'Reading', 'A amplitude mm/s', 'A angle °', 'B amplitude mm/s', 'B angle °'];
  const zeilen = [kopf];
  const mittel = sprache === 'de' ? 'Mittel' : 'Mean';
  const ART = sprache === 'de' ? { urlauf: 'Urlauf', probelauf: 'Probelauf', kontrolllauf: 'Kontrolllauf', korrekturlauf: 'Korrekturlauf' }
    : { urlauf: 'Initial run', probelauf: 'Trial run', kontrolllauf: 'Check run', korrekturlauf: 'Trim run' };
  for (const l of d.laeufe) {
    const ebene = l.ebene === null ? '' : String(l.ebene + 1);
    [...l.einzel.map((e, i) => [String(i + 1), e]), [mittel, l.A]].forEach(([name, A]) =>
      zeilen.push([String(l.nummer), ART[l.art], ebene, name, zahl(A[0].betrag, 4), zahl(A[0].winkel, 1), zahl(A[1].betrag, 4), zahl(A[1].winkel, 1)]));
  }
  return zeilen.map((z) => z.join(sep)).join('\r\n') + '\r\n';
}
