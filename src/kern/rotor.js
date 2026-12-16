// Starrer Rotor auf zwei elastischen Lagern. Längen in mm, Massen in kg (intern SI),
// Unwucht in g·mm, Schwinggeschwindigkeit als Effektivwert in mm/s.
//
// Winkelregel: Loch 1 bei 0° an der Bezugsmarke, Löcher gegen den Drehsinn gezählt, Phase
// nacheilend. Messzeiger und Unwucht sind beide in dieser Richtung gezählt; dann gilt
// A = conj(H)·U (H Übertragung im üblichen e^{iΩt}-Ansatz). Siehe docs/rechenkern.md.
import { C, mul, konj, skal, add } from './komplex.js';
import { loese } from './linalg.js';

export const MASCHINE = Object.freeze({
  L: 600,            // Lagerabstand, Lager A bei z = 0, Lager B bei z = L (mm)
  wellenD: 50,       // Wellendurchmesser (mm)
  wellenUeberstand: 60, // Welle steht je Seite so weit über die Lagermitte hinaus (mm)
  scheibenB: 25,     // Scheibendicke (mm)
  rho: 7850,         // Stahl (kg/m³)
  E: 2.1e11,         // Elastizitätsmodul (N/m²)
  kLager: 1.0e7,     // Steifigkeit je Lager (N/m)
  dLager: 2000,      // Dämpfung je Lager (N·s/m)
  lochzahl: 12,
});

export const GRENZEN = Object.freeze({
  D: [100, 300], DSchritt: 10,        // Scheibendurchmesser (mm)
  z: [80, 520], zSchritt: 10,          // Scheibenmitte zwischen den Lagern (mm)
  abstandNachbar: 70,                  // Mindestabstand zweier Scheibenmitten (mm)
  spannweite: 200,                     // Mindestabstand äußerste Scheiben bei 2 und 3 Scheiben (mm)
  anzahl: [1, 3],
  nUnten: 600, nOben: 6000, nSchritt: 100, // Drehzahl (1/min)
  resonanzAbstand: 0.5,                // Drehzahl höchstens 50 % der niedrigsten Resonanz
});

/** Lochkreisradius (mm) wächst mit dem Durchmesser. */
export const lochkreisRadius = (D) => D / 2 - 20;

/** Winkel von Loch h (1 bis 12) in Grad. */
export const lochWinkel = (h) => (h - 1) * (360 / MASCHINE.lochzahl);

export const omega = (n) => (2 * Math.PI * n) / 60;

/** Prüft eine Konfiguration {scheiben: [{z, D}]}; liefert Liste der Verstöße (leer = gültig). */
export function pruefeKonfiguration(k) {
  const f = [];
  const s = k.scheiben;
  if (!Array.isArray(s) || s.length < GRENZEN.anzahl[0] || s.length > GRENZEN.anzahl[1]) return ['anzahl'];
  for (const x of s) {
    if (!Number.isFinite(x.z) || x.z < GRENZEN.z[0] - 1e-9 || x.z > GRENZEN.z[1] + 1e-9) f.push('lage');
    if (!Number.isFinite(x.D) || x.D < GRENZEN.D[0] - 1e-9 || x.D > GRENZEN.D[1] + 1e-9) f.push('durchmesser');
  }
  const z = s.map((x) => x.z).sort((a, b) => a - b);
  for (let i = 1; i < z.length; i++) if (z[i] - z[i - 1] < GRENZEN.abstandNachbar - 1e-9) f.push('nachbar');
  if (z.length >= 2 && z[z.length - 1] - z[0] < GRENZEN.spannweite - 1e-9) f.push('spannweite');
  return f;
}

/** Masse (kg), Schwerpunkt (mm), Jt um den Schwerpunkt und Jp (kg·m²). */
export function masseneigenschaften(k) {
  const M = MASCHINE, mm = 1e-3;
  const teile = [];
  const lw = (M.L + 2 * M.wellenUeberstand) * mm, rw = (M.wellenD / 2) * mm;
  const mw = M.rho * Math.PI * rw * rw * lw;
  teile.push({ m: mw, z: M.L / 2, jt: (mw * (3 * rw * rw + lw * lw)) / 12, jp: (mw * rw * rw) / 2 });
  for (const s of k.scheiben) {
    const r = (s.D / 2) * mm, b = M.scheibenB * mm;
    const m = M.rho * Math.PI * r * r * b;
    teile.push({ m, z: s.z, jt: (m * (3 * r * r + b * b)) / 12, jp: (m * r * r) / 2 });
  }
  const m = teile.reduce((a, t) => a + t.m, 0);
  const zS = teile.reduce((a, t) => a + t.m * t.z, 0) / m;
  const jt = teile.reduce((a, t) => a + t.jt + t.m * ((t.z - zS) * mm) ** 2, 0);
  const jp = teile.reduce((a, t) => a + t.jp, 0);
  return { m, zS, jt, jp };
}

/** Steifigkeits- und Dämpfungsmatrix in (Verschiebung am Schwerpunkt, Kippung). */
function lagerMatrizen(zS) {
  const M = MASCHINE, a = [(0 - zS) * 1e-3, (M.L - zS) * 1e-3];
  const mat = (c) => [[2 * c, c * (a[0] + a[1])], [c * (a[0] + a[1]), c * (a[0] ** 2 + a[1] ** 2)]];
  return { K: mat(M.kLager), D: mat(M.dLager), a };
}

/**
 * Einflussmatrix des Modells bei Drehzahl n: 2×m, Eintrag (Lager s, Ebene j) in
 * mm/s (Effektivwert) je g·mm, nacheilende Phase, Löcher gegen den Drehsinn.
 * Kreiselwirkung für synchronen Gleichlauf: wirksames Kippträgheitsmoment Jt − Jp.
 * ebenenZ: Lagen der Ebenen (mm), Standard die Scheibenmitten.
 */
export function modellEinfluss(k, n, ebenenZ = k.scheiben.map((s) => s.z)) {
  const W = omega(n), { m, zS, jt, jp } = masseneigenschaften(k);
  const { K, D, a } = lagerMatrizen(zS);
  const Mm = [[m, 0], [0, jt - jp]];
  const S = [0, 1].map((i) => [0, 1].map((j) => C(K[i][j] - W * W * Mm[i][j], W * D[i][j])));
  return [0, 1].map((s) => ebenenZ.map((z) => {
    // Kraft und Moment einer Unwucht von 1 g·mm (= 1e-6 kg·m) in Ebene z, e^{iΩt}-Ansatz
    const hebel = (z - zS) * 1e-3;
    const F = [C(W * W * 1e-6), C(W * W * 1e-6 * hebel)];
    const x = loese(S, F);
    const weg = add(x[0], skal(x[1], a[s]));          // m
    const v = mul(C(0, W), weg);                       // m/s, Scheitelwert
    return skal(konj(v), 1e3 / Math.SQRT2);            // mm/s eff, nacheilend
  }));
}

/** Resonanzen (1/min): Starrkörper-Gleichlauf und Wellenbiegung (Dunkerley, mit Lagernachgiebigkeit). */
export function resonanzen(k) {
  const { m, zS, jt, jp } = masseneigenschaften(k);
  const { K } = lagerMatrizen(zS);
  const J = jt - jp;
  const starr = [];
  // det(K − λ·diag(m, J)) = 0 → m·J·λ² − (K11·J + K22·m)·λ + det K = 0
  const a2 = m * J, a1 = -(K[0][0] * J + K[1][1] * m), a0 = K[0][0] * K[1][1] - K[0][1] ** 2;
  if (Math.abs(a2) < 1e-15) starr.push(a0 / -a1);
  else {
    const disk = Math.sqrt(a1 * a1 - 4 * a2 * a0);
    starr.push((-a1 - disk) / (2 * a2), (-a1 + disk) / (2 * a2));
  }
  const zuN = (lam) => (Math.sqrt(lam) * 60) / (2 * Math.PI);
  const starrN = starr.filter((l) => l > 0).map(zuN).sort((x, y) => x - y);
  // Biegung: Welle gelenkig auf starren Lagern, Scheiben als Punktmassen, Dunkerley.
  const M = MASCHINE, L = M.L * 1e-3, EI = (M.E * Math.PI * (M.wellenD * 1e-3) ** 4) / 64;
  const mu = M.rho * Math.PI * ((M.wellenD / 2) * 1e-3) ** 2;
  let flex = 1 / ((Math.PI / L) ** 4 * (EI / mu));
  for (const s of k.scheiben) {
    const x = s.z * 1e-3, ms = M.rho * Math.PI * ((s.D / 2) * 1e-3) ** 2 * M.scheibenB * 1e-3;
    flex += (ms * x * x * (L - x) ** 2) / (3 * EI * L);
  }
  // Lagernachgiebigkeit in Reihe (Dunkerley): niedrigste Starrkörperform plus Biegung
  const biegungStarr = 1 / Math.sqrt(1 / (1 / flex) + 1 / ((starrN[0] * 2 * Math.PI) / 60) ** 2);
  return { starr: starrN, biegung: zuN(1 / flex), biegungMitLagern: (biegungStarr * 60) / (2 * Math.PI) };
}

/** Obergrenze der Drehzahl (1/min): sicher starr und weit unter jeder Resonanz. */
export function drehzahlObergrenze(k) {
  const r = resonanzen(k);
  const tief = Math.min(...r.starr, r.biegungMitLagern);
  const g = Math.floor((GRENZEN.resonanzAbstand * tief) / GRENZEN.nSchritt) * GRENZEN.nSchritt;
  return Math.min(GRENZEN.nOben, g);
}
