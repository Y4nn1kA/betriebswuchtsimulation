// Messkette: Zeitsignal an A und B mit Bezugsmarke, Auswertung über ganze Umdrehungen
// (Ordnungsanalyse), 1×-Anteil, Spektrum, Prüfungen. Zeiger: Effektivwert mm/s, Phase nacheilend.
import { C, betrag, konj, skal, zeiger, mul, winkelAbstand, winkel, summe } from './komplex.js';

export const MESSUNG = Object.freeze({
  umdrehungen: 16,          // ausgewertete ganze Umdrehungen je Messung
  abtastungJeUmdrehung: 256, // Zeitsignal
  punkteJeUmdrehung: 64,    // nach Umtastung auf gleiche Winkelschritte
  rauschen: 0.05,           // Sensorrauschen je Abtastwert (mm/s, Standardabweichung)
  verstaerkung: 0.003,      // Streuung des Betrags von Messung zu Messung (relativ)
  phase: 0.3,               // Streuung der Phase von Messung zu Messung (Grad)
  drehzahlMittel: 0.002,    // Abweichung der mittleren Drehzahl (relativ)
  drehzahlWelle: 0.004,     // langsame Drehzahlschwankung (relativ, Amplitude)
  anteilMin: 0.8,           // 1×-Anteil an der Schwingungsenergie
  kleinerPfeil: 0.15,       // Pfeil (mm/s eff) darunter: Prüfungen im Probelauf gehen im Rauschen unter
  betragStreuung: 0.05, winkelStreuung: 5, // Genauigkeit über drei Messungen
  untergrenze: 0.01,        // Streuung darunter (mm/s) gilt immer als stabil: Anzeigegenauigkeit üblicher Messgeräte (fachbezug.md)
});

/** Oberschwingungen relativ zum 1×-Anteil je Fall. */
const FAELLE = {
  keiner: { harm: [0.04, 0.02], jitter: [0, 0] },
  ausrichtung: { harm: [1.5, 0.15], jitter: [0, 0] },
  // lose Lagerung: viele kleine Vielfache, aber vor allem streuen Betrag und Winkel von Messung zu Messung
  lose: { harm: [0.2, 0.15, 0.12, 0.09, 0.07], jitter: [0.15, 15] },
};
export const STOERFAELLE = Object.freeze(Object.keys(FAELLE));

/**
 * Erzeugt eine Messung. zeiger: [A, B] (komplex, 1×, eff, nacheilend).
 * opt.stoerung: 'keiner' | 'ausrichtung' | 'lose'; opt.ideal: ohne Rauschen und Streuung.
 */
export function erzeugeMessung(zeigerAB, n, rng, opt = {}) {
  const M = MESSUNG, fall = FAELLE[opt.stoerung ?? 'keiner'];
  const ideal = !!opt.ideal;
  const W0 = (2 * Math.PI * n) / 60;
  const mittel = 1 + (ideal ? 0 : M.drehzahlMittel * rng.normal());
  const welle = M.drehzahlWelle, Tw = rng.zwischen(0.4, 1.5) * (60 / n) * 8, ph = rng.zwischen(0, 2 * Math.PI);
  const theta0 = rng.zwischen(0, 2 * Math.PI);
  const theta = (t) => theta0 + W0 * mittel * t - (W0 * welle * Tw / (2 * Math.PI)) * (Math.cos(2 * Math.PI * t / Tw + ph) - Math.cos(ph));
  const T = (60 / n) * (M.umdrehungen + 2);
  const fs = (M.abtastungJeUmdrehung * n) / 60, N = Math.ceil(T * fs);
  const zeit = Float64Array.from({ length: N }, (_, i) => i / fs);
  // Bezugsmarke: Zeitpunkte mit θ = 2πk (Bisektion, θ steigt streng)
  const marken = [];
  for (let k = Math.ceil(theta0 / (2 * Math.PI)); ; k++) {
    let lo = 0, hi = T;
    if (theta(hi) < 2 * Math.PI * k) break;
    for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (theta(m) < 2 * Math.PI * k) lo = m; else hi = m; }
    marken.push((lo + hi) / 2);
  }
  const signale = zeigerAB.map((A1) => {
    let A = A1;
    if (!ideal) {
      const [gj, pj] = fall.jitter;
      const g = 1 + M.verstaerkung * rng.normal() + Math.max(-1.5, Math.min(1.5, rng.normal())) * gj;
      A = mul(A1, zeiger(g, M.phase * rng.normal() + pj * rng.normal()));
    }
    const ordn = [{ k: 1, A }];
    fall.harm.forEach((h, i) => ordn.push({ k: i + 2, A: zeiger(h * betrag(A1), ideal ? 37 * (i + 1) : rng.zwischen(0, 360)) }));
    return Float64Array.from(zeit, (t) => {
      const th = theta(t);
      let s = 0;
      for (const o of ordn) s += Math.SQRT2 * (o.A.re * Math.cos(o.k * th) + o.A.im * Math.sin(o.k * th));
      return ideal ? s : s + M.rauschen * rng.normal();
    });
  });
  return { n, fs, zeit, marken, signale };
}

/** Umtastung auf gleiche Winkelschritte zwischen aufeinanderfolgenden Marken. */
function umtasten(sig, fs, marken, R, P) {
  const out = new Float64Array(R * P);
  for (let r = 0; r < R; r++) {
    const t0 = marken[r], t1 = marken[r + 1];
    for (let p = 0; p < P; p++) {
      const x = (t0 + ((t1 - t0) * p) / P) * fs, i = Math.floor(x), f = x - i;
      out[r * P + p] = sig[i] * (1 - f) + sig[i + 1] * f;
    }
  }
  return out;
}

/** FFT (Radix 2, iterativ) eines reellen Signals, Bins 0 bis N/2, Scheitelwert-Skalierung 2/N. */
function dft(x) {
  const N = x.length;
  if (N & (N - 1)) throw new Error('Länge muss Zweierpotenz sein');
  const re = Float64Array.from(x), im = new Float64Array(N);
  for (let i = 1, j = 0; i < N; i++) {
    let bit = N >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) { [re[i], re[j]] = [re[j], re[i]]; }
  }
  for (let len = 2; len <= N; len <<= 1) {
    const w = (-2 * Math.PI) / len, half = len >> 1;
    for (let i = 0; i < N; i += len) {
      for (let k = 0; k < half; k++) {
        const c = Math.cos(w * k), s = Math.sin(w * k), a = i + k, b = a + half;
        const tr = re[b] * c - im[b] * s, ti = re[b] * s + im[b] * c;
        re[b] = re[a] - tr; im[b] = im[a] - ti; re[a] += tr; im[a] += ti;
      }
    }
  }
  const out = [];
  for (let b = 0; b <= N / 2; b++) out.push(C((re[b] * 2) / N, (im[b] * 2) / N));
  return out;
}

/** Auswertung einer Messung: 1×-Zeiger je Kanal, Spektrum (eff, mm/s über Ordnung), 1×-Anteil. */
export function auswerten(mess) {
  const R = Math.min(MESSUNG.umdrehungen, mess.marken.length - 1), P = MESSUNG.punkteJeUmdrehung;
  if (R < 1) throw new Error('keine ganze Umdrehung');
  let e1 = 0, eGes = 0, effMax = 0;
  const gesamt = [];
  const kanaele = mess.signale.map((s) => {
    const X = dft(umtasten(s, mess.fs, mess.marken, R, P));
    const x1 = X[R];
    let e = 0;
    for (let b = 1; b < X.length; b++) e += betrag(X[b]) ** 2;
    eGes += e;
    effMax = Math.max(effMax, Math.sqrt(e / 2));
    gesamt.push(Math.sqrt(e / 2));
    e1 += betrag(x1) ** 2;
    return {
      zeiger: skal(konj(x1), Math.SQRT1_2),
      spektrum: X.map((x, b) => ({ ordnung: b / R, betrag: (b === 0 ? betrag(x) / 2 : betrag(x) * Math.SQRT1_2) })),
    };
  });
  const anteil = eGes > 0 ? e1 / eGes : 1;
  // Wo die Prüfung gilt (Ausgangsmessung, Extrafälle, Probelauf), entscheidet SPEC; hier nur der Befund.
  const unwuchtTypisch = anteil >= MESSUNG.anteilMin;
  return { zeiger: kanaele.map((k) => k.zeiger), spektren: kanaele.map((k) => k.spektrum), anteil, effektivwert: effMax,
    gesamt, drehzahl: drehzahlAusMarken(mess.marken.slice(0, R + 1)), unwuchtTypisch };
}

/** Drehzahl (1/min) aus den Abständen der Bezugsmarke: Mittel, kleinste und größte je Umdrehung. */
export function drehzahlAusMarken(marken) {
  const n = marken.slice(1).map((t, i) => 60 / (t - marken[i]));
  const mittel = (60 * (marken.length - 1)) / (marken.at(-1) - marken[0]);
  return { mittel, min: Math.min(...n), max: Math.max(...n) };
}

/** Genauigkeit über mehrere Messungen je Kanal: Mittelwert, größte Abweichung, Haken „stabil“. */
export function genauigkeit(zeigerListe) {
  const kanaele = zeigerListe[0].map((_, s) => {
    const z = zeigerListe.map((m) => m[s]);
    const mittel = skal(summe(z), 1 / z.length), b = betrag(mittel);
    const dB = Math.max(...z.map((x) => Math.abs(betrag(x) - b)));
    const dW = Math.max(...z.map((x) => winkelAbstand(winkel(x), winkel(mittel))));
    const absolut = Math.max(...z.map((x) => betrag(C(x.re - mittel.re, x.im - mittel.im))));
    const stabil = absolut <= MESSUNG.untergrenze ||
      (dB <= MESSUNG.betragStreuung * b && dW <= MESSUNG.winkelStreuung);
    return { mittel, betragAbw: b > 0 ? dB / b : 0, winkelAbw: dW, stabil };
  });
  return { kanaele, mittel: kanaele.map((k) => k.mittel), stabil: kanaele.every((k) => k.stabil) };
}
