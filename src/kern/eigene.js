// Stufe 2: Unwucht selbst festlegen, eigene Wuchtgüte, gemerkte Rotoren (SPEC „Würfel, eigene Unwucht“).
// Selbst festgelegt: je Scheibe Gramm (auf dem Lochkreis) und Winkel, von 0 bis zum größten Wert, den der
// Würfel erzeugen kann. Erlaubt ist nur, was der Würfel auch erzeugen könnte (Restunwucht höchstens 30-fach,
// bei Güten strenger als G 6,3 entsprechend mehr, siehe obergrenze in wuerfel.js; größter Pfeil höchstens 2,4 mm/s, Probemasse möglich); kleiner darf es sein (Ergebnis „läuft ruhig“ oder
// „schon im Ziel“).
import { C, add, betrag, zeiger, NULL } from './komplex.js';
import { loeseAllgemein } from './linalg.js';
import { pruefeKonfiguration, drehzahlObergrenze, GRENZEN } from './rotor.js';
import { massenGewichte } from './toleranz.js';
import { rahmen, WUERFEL, probeVorschlag, grundNichtWaehlbar } from './wuerfel.js';

/** Eigene Wuchtgüte: G 1 bis G 16, Schritt 0,1. */
export const EIGENE_GUETE = Object.freeze({ min: 1, max: 16, schritt: 0.1 });
export const gueteGueltig = (G) => typeof G === 'number' && G >= EIGENE_GUETE.min - 1e-9 && G <= EIGENE_GUETE.max + 1e-9
  && Math.abs(G * 10 - Math.round(G * 10)) < 1e-6;
/** Auf das Raster G 1 bis 16, Schritt 0,1 bringen. */
export const rasteGuete = (G) => Math.min(EIGENE_GUETE.max, Math.max(EIGENE_GUETE.min, Math.round(G * 10) / 10));

/** Unwucht je Scheibe (g·mm, komplex) aus [{g, w}] (Gramm auf dem Lochkreis, Winkel in Grad). */
export const unwuchtZeiger = (R, liste) => liste.map((u, j) => zeiger(u.g * R.r[j], u.w));

/** Größte Grammzahl je Scheibe: die größte Unwucht, die der Würfel in dieser Ebene erzeugen kann. */
export function grammGrenzen(k, n, G, R = rahmen(k, n, G)) {
  const P = R.P.map((z) => z.map((p) => C(p)));
  const sp = [0, 1].map((s) => loeseAllgemein(P, [C(s === 0 ? 1 : 0), C(s === 1 ? 1 : 0)], massenGewichte(k)));
  const vmax = R.q1;
  return R.r.map((rj, j) => (betrag(sp[0][j]) * R.zw.UperLager[0] + betrag(sp[1][j]) * R.zw.UperLager[1]) * vmax / rj);
}

const mul2 = (a, b) => C(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);

/** null, wenn die selbst festgelegte Unwucht erlaubt ist, sonst Grund: 'form' | 'gross' | 'stark' | 'probe'. */
export function grundUnwucht(k, n, G, liste) {
  if (!Array.isArray(liste) || liste.length !== k.scheiben.length
    || !liste.every((u) => u && Number.isFinite(u.g) && Number.isFinite(u.w) && u.g >= 0)) return 'form';
  const R = rahmen(k, n, G);
  return grundMit(R, grammGrenzen(k, n, G, R), liste);
}

/** Wie grundUnwucht, mit schon berechnetem Rahmen und Grenzen (für die Grenzsuche). */
function grundMit(R, gmax, liste) {
  if (liste.some((u, j) => u.g > gmax[j] * (1 + 1e-9))) return 'gross';
  const U = unwuchtZeiger(R, liste);
  const lag = Math.max(...[0, 1].map((s) => betrag(U.reduce((a, x, j) => add(a, { re: x.re * R.P[s][j], im: x.im * R.P[s][j] }), NULL)) / R.zw.UperLager[s]));
  if (lag > R.q1 * (1 + 1e-9)) return 'gross';
  const A0 = R.alphaM.map((z) => z.reduce((a, x, j) => add(a, mul2(x, U[j])), NULL));
  const v = Math.max(...A0.map(betrag));
  if (v > WUERFEL.pfeil[2]) return 'stark';
  // Unter 0,5 mm/s läuft er ruhig (Bereich gut): kein Probelauf nötig
  if (v > 0.5 && !R.r.every((rj, j) => probeVorschlag(R.alphaM, A0, j, rj, R.kast))) return 'probe';
  return null;
}

/**
 * Erlaubter Bereich für Scheibe j bei genau dieser Kombination (Winkel und übrige Scheiben wie in liste), Schritt
 * 0,1 g: {von, bis, oben, unten}. Jeder Wert von „von“ bis „bis“ ist erlaubt; oben/unten: Grund, der darüber bzw.
 * darunter greift. Meist ist von = 0; höher nur, wenn die übrigen Scheiben allein schon zu stark wären. Gezählt
 * wird von 0 aufwärts (nicht halbiert), so ist jeder Wert im Bereich sicher erlaubt (Rückmeldung 15.12. Punkt 5).
 * Liegt der Wunsch g außerhalb jedes Bereichs, gilt der nächste darunter, sonst der nächste darüber.
 * null: bei diesem Winkel geht gar nichts.
 */
export function grammBereich(k, n, G, liste, j, g = liste[j]?.g ?? 0) {
  if (grundUnwucht(k, n, G, liste.map((u, i) => (i === j ? { ...u, g: 0 } : u))) === 'form') return null;
  const R = rahmen(k, n, G), gmax = grammGrenzen(k, n, G, R), oben = Math.floor(gmax[j] * 10 + 1e-6);
  const ziel = Math.round(g * 10), grund = (z) => grundMit(R, gmax, liste.map((u, i) => (i === j ? { ...u, g: z / 10 } : u)));
  let start = null, unten = null, best = null;
  for (let z = 0; z <= oben + 1; z++) {
    const f = z > oben ? 'gross' : grund(z);
    if (!f && start === null) start = z;
    if (f && start !== null) {
      best = { von: start / 10, bis: (z - 1) / 10, oben: f, unten };
      if (z - 1 >= ziel) return best; // Bereich enthält den Wunsch oder liegt darüber: fertig
      start = null;
    }
    if (f) unten = f;
  }
  return best;
}

/** Rotor mit selbst festgelegter Unwucht (gleiche Form wie neuerRotor). */
export function eigenerRotor({ konfig, n, G, saat, unwucht }) {
  const g = grundUnwucht(konfig, n, G, unwucht);
  if (g) throw new Error(`Unwucht nicht erlaubt: ${g}`);
  const R = rahmen(konfig, n, G);
  return { konfig, n, G, saat, stoerung: 'keiner', ziel: R.zw, alphaModell: R.alphaM, kasten: R.kast, radien: R.r,
    wahr: unwuchtZeiger(R, unwucht), eigen: true };
}

/**
 * Gemerkter Rotor (Datei oder Browser) prüfen: {eingabe} oder {fehler: Schlüssel}. Erwartet
 * {format: 'betriebswuchtsimulation-rotor', version: 1, name, eingabe: {konfig, n, G, saat, unwucht?}}.
 */
export function pruefeGemerkt(daten) {
  const f = (s) => ({ fehler: `datei.${s}` });
  if (!daten || typeof daten !== 'object' || daten.format !== 'betriebswuchtsimulation-rotor' || daten.version !== 1) return f('format');
  const e = daten.eingabe;
  if (!e || typeof e !== 'object' || !e.konfig || !Array.isArray(e.konfig.scheiben)) return f('format');
  const scheiben = e.konfig.scheiben.map((s) => ({ z: s?.z, D: s?.D }));
  if (!scheiben.every((s) => Number.isFinite(s.z) && Number.isFinite(s.D))) return f('format');
  const konfig = { scheiben };
  if (pruefeKonfiguration(konfig).length) return f('rotor');
  if (!Number.isInteger(e.n) || e.n < GRENZEN.nUnten || e.n > GRENZEN.nOben || (e.n - GRENZEN.nUnten) % GRENZEN.nSchritt
    || e.n > drehzahlObergrenze(konfig)) return f('drehzahl');
  if (!gueteGueltig(e.G) || grundNichtWaehlbar(konfig, e.n, e.G)) return f('guete');
  if (!Number.isInteger(e.saat) || e.saat < 1 || e.saat > 2 ** 31) return f('format');
  const name = typeof daten.name === 'string' ? daten.name.slice(0, 40) : '';
  const eingabe = { konfig, n: e.n, G: e.G, saat: e.saat };
  // Gw: Wuchtgüte, mit der die verdeckte Unwucht gewürfelt wurde (fehlt, wenn gleich G)
  if (e.Gw != null) {
    if (!gueteGueltig(e.Gw) || grundNichtWaehlbar(konfig, e.n, e.Gw)) return f('guete');
    if (e.Gw !== e.G) eingabe.Gw = e.Gw;
  }
  if (e.unwucht != null) {
    const u = Array.isArray(e.unwucht) ? e.unwucht.map((x) => ({ g: x?.g, w: x?.w })) : null;
    if (grundUnwucht(konfig, e.n, e.G, u)) return f('unwucht');
    eingabe.unwucht = u;
  }
  return { name, eingabe };
}

/** Datei-Inhalt eines Rotors. */
export const alsGemerkt = (name, e) => ({ format: 'betriebswuchtsimulation-rotor', version: 1, name,
  eingabe: { konfig: { scheiben: e.konfig.scheiben.map((s) => ({ z: s.z, D: s.D })) }, n: e.n, G: e.G, saat: e.saat,
    ...(e.Gw != null && e.Gw !== e.G && !e.unwucht ? { Gw: e.Gw } : {}),
    ...(e.unwucht ? { unwucht: e.unwucht.map((u) => ({ g: u.g, w: u.w })) } : {}) } });
