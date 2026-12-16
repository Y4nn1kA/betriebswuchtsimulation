// Verdeckte Unwucht würfeln, Massenkasten, Probemassenvorschlag und welche Einstellungen wählbar sind.
// Rangfolge (SPEC „Würfel“): 1 Probemasse sicher und deutlich, 2 Restunwucht ≥ 3-fach zulässig,
// 3 Ausgangsmessung nie im Bereich gut, 4 Wunsch: im Bereich eingeschränkt.
// Rückmeldung 16.12.: 2 und 3 galten nur für das stärkere Lager; das schwächere startete oft schon im Bereich gut
// („eine Ebene passt schon“). Darum zuerst: beide Lager erfüllen 2 und 3 (wo der Rotor das zulässt).
import { C, add, betrag, zeiger, skal, NULL } from './komplex.js';
import { loeseAllgemein } from './linalg.js';
import { zufall } from './zufall.js';
import { lochkreisRadius, modellEinfluss, drehzahlObergrenze, pruefeKonfiguration, MASCHINE, GRENZEN } from './rotor.js';
import { ziel, zielkreise, hebelMatrix, massenGewichte, ZIELKREIS_MIN } from './toleranz.js';
import { BEREICHE } from './bereich.js';
import * as loecher from './loecher.js';

export const WUERFEL = Object.freeze({
  verhaeltnis: [3, 30],   // Restunwucht in den Lagerebenen, Vielfaches der zulässigen (Obergrenze bezogen auf G 6,3)
  bezugG: 6.3,            // Rückmeldung 16.12.: Die Unwucht eines Rotors hängt nicht vom Ziel ab. Bei strengerer Güte
                          // darf das Vielfache darum wachsen (G 1: bis 189-fach), sonst startete G 1 ruhiger als G 6,3.
  ruhig: [0.2, 0.5],      // Extrafall „läuft schon ruhig“
  pfeil: [0.78, 1.9, 2.4], // größter Pfeil der Ausgangsmessung (mm/s): nie gut, Wunsch eingeschränkt, Raum für den Probelauf
  ruhigPfeil: 0.6,
  formen: 48, versuche: 300,
});
/** Probemasse: Verschiebung des Pfeils relativ zum größten Ausgangspfeil, Grenze im schlimmsten Fall. */
export const PROBE = Object.freeze({ verschiebung: 0.75, grenze: BEREICHE[2].bis });

/** Obergrenze der Restunwucht beim Würfeln (Vielfaches der zulässigen) für Wuchtgüte G. */
export const obergrenze = (G) => WUERFEL.verhaeltnis[1] * Math.max(1, WUERFEL.bezugG / G);

const mul2 = (a, b) => C(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
const schwingung = (alpha, U) => alpha.map((z) => z.reduce((a, x, j) => add(a, mul2(x, U[j])), NULL));

/** Schlimmste Schwingung (mm/s) einer Probemasse T (g·mm) in Ebene j, über alle Löcher. */
export const probeSchlimmstenfalls = (alphaM, A0, j, T) => Math.max(...A0.map((a0, s) => betrag(a0) + betrag(alphaM[s][j]) * T));

/** Probemassenvorschlag (Gewichte) für Ebene j oder null: deutlich (≥ 0,75 · größter Pfeil) und sicher. */
export function probeVorschlag(alphaM, A0, j, r, kast) {
  const bMax = Math.max(...A0.map(betrag)), aMax = Math.max(...alphaM.map((z) => betrag(z[j])));
  if (!(bMax > ZIELKREIS_MIN && aMax > 0)) return null;
  const T0 = (PROBE.verschiebung * bMax) / aMax;
  const g = loecher.alleStapel(kast).find((st) => st.reduce((a, b) => a + b, 0) * r >= T0);
  if (!g || probeSchlimmstenfalls(alphaM, A0, j, g.reduce((a, b) => a + b, 0) * r) > PROBE.grenze) return null;
  return [...g]; // Kopie: die Stapelliste ist gemeinsam und eingefroren
}

/** Massenkasten: kleinstes Gewicht ≤ 1/4 U_per je Ebene, groß genug für jede Würfelung und jede Probemasse. */
export function kastenFuer(k, zw, alphaM, vmax = WUERFEL.verhaeltnis[1]) {
  const r = k.scheiben.map((s) => lochkreisRadius(s.D));
  const wMin = Math.min(...zw.UperEbene.map((u, j) => u / (4 * r[j])));
  const P = hebelMatrix(k).map((z) => z.map((p) => C(p)));
  const sp = [0, 1].map((s) => loeseAllgemein(P, [C(s === 0 ? 1 : 0), C(s === 1 ? 1 : 0)], massenGewichte(k)));
  const mAusgleich = Math.max(...r.map((rj, j) => (betrag(sp[0][j]) * zw.UperLager[0] + betrag(sp[1][j]) * zw.UperLager[1]) * vmax / rj));
  const mProbe = Math.max(...r.map((rj, j) => Math.max(...[0, 1].map((s) => PROBE.grenze / betrag(alphaM[s][j]))) / rj));
  return loecher.kasten(wMin, 1.2 * Math.max(mAusgleich, Math.min(mProbe, 3 * mAusgleich)));
}

/** Rahmen einer Einstellung: Ziel, Modell, Kasten, Radien; q1: Obergrenze der Restunwucht beim Würfeln. */
function rahmen(k, n, G, q1 = obergrenze(G)) {
  const zw = ziel(k, n, G), alphaM = modellEinfluss(k, n);
  return { zw, alphaM, P: hebelMatrix(k), kast: kastenFuer(k, zw, alphaM, q1), r: k.scheiben.map((s) => lochkreisRadius(s.D)), q1 };
}

const lagerVerhaeltnisse = (R, U) => [0, 1].map((s) => betrag(U.reduce((a, x, j) => add(a, skal(x, R.P[s][j])), NULL)) / R.zw.UperLager[s]);
const lagerVerhaeltnis = (R, U) => Math.max(...lagerVerhaeltnisse(R, U));

/** Für eine Form U: Skalierung s, Pflicht 1 bis 3 erfüllt, Wunsch 4 wenn möglich. null, wenn unmöglich. */
function skalieren(R, U, wahl) {
  const lag = lagerVerhaeltnis(R, U), v = Math.max(...schwingung(R.alphaM, U).map(betrag));
  const [vMin, vWunsch, vMax] = WUERFEL.pfeil, q0 = WUERFEL.verhaeltnis[0], q1 = R.q1;
  const lo = Math.max(q0 / lag, vMin / v), hi = Math.min(q1 / lag, vMax / v);
  if (!(lo <= hi)) return null;
  const loW = Math.max(lo, vWunsch / v), wunsch = loW <= hi;
  const s = wunsch ? loW + wahl * (hi - loW) : lo + wahl * (hi - lo);
  const Us = U.map((x) => skal(x, s)), A0 = schwingung(R.alphaM, Us);
  if (!R.r.every((rj, j) => probeVorschlag(R.alphaM, A0, j, rj, R.kast))) return null;
  return { U: Us, wunsch };
}

/**
 * Wie skalieren, aber zuerst mit beiden Lagern: Restunwucht je Lager ≥ 3-fach zulässig und Ausgangsmessung je Lager
 * nicht im Bereich gut. rang 3: dazu der Wunsch „eingeschränkt“, rang 2: ohne ihn. null, wenn beides nicht geht.
 */
function skalierenBeide(R, U, wahl) {
  const lag = lagerVerhaeltnisse(R, U), v = schwingung(R.alphaM, U).map(betrag);
  const [vMin, vWunsch, vMax] = WUERFEL.pfeil, q0 = WUERFEL.verhaeltnis[0], q1 = R.q1;
  if (!(Math.min(...lag) > 0 && Math.min(...v) > 0)) return null;
  const hi = Math.min(q1 / Math.max(...lag), vMax / Math.max(...v));
  const lo = Math.max(q0 / Math.min(...lag), vMin / Math.min(...v));
  for (const [rang, von] of [[3, Math.max(lo, vWunsch / Math.max(...v))], [2, lo]]) {
    if (!(von <= hi)) continue;
    const s = von + wahl * (hi - von), Us = U.map((x) => skal(x, s)), A0 = schwingung(R.alphaM, Us);
    if (R.r.every((rj, j) => probeVorschlag(R.alphaM, A0, j, rj, R.kast))) return { U: Us, rang };
  }
  return null;
}

const form = (k, rng) => k.scheiben.map(() => zeiger(rng.zwischen(0.2, 1), rng.zwischen(0, 360)));

/** Ist die Einstellung wählbar? null oder Grund: 'rauschen' | 'ruhig' | 'stark'. */
export function grundNichtWaehlbar(k, n, G) {
  const zw = ziel(k, n, G);
  if (Math.min(...zielkreise(k, n, zw)) < ZIELKREIS_MIN) return 'rauschen';
  // Wählbar bleibt, was es vor dem 16.12. war (Obergrenze 30-fach): Bei strengerer Güte kämen sonst langsame
  // Drehzahlen dazu, deren Zielkreis kaum größer als das Rauschen ist. Gewürfelt wird dann mit der höheren Grenze.
  const R = rahmen(k, n, G, WUERFEL.verhaeltnis[1]), rng = zufall(4711);
  // Ziel erreicht muss Bereich gut oder zulässig bedeuten (größte Schwingung bei zulässiger Restunwucht)
  const beta = modellEinfluss(k, n, [0, MASCHINE.L]);
  if (Math.max(...beta.map((z) => betrag(z[0]) * zw.UperLager[0] + betrag(z[1]) * zw.UperLager[1])) > BEREICHE[1].bis) return 'stark';
  let zuStark = 0;
  for (let i = 0; i < WUERFEL.formen; i++) {
    const U = form(k, rng);
    if (skalieren(R, U, 0)) return null;
    const v = Math.max(...schwingung(R.alphaM, U).map(betrag)) / lagerVerhaeltnis(R, U);
    if (v * WUERFEL.verhaeltnis[0] > WUERFEL.pfeil[2]) zuStark++;
  }
  return zuStark > WUERFEL.formen / 2 ? 'stark' : 'ruhig';
}

/** Drehzahlskala für Konfiguration und Wuchtgüte: je Stufe {n, art: 'ok' | 'grau' | 'rot', grund}. */
export function drehzahlSkala(k, G) {
  const nMax = drehzahlObergrenze(k), out = [];
  for (let n = GRENZEN.nUnten; n <= GRENZEN.nOben; n += GRENZEN.nSchritt) {
    if (n > nMax) { out.push({ n, art: 'rot', grund: 'resonanz' }); continue; }
    const g = grundNichtWaehlbar(k, n, G);
    out.push({ n, art: g ? 'grau' : 'ok', grund: g });
  }
  return out;
}

/** Wählbare Drehzahlen (Liste) einer Konfiguration und Wuchtgüte. */
export const waehlbareDrehzahlen = (k, G) => drehzahlSkala(k, G).filter((x) => x.art === 'ok').map((x) => x.n);

/** Neuer Rotor: verdeckte Unwucht je Scheibe (g·mm) nach der Rangfolge. */
export function wuerfeln({ konfig, n, G, saat }) {
  if (pruefeKonfiguration(konfig).length) throw new Error('Konfiguration ungültig');
  if (n > drehzahlObergrenze(konfig) || grundNichtWaehlbar(konfig, n, G)) throw new Error('Drehzahl oder Wuchtgüte nicht wählbar');
  const R = rahmen(konfig, n, G), rng = zufall(saat);
  // Rang: 3 beide Lager und Wunsch, 2 beide Lager, 1 nur das stärkere Lager mit Wunsch, 0 nur Pflicht
  let ersatz = null;
  for (let v = 0; v < WUERFEL.versuche; v++) {
    const U = form(konfig, rng), wahl = rng.gleich();
    let e = skalierenBeide(R, U, wahl);
    if (!e) { const a = skalieren(R, U, wahl); e = a && { U: a.U, rang: a.wunsch ? 1 : 0 }; }
    if (e?.rang === 3) return { R, U: e.U };
    if (e && (!ersatz || e.rang > ersatz.rang)) ersatz = e;
  }
  if (ersatz) return { R, U: ersatz.U };
  // dieselben Formen und derselbe Rahmen wie in grundNichtWaehlbar: eine passt sicher (ihr Kasten steckt in R.kast)
  const fest = zufall(4711), R30 = rahmen(konfig, n, G, WUERFEL.verhaeltnis[1]);
  for (let i = 0; i < WUERFEL.formen; i++) { const e = skalieren(R30, form(konfig, fest), 0); if (e) return { R, U: e.U }; }
  throw new Error('kein passender Rotor gefunden');
}

/** Unwucht für „läuft schon ruhig“: Restunwucht 0,2- bis 0,5-fach zulässig, Ausgangsmessung im Bereich gut. */
export function ruhigeUnwucht(R, rng) {
  const U = form({ scheiben: R.r }, rng), lag = lagerVerhaeltnis(R, U), v = Math.max(...schwingung(R.alphaM, U).map(betrag));
  const lo = WUERFEL.ruhig[0] / lag, hi = Math.min(WUERFEL.ruhig[1] / lag, WUERFEL.ruhigPfeil / v);
  const s = Math.min(lo, hi) + rng.gleich() * Math.max(0, hi - lo);
  return U.map((x) => skal(x, s));
}

export { rahmen };
