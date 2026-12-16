// Ausgangsmessung, Spektrum: das Rohsignal zerfällt in Balken nach Frequenz, die Drehfrequenz ist markiert.
import { el, text, html } from '../svg.js';
import { t, zahlText } from '../../texte/texte.js';
import '../../texte/phase2.js';
import { hilfeFuer } from '../hilfe.js';

const B = 640, H = 270, RL = 48, RR = 14, RO = 44, RU = 40, OMAX = 6.5;
const hz = (f) => zahlText(f, Number.isInteger(+f.toFixed(1)) ? 0 : 1);

/** lauf: Ausgangsmessung; n: Drehzahl in 1/min. Rückgabe {box, zeichne(f)}: f = Übergang 0 (Signal) bis 1 (Balken). */
export function zeichneSpektrum(parent, lauf, n) {
  const anteil = lauf.bewertung.punkte.find((p) => p.id === 'drehtakt').werte.anteil, f1 = n / 60;
  const box = html('figure', { class: 'p2-spektrum', 'data-anteil': anteil, 'data-frequenz': f1 }, '', parent);
  const kopf = html('figcaption', { class: 'p2-titel' }, t('instr.spektrum'), box);
  hilfeFuer(kopf, 'spektrum', box);
  const svg = el('svg', { viewBox: `0 0 ${B} ${H}`, class: 'diagramm', role: 'img', 'aria-label': t('instr.spektrum') }, box);
  const breite = B - RL - RR, hoehe = H - RO - RU;
  const sp = lauf.messung.einzel[0].spektren.map((s) => s.filter((x) => x.ordnung > 0 && x.ordnung <= OMAX));
  const ymax = Math.max(...sp.flat().map((x) => x.betrag), 1e-6) * 1.15;
  const X = (o) => RL + (o / OMAX) * breite, Y0 = RO + hoehe, Y = (v) => Y0 - (v / ymax) * hoehe;
  const achsen = el('g', {}, svg);
  el('line', { x1: RL, y1: Y0, x2: B - RR, y2: Y0, class: 'achse' }, achsen);
  el('line', { x1: RL, y1: RO, x2: RL, y2: Y0, class: 'achse' }, achsen);
  for (let o = 1; o <= 6; o++) text(hz(o * f1), { x: X(o), y: Y0 + 16, class: 'achsen-zahl', 'text-anchor': 'middle' }, achsen);
  text(t('p2.spektrum.achse'), { x: B - RR, y: H - 6, class: 'achsen-zahl', 'text-anchor': 'end' }, achsen);
  text(t('achse.mms'), { x: RL + 6, y: RO - 8, class: 'achsen-zahl' }, achsen);
  text(zahlText(ymax / 1.15, 1), { x: RL - 6, y: Y(ymax / 1.15) + 4, class: 'achsen-zahl', 'text-anchor': 'end' }, achsen);
  // Geisterbild des Rohsignals (Lager A), blendet beim Übergang aus
  const roh = lauf.messung.roh, m0 = roh.marken[0], m1 = roh.marken[3];
  const i0 = Math.ceil(m0 * roh.fs), i1 = Math.floor(m1 * roh.fs), pts = [];
  for (let i = i0; i <= i1; i += 2) pts.push(`${(RL + ((roh.zeit[i] - m0) / (m1 - m0)) * breite).toFixed(1)},${(RO + hoehe / 2 - (roh.signale[0][i] / (ymax * 1.4)) * hoehe).toFixed(1)}`);
  const geist = el('polyline', { points: pts.join(' '), class: 'p2-geist' }, svg);
  const balken = el('g', {}, svg), marke = el('g', { class: 'p2-dreh' }, svg);
  const liste = [];
  sp.forEach((s, k) => {
    for (const x of s) {
      if (x.betrag < ymax * 0.004) continue;
      const eins = Math.abs(x.ordnung - 1) < 1e-9, xx = X(x.ordnung) + (k === 0 ? -4 : 4);
      liste.push({ l: el('line', { x1: xx, y1: Y0, x2: xx, y2: Y(x.betrag), class: `linie-spektrum spur-${k ? 'b' : 'a'}${eins ? ' eins' : ''}`, 'data-ordnung': x.ordnung.toFixed(2), 'data-lager': 'AB'[k] }, balken), x, y: Y(x.betrag) });
    }
  });
  el('rect', { x: X(1) - 16, y: RO - 4, width: 32, height: Y0 - RO + 4, class: 'p2-dreh-hof' }, marke);
  text(t('p2.spektrum.dreh', { f: hz(f1) }), { x: Math.min(X(1) + 22, B - 150), y: RO + 12, class: 'p2-dreh-text' }, marke);
  text(t('p2.spektrum.anteil', { p: Math.round(anteil * 100) }), { x: X(1), y: RO - 8, class: 'p2-anteil', 'text-anchor': 'middle' }, marke);
  function zeichne(f) {
    liste.forEach(({ l, y }) => l.setAttribute('y2', String(Y0 + (y - Y0) * f)));
    geist.style.opacity = String(Math.max(0, 1 - f * 1.6) * 0.6);
    marke.style.opacity = String(Math.max(0, (f - 0.6) / 0.4));
  }
  zeichne(1);
  return { box, zeichne };
}
