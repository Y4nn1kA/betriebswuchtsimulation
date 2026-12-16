// Einflusskoeffizientenverfahren: Koeffizienten aus Probeläufen, Ausgleich für 1 bis 3 Ebenen,
// Wirkung und Vorschlag der Probemasse, Vorhersage.
import { sub, div, betrag, winkel, add, neg, mul, winkelAbstand } from './komplex.js';
import { matVek, loeseAllgemein } from './linalg.js';
import { massenGewichte, ZIELKREIS_MIN } from './toleranz.js';

/** Größte zulässige Schwingung in einem Lauf mit Probemasse (mm/s eff). */
export const V_GEFAHR = 4.5;
/** 30/30-Regel und Sicherheitsfaktor des Vorschlags (Zeigerverschiebung relativ zu |A0|). */
export const WIRKUNG = Object.freeze({ betrag: 0.3, winkel: 30, vorschlag: 1.0 });

/** Spalte j der Einflussmatrix: (A_j − A0)/T_j je Messstelle (T in g·mm, komplex). */
export const einflussSpalte = (A0, Aj, T) => A0.map((a0, s) => div(sub(Aj[s], a0), T));

/** Einflussmatrix aus Spalten (Messstellen × Ebenen). */
export const einflussMatrix = (spaltenListe) => spaltenListe[0].map((_, s) => spaltenListe.map((sp) => sp[s]));

/**
 * Ausgleich U (g·mm je Ebene) aus α·U = −A.
 * n > m: kleinste Quadrate; n = m: exakt; n < m: kleinste Summe der Massenquadrate
 * (Gewichte aus der Konfiguration k; ohne k ungewichtet).
 */
export function ausgleich(alpha, A, k = null) {
  const n = alpha.length, m = alpha[0].length;
  const U = loeseAllgemein(alpha, A.map(neg), k ? massenGewichte(k) : null);
  const methode = n > m ? 'kleinste Quadrate' : n === m ? 'exakt' : 'kleinste Quadratsumme der Massen';
  return { U, methode, rest: vorhersage(A, alpha, U) };
}

/** Vorhergesagte Schwingung nach Änderung ΔU: A + α·ΔU. */
export const vorhersage = (A, alpha, dU) => matVek(alpha, dU).map((x, s) => add(A[s], x));

/**
 * Wirkung der Probemasse je Messstelle: Betragsänderung (relativ) und Phasenänderung (Grad).
 * Erfüllt, wenn an mindestens einer Messstelle, deren Änderung sich vom Rauschen abhebt
 * (|A1 − A0| ≥ 0,01 mm/s), der Betrag um ≥ 30 % oder die Phase um ≥ 30° springt.
 */
export function wirkungProbemasse(A0, A1) {
  const st = A0.map((a0, s) => {
    const b0 = betrag(a0), b1 = betrag(A1[s]);
    const relBetrag = b0 > 0 ? (b1 - b0) / b0 : Infinity;
    const dPhase = winkelAbstand(winkel(A1[s]), winkel(a0));
    const tragfaehig = betrag(sub(A1[s], a0)) >= ZIELKREIS_MIN;
    const ok = tragfaehig && (Math.abs(relBetrag) >= WIRKUNG.betrag || dPhase >= WIRKUNG.winkel);
    return { relBetrag, dPhase, tragfaehig, ok };
  });
  return { messstellen: st, erfuellt: st.some((x) => x.ok) };
}

/**
 * Probemasse (g·mm, Betrag) für Ebene j aus dem Modell: An der Messstelle, an der sie am stärksten
 * wirkt, verschiebt sie den Zeiger um den größten Urlaufzeiger (Faktor 1,0). Damit ist jeder
 * Koeffizient deutlich größer als die Streuung, auch wenn ein Urlaufzeiger fast null ist, und die
 * 30/30-Regel gilt dort in jeder Winkellage (dafür genügt 0,66).
 */
export function probemasseBetrag(alphaModell, A0, j) {
  const bMax = Math.max(...A0.map(betrag));
  const aMax = Math.max(...alphaModell.map((z) => betrag(z[j])));
  if (bMax < ZIELKREIS_MIN || aMax === 0) throw new Error('keine Messstelle hebt sich vom Rauschen ab');
  return (WIRKUNG.vorschlag * bMax) / aMax;
}

/** Schlimmste Schwingung (mm/s) einer Probemasse T (g·mm) in Ebene j, über alle Winkellagen. */
export const probelaufSchlimmstenfalls = (alphaModell, A0, j, T) =>
  Math.max(...A0.map((a0, s) => betrag(a0) + betrag(alphaModell[s][j]) * T));

/** Probemasse mit konkretem Winkel: ist sie sicher? (Modellvorhersage ≤ V_GEFAHR) */
export function probemasseSicher(alphaModell, A0, j, Tz) {
  const A1 = A0.map((a0, s) => add(a0, mul(alphaModell[s][j], Tz)));
  return Math.max(...A1.map(betrag)) <= V_GEFAHR;
}

