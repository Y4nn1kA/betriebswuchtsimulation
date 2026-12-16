// Zulässige Restunwucht nach Wuchtgüte, Aufteilung auf die Lagerebenen, Urteil und Zielkreise.
// Urteil: Die aus der Messung geschätzte Restunwucht wird nach dem Hebelgesetz in die Lagerebenen
// A und B übertragen und dort mit U_per,A und U_per,B verglichen. Das ist für 1, 2 und 3 Ebenen
// eindeutig, weil beim starren Rotor nur resultierende Kraft und Moment zählen.
import { betrag, NULL, add, skal } from './komplex.js';
import { matVek, pseudoInverse } from './linalg.js';
import { MASCHINE, GRENZEN, masseneigenschaften, omega, modellEinfluss,
  drehzahlObergrenze, lochkreisRadius } from './rotor.js';

export const WUCHTGUETEN = Object.freeze([
  { G: 6.3, beispiel: 'Lüfter, Pumpe' },
  { G: 2.5, beispiel: 'Elektromotor, Turbine' },
  { G: 1, beispiel: 'Antrieb einer Schleifmaschine' },
]);

/** Kleinster Zielkreis (mm/s), der sich noch sicher vom Messrauschen abhebt. */
export const ZIELKREIS_MIN = 0.01;

/** U_per in g·mm: 1000·G·m/Ω (G in mm/s, m in kg). */
export function zulRestunwucht(G, m, n) {
  if (!(G > 0 && m > 0 && n > 0)) throw new Error('G, m und n müssen positiv sein');
  return (1000 * G * m) / omega(n);
}

/** Aufteilung auf Lager A und B nach Lage des Schwerpunkts, Grenzen 0,7 und 0,3 (Innenbord). */
export function aufteilenLager(Uper, zS) {
  const L = MASCHINE.L;
  let A = (Uper * (L - zS)) / L, B = (Uper * zS) / L;
  A = Math.min(Math.max(A, 0.3 * Uper), 0.7 * Uper);
  B = Math.min(Math.max(B, 0.3 * Uper), 0.7 * Uper);
  return [A, B];
}

/** Hebelmatrix P (2×m, reell): Unwucht in Ebene j → Ersatzunwucht in Lagerebene A und B. */
export const hebelMatrix = (k) => [
  k.scheiben.map((s) => (MASCHINE.L - s.z) / MASCHINE.L),
  k.scheiben.map((s) => s.z / MASCHINE.L),
];

/** Gewichte der Minimum-Norm-Lösung: kleinste Summe der Massenquadrate (g), u_j = m_j·r_j. */
export const massenGewichte = (k) => k.scheiben.map((s) => lochkreisRadius(s.D) ** 2);

/** Γ (2×2): Messzeiger an A und B → Ersatz-Restunwucht in den Lagerebenen (g·mm). */
export function gammaMatrix(alpha, k) {
  const Pi = pseudoInverse(alpha, massenGewichte(k));      // m×2
  const P = hebelMatrix(k);
  return P.map((zeile) => [0, 1].map((c) => zeile.reduce((s, p, j) => add(s, skal(Pi[j][c], p)), NULL)));
}

/** Ziel der Wuchtung für Konfiguration, Drehzahl, Wuchtgüte. */
export function ziel(k, n, G) {
  const { m, zS } = masseneigenschaften(k);
  const Uper = zulRestunwucht(G, m, n);
  const [UA, UB] = aufteilenLager(Uper, zS);
  const P = hebelMatrix(k), mz = k.scheiben.length;
  // je Ebene: so, dass auch die Summe aller Ebenen in jeder Lagerebene im Rahmen bleibt
  const jeEbene = k.scheiben.map((_, j) => Math.min(UA / Math.max(P[0][j], 1e-9), UB / Math.max(P[1][j], 1e-9)) / mz);
  return { m, zS, Uper, UperLager: [UA, UB], UperEbene: jeEbene };
}

/** Restunwucht in den Lagerebenen aus Messzeigern A (Länge 2) und Urteil. */
export function urteil(alpha, A, k, zielwerte) {
  const b = matVek(gammaMatrix(alpha, k), A);
  const verhaeltnis = b.map((x, s) => betrag(x) / zielwerte.UperLager[s]);
  // lagerOk: je Lager im Ziel (eine Quelle für Haken und Balken); erreicht nur, wenn beide Lager im Ziel sind
  const lagerOk = verhaeltnis.map((v) => v <= 1);
  return { restLager: b, verhaeltnis, lagerOk, erreicht: lagerOk.every(Boolean) };
}

/**
 * Zielkreise (mm/s) je Messstelle, innen bedeutet immer „Ziel erreicht“: Radien r_s so, dass
 * Σ_s |Γ_ts|·r_s ≤ U_per,t für beide Lagerebenen t (Dreiecksungleichung mit demselben Γ wie im
 * Urteil). Form der Kreise wie die größte Schwingung, die eine zulässige Restunwucht am Sensor
 * erzeugen kann (Modell-β), verkleinert um den Faktor c ≤ 1. alpha: im Urlauf das Modell,
 * nach den Probeläufen die gemessenen Koeffizienten.
 */
export function zielkreise(k, n, zielwerte, alpha = modellEinfluss(k, n)) {
  const beta = modellEinfluss(k, n, [0, MASCHINE.L]);
  const w = beta.map((z) => betrag(z[0]) * zielwerte.UperLager[0] + betrag(z[1]) * zielwerte.UperLager[1]);
  const G = gammaMatrix(alpha, k);
  const c = Math.min(1, ...[0, 1].map((t) => zielwerte.UperLager[t] / (betrag(G[t][0]) * w[0] + betrag(G[t][1]) * w[1])));
  return w.map((x) => x * c);
}

/** Erlaubter Drehzahlbereich [nMin, nMax] (1/min) oder null, wenn die Wuchtgüte hier nicht passt. */
export function drehzahlBereich(k, G) {
  const nMax = drehzahlObergrenze(k);
  for (let n = GRENZEN.nUnten; n <= nMax; n += GRENZEN.nSchritt) {
    const r = zielkreise(k, n, ziel(k, n, G));
    if (Math.min(...r) >= ZIELKREIS_MIN) return [n, nMax];
  }
  return null;
}
