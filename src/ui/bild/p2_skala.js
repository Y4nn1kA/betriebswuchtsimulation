// Ausgangsmessung, „Wie stark?“: Skala mit den vier Bereichen und den Marken für Lager A und B.
import { el, text, html } from '../svg.js';
import { t, zahlText, mmsText } from '../../texte/texte.js';
import '../../texte/phase2.js';
import { BEREICHE } from '../../kern/bereich.js';
import { hilfeFuer } from '../hilfe.js';

const B = 640, H = 170, X0 = 20, X1 = 620, MAX = 6, YB = 62, HB = 34;
const X = (v) => X0 + (Math.min(v, MAX) / MAX) * (X1 - X0);

/** lauf: Ausgangsmessung (bewertung.gesamt je Lager). */
export function zeichneWieStark(parent, lauf) {
  const box = html('figure', { class: 'p2-skala', 'data-bereich': lauf.bewertung.bereich }, '', parent);
  const kopf = html('figcaption', { class: 'p2-titel' }, t('p2.stark.skala'), box);
  hilfeFuer(kopf, 'bereiche', box);
  const svg = el('svg', { viewBox: `0 0 ${B} ${H}`, class: 'diagramm', role: 'img', 'aria-label': t('p2.stark.skala') }, box);
  let von = 0;
  for (const b of BEREICHE) {
    const bis = Math.min(b.bis, MAX);
    el('rect', { x: X(von), y: YB, width: X(bis) - X(von), height: HB, class: `bereich-flaeche bereich-${b.id}` }, svg);
    text(t(`bereich.${b.id}`), { x: (X(von) + X(bis)) / 2, y: YB + HB / 2 + 5, class: 'p2-bereich-name', 'text-anchor': 'middle' }, svg);
    von = bis;
  }
  for (const g of BEREICHE.slice(0, 3)) {
    el('line', { x1: X(g.bis), y1: YB, x2: X(g.bis), y2: YB + HB + 4, class: 'achse' }, svg);
    text(zahlText(g.bis, g.bis < 1 ? 2 : 1), { x: X(g.bis), y: YB + HB + 16, class: 'achsen-zahl', 'text-anchor': 'middle' }, svg);
  }
  text(t('achse.mms'), { x: X1, y: YB + HB + 16, class: 'achsen-zahl', 'text-anchor': 'end' }, svg);
  lauf.bewertung.gesamt.forEach((v, s) => {
    const x = X(v), name = 'AB'[s], oben = s === 0, y = oben ? YB : YB + HB;
    const d = oben ? -1 : 1;
    el('path', { d: `M${x} ${y} L${x - 8} ${y + d * 14} L${x + 8} ${y + d * 14} Z`, class: `p2-marke lager-${name.toLowerCase()}`, 'data-lager': name, 'data-v': v }, svg);
    const w = 150, tx = Math.max(w / 2 + 2, Math.min(B - w / 2 - 2, x));
    text(t('p2.stark.marke', { s: name, v: mmsText(v) }), { x: tx, y: oben ? y - 22 : y + 42, class: `p2-marke-text lager-${name.toLowerCase()}`, 'text-anchor': 'middle' }, svg);
  });
  return { box };
}
