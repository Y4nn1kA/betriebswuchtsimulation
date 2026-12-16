// Einrichten Bild 2, Rahmen „Drehzahl“ oben (Frage 2 C): Kurve der Schwingung über der Drehzahl aus dem Rechenkern
// (feste Bezugsunwucht 1 g·mm je Scheibe, das stärkere Lager), Fläche darunter zart rot, nicht wählbare Abschnitte
// hellgrau mit „nicht wählbar“, an der Spitze „Resonanz“, gestrichelte Linie bei der gewählten Drehzahl. Keine Legende.
import { el, text } from '../svg.js';
import { t } from '../../texte/texte.js';
import { modellEinfluss, GRENZEN } from '../../kern/rotor.js';
import { betrag, add } from '../../kern/komplex.js';

const B = 600, H = 80, OBEN = 16, [N0, N1] = [GRENZEN.nUnten, GRENZEN.nOben];
export const xVon = (n) => ((n - N0) / (N1 - N0)) * B;

/** Schwingung je Drehzahl (mm/s je g·mm Bezugsunwucht), stärkeres Lager. */
export function kurve(k, schritt = GRENZEN.nSchritt) {
  const out = [];
  for (let n = N0; n <= N1; n += schritt) {
    const a = modellEinfluss(k, n);
    out.push({ n, v: Math.max(...a.map((zeile) => betrag(zeile.reduce((s, z) => add(s, z), { re: 0, im: 0 })))) });
  }
  return out;
}

/** skala: drehzahlSkala (art je Stufe); n: gewählte Drehzahl. */
export function zeichneResonanz(parent, k, skala, n) {
  const svg = el('svg', { viewBox: `0 0 ${B} ${H}`, class: 'p1-resonanz', 'aria-hidden': 'true' }, parent);
  // Nicht wählbare Abschnitte: grau hinterlegt, je Abschnitt (wenn breit genug) „nicht wählbar“
  const d = (N1 - N0) / (skala.length - 1) / 2;
  for (let i = 0; i < skala.length;) {
    let j = i; while (j + 1 < skala.length && (skala[j + 1].art === 'ok') === (skala[i].art === 'ok')) j++;
    if (skala[i].art !== 'ok') {
      const x0 = xVon(Math.max(N0, skala[i].n - d)), x1 = xVon(Math.min(N1, skala[j].n + d));
      el('rect', { x: x0, y: 0, width: x1 - x0, height: H, class: 'p1-res-grau', 'data-von': skala[i].n, 'data-bis': skala[j].n }, svg);
      if (x1 - x0 > 100) text(t('p1.rahmen.nichtWaehlbar'), { x: (x0 + x1) / 2, y: H - 4, class: 'p1-res-text', 'text-anchor': 'middle' }, svg);
    }
    i = j + 1;
  }
  // Kurve linear, Höhe bis zur Spitze im gezeigten Bereich (liegt die Resonanz darüber, steigt die Kurve zum Rand an)
  const pk = kurve(k), max = Math.max(...pk.map((p) => p.v));
  const y = (v) => H - 2 - (v / max) * (H - 2 - OBEN);
  const pts = pk.map((p) => `${xVon(p.n).toFixed(1)},${y(p.v).toFixed(1)}`);
  el('polygon', { points: `0,${H} ${pts.join(' ')} ${B},${H}`, class: 'p1-res-flaeche' }, svg);
  el('polyline', { points: pts.join(' '), class: 'p1-res-linie' }, svg);
  const spitze = pk.reduce((a, b) => (b.v > a.v ? b : a));
  const xs = xVon(spitze.n);
  text(t('p1.betrieb.zone'), { x: Math.min(B - 4, Math.max(4, xs)), y: OBEN - 4, class: 'p1-res-text p1-res-spitze', 'text-anchor': xs > B - 40 ? 'end' : xs < 40 ? 'start' : 'middle', 'data-n': spitze.n }, svg);
  el('line', { x1: xVon(n), y1: 0, x2: xVon(n), y2: H, class: 'p1-res-jetzt', 'data-n': n }, svg);
  return svg;
}
