// Ein Fall: Rotor würfeln (verdeckte Unwucht), messen, und die Musterlösung des ganzen Ablaufs.
import { C, add, sub, betrag, NULL } from './komplex.js';
import { zufall } from './zufall.js';
import { zielkreise, urteil } from './toleranz.js';
import { erzeugeMessung, auswerten, genauigkeit } from './messkette.js';
import { einflussSpalte, einflussMatrix, ausgleich, vorhersage, wirkungProbemasse } from './wuchten.js';
import { wuerfeln, rahmen, ruhigeUnwucht, probeVorschlag, probeSchlimmstenfalls, PROBE } from './wuerfel.js';
import { bewerteAusgang, ausgangUrteil } from './bereich.js';
import * as loecher from './loecher.js';

export { WUERFEL } from './wuerfel.js';
/** Extrafälle „Was wäre, wenn …?“ (gleicher Rotor, gleiche Drehzahl). */
export const EXTRAFAELLE = Object.freeze(['ausrichtung', 'lose', 'ruhig']);
// Abbruch „Ursache prüfen“ nur, wenn die Messung deutlich von der Erwartung aus den gesetzten Gewichten abweicht
// (an einem Lager mehr als abweichRel der erwarteten Änderung plus abweichAbs mm/s) UND es schlechter wurde als im
// Lauf davor (Faktor schlechter; der erste Kontrolllauf hat kein Davor). Weicht sie stark ab (mehr als 80 % der erwarteten
// Änderung, abweichStark; etwa „die Korrektur zeigt keine Wirkung“), sofort. Schlecht gesetzte Gewichte allein sind kein Abbruchgrund (Rückmeldung
// 15.12. Punkt 6): Messung und Erwartung stimmen dann überein. Gemessen über 7392 Fälle der Matrix: Abweichung
// höchstens 2,5 % der Änderung (Musterlösung), 57 % (Nutzerweg mit gerade noch wirksamer Probemasse).
export const ABLAUF = Object.freeze({ messungen: 3, korrekturMax: 6, abweichRel: 0.2, abweichStark: 0.8, abweichAbs: 0.05, schlechter: 1.1 });

/** Weicht die Messung eines Kontroll- oder Korrekturlaufs deutlich (stark: rel = abweichStark) von der Erwartung ab? */
export const weichtAb = (k, Aref, rel = ABLAUF.abweichRel) => k.messung.mittel.some((g, s) =>
  betrag(sub(g, k.vorhersage[s])) > rel * betrag(sub(k.vorhersage[s], Aref[s])) + ABLAUF.abweichAbs);

/** Abbruch „Ursache prüfen“: stark abweichend, oder deutlich abweichend und schlechter als der Lauf davor (v: größtes Verhältnis). */
export const ursachePruefen = (k, Aref, v, vorher) =>
  weichtAb(k, Aref, ABLAUF.abweichStark) || (weichtAb(k, Aref) && v > ABLAUF.schlechter * vorher);

/** Neuer Rotor im Hauptweg: verdeckte Unwucht je Scheibe (g·mm), gewürfelt nach der Rangfolge in SPEC. */
export function neuerRotor({ konfig, n, G, saat }) {
  const { R, U } = wuerfeln({ konfig, n, G, saat });
  return { konfig, n, G, saat, stoerung: 'keiner', ziel: R.zw, alphaModell: R.alphaM, kasten: R.kast, radien: R.r, wahr: U };
}

/** Extrafall zum selben Rotor: Störung im Signal oder kleine Unwucht. Saat so gesucht, dass genau ein Prüfpunkt fällt. */
export function extrafall(rotor, art) {
  if (!EXTRAFAELLE.includes(art)) throw new Error('Extrafall unbekannt');
  const soll = { ausrichtung: 'drehtakt', lose: 'wiederholbar' }[art];
  for (let v = 0; v < 50; v++) {
    const rng = zufall(rotor.saat * 31 + 7 * EXTRAFAELLE.indexOf(art) + 1000 * v);
    const r2 = art === 'ruhig'
      ? { ...rotor, wahr: ruhigeUnwucht(rahmen(rotor.konfig, rotor.n, rotor.G), rng), extrafall: art }
      : { ...rotor, stoerung: art, extrafall: art };
    const l = ausgangsmessung(r2, rng), b = l.bewertung;
    const fallend = b.punkte.filter((p) => !p.ok).map((p) => p.id);
    if (art === 'ruhig' ? b.bereich === 'gut' : fallend.length === 1 && fallend[0] === soll && b.bereich !== 'gut') return { rotor: r2, lauf: l };
  }
  throw new Error('Extrafall nicht darstellbar');
}

const mul2 = (a, b) => C(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);

/** Wahre 1×-Schwingung an A und B für eine Belegung je Scheibe. */
export function wahreSchwingung(rotor, belegungen) {
  const U = rotor.wahr.map((u, j) => add(u, loecher.summe(belegungen[j], rotor.radien[j])));
  return rotor.alphaModell.map((z) => z.reduce((a, x, j) => add(a, mul2(x, U[j])), NULL));
}

/** Ein Messlauf: drei Messungen, Mittelwert, 1×-Anteil und Genauigkeit. */
export function messlauf(rotor, belegungen, rng, anzahl = ABLAUF.messungen) {
  const A = wahreSchwingung(rotor, belegungen);
  let roh = null;
  const einzel = Array.from({ length: anzahl }, () => {
    const m = erzeugeMessung(A, rotor.n, rng, { stoerung: rotor.stoerung ?? 'keiner' });
    roh ??= m;
    return auswerten(m);
  });
  const gen = genauigkeit(einzel.map((e) => e.zeiger));
  // roh: Zeitsignal der ersten Messung, nur für die Anzeige
  return { einzel, mittel: gen.mittel, stabil: gen.stabil, unwuchtTypisch: einzel.every((e) => e.unwuchtTypisch), genauigkeit: gen, roh };
}

// ---- Schritte des Ablaufs (gleich für Musterlösung, Szenario-Matrix und Oberfläche) ----

const leerAlle = (rotor) => rotor.konfig.scheiben.map(() => loecher.leer());
const summen = (rotor, bel) => bel.map((b, j) => loecher.summe(b, rotor.radien[j]));

/** Ausgangsmessung ohne Gewichte: Messung, Bereich und Eingangsprüfung. Kein Modellwissen. */
export function ausgangsmessung(rotor, rng) {
  const bel = leerAlle(rotor), messung = messlauf(rotor, bel, rng), bewertung = bewerteAusgang(messung);
  return { art: 'ausgang', belegungen: bel, messung, bewertung, ausgang: ausgangUrteil(bewertung) };
}

/** Nach dem letzten Probelauf: geschätzte Restunwucht, Urteil und Zielkreis aus den gemessenen Koeffizienten. */
export function nachProbe(rotor, alpha, A0) {
  const u = urteil(alpha, A0, rotor.konfig, rotor.ziel);
  return { urteil: u, zielkreise: zielkreise(rotor.konfig, rotor.n, rotor.ziel, alpha), schonImZiel: u.erreicht };
}

/** Probelauf: Gewichte in Loch (1 bis 12) der Scheibe j. Liefert Wirkung und Einflussspalte. */
export function probelauf(rotor, A0, j, gewichte, loch, rng) {
  const bel = leerAlle(rotor); bel[j][loch - 1] = [...gewichte];
  const T = summen(rotor, bel)[j], messung = messlauf(rotor, bel, rng);
  return { art: 'probelauf', ebene: j, belegungen: bel, T, messung, wirkung: wirkungProbemasse(A0, messung.mittel),
    spalte: einflussSpalte(A0, messung.mittel, T) };
}

/** Ist die Probemasse sicher? Schlimmster Fall über alle Löcher ≤ 4,5 mm/s (unabhängig vom gewählten Loch). */
export const probeSicher = (rotor, A0, j, gewichte) =>
  probeSchlimmstenfalls(rotor.alphaModell, A0, j, gewichte.reduce((a, b) => a + b, 0) * rotor.radien[j]) <= PROBE.grenze;

/** Vorschlag der Simulation für die Probemasse der Ebene j (Gewichte). */
export const probeVorschlagFuer = (rotor, A0, j) => probeVorschlag(rotor.alphaModell, A0, j, rotor.radien[j], rotor.kasten);

/** Gewichte für eine Sollunwucht je Scheibe planen (Ergänzen, sonst Umbau). */
export function setzen(rotor, soll, belAlt) {
  const plan = soll.map((u, j) => loecher.planen(u, rotor.radien[j], rotor.kasten, belAlt[j], rotor.ziel.UperEbene[j] / 2));
  return { belegungen: plan.map((p) => p.belegung), umbau: plan.some((p) => p.umbau) };
}

/** Kontroll- oder Korrekturlauf: Vorhersage aus Aref und Änderung der Belegung, Messung, Urteil. */
export function kontrolllauf(rotor, alpha, Aref, belAlt, belNeu, rng, art = 'kontrolllauf') {
  const dU = summen(rotor, belNeu).map((u, j) => sub(u, summen(rotor, belAlt)[j]));
  const messung = messlauf(rotor, belNeu, rng);
  return { art, belegungen: belNeu, messung, vorhersage: vorhersage(Aref, alpha, dU),
    urteil: urteil(alpha, messung.mittel, rotor.konfig, rotor.ziel), geaendert: dU.some((d) => betrag(d) > 0),
    zielkreise: zielkreise(rotor.konfig, rotor.n, rotor.ziel, alpha) };
}

/** Neue Sollsumme je Scheibe nach einem Kontrolllauf: gesetzte Summe + Feinkorrektur. */
export function korrekturSoll(rotor, alpha, A, bel) {
  const d = ausgleich(alpha, A, rotor.konfig).U;
  return summen(rotor, bel).map((u, j) => add(u, d[j]));
}

/** Probemassenwahl der Musterlösung: Vorschlag, zufälliges Loch, bei zu schwach das nächstschwerere sichere Gewicht. */
export function probeMuster(rotor, A0, j, rng, versuch) {
  const v = probeVorschlagFuer(rotor, A0, j);
  if (!v) return null;
  const stapel = loecher.alleStapel(rotor.kasten), m0 = v.reduce((a, b) => a + b, 0);
  const g = stapel.filter((s) => s.reduce((a, b) => a + b, 0) >= m0 * 1.6 ** versuch - 1e-12)[0];
  if (!g || !probeSicher(rotor, A0, j, g)) return null;
  return { gewichte: [...g], loch: 1 + Math.floor(rng.gleich() * 12) };
}

/**
 * Ganzer Ablauf. strategie.probe(rotor, A0, j, rng, versuch) → {gewichte, loch} | null;
 * strategie.verstellen(belegungen, rng, lauf) → tatsächlich gesetzte Belegung (Standard: wie geplant).
 */
export function ablauf(rotor, saat = rotor.saat + 1, strategie = {}) {
  const probe = strategie.probe ?? probeMuster, verstellen = strategie.verstellen ?? ((b) => b);
  const rng = zufall(saat), m = rotor.konfig.scheiben.length, laeufe = [];
  const l0 = ausgangsmessung(rotor, rng), A0 = l0.messung.mittel;
  laeufe.push(l0);
  if (l0.ausgang === 'ursache') return { laeufe, ergebnis: 'nicht wuchten' };
  if (l0.ausgang === 'ruhig') return { laeufe, ergebnis: 'laeuft ruhig' };
  const spalten = [];
  for (let j = 0; j < m; j++) {
    for (let v = 0; ; v++) {
      const w = probe(rotor, A0, j, rng, v);
      if (!w) return { laeufe, ergebnis: 'probemasse zu schwach' };
      if (!probeSicher(rotor, A0, j, w.gewichte)) return { laeufe, ergebnis: 'probemasse zu schwach' };
      const l = probelauf(rotor, A0, j, w.gewichte, w.loch, rng);
      laeufe.push(l);
      if (l.wirkung.erfuellt) { spalten.push(l.spalte); break; }
    }
  }
  const alpha = einflussMatrix(spalten), np = nachProbe(rotor, alpha, A0);
  if (np.schonImZiel) return { laeufe, ergebnis: 'schon im ziel', alpha, nachProbe: np };
  const loes = ausgleich(alpha, A0, rotor.konfig);
  let bel = leerAlle(rotor), Aref = A0, soll = loes.U, vorher = Infinity;
  for (let lauf = 0; lauf <= ABLAUF.korrekturMax; lauf++) {
    const plan = setzen(rotor, soll, bel);
    const neu = verstellen(plan.belegungen, rng, lauf);
    const k = kontrolllauf(rotor, alpha, Aref, bel, neu, rng, lauf === 0 ? 'kontrolllauf' : 'korrekturlauf');
    Object.assign(k, { soll, umbau: plan.umbau, loesung: lauf === 0 ? loes : undefined });
    laeufe.push(k);
    if (k.urteil.erreicht) return { laeufe, ergebnis: 'ziel erreicht', alpha, nachProbe: np };
    const v = Math.max(...k.urteil.verhaeltnis);
    if (ursachePruefen(k, Aref, v, vorher)) return { laeufe, ergebnis: 'ursache pruefen', alpha, nachProbe: np };
    vorher = v; bel = neu; Aref = k.messung.mittel;
    soll = korrekturSoll(rotor, alpha, Aref, bel);
  }
  return { laeufe, ergebnis: 'zu viele laeufe', alpha, nachProbe: np };
}

/** Musterlösung: Ablauf mit Vorschlag und genau gesetzten Gewichten. */
export const musterloesung = (rotor, saat = rotor.saat + 1) => ablauf(rotor, saat);
