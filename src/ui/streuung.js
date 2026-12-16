// Genauigkeit: drei Messungen je Lager als Abweichung vom Mittel (Winkel, Betrag) im Kasten ±5° und ±5 %.
import { el, text } from './svg.js';
import { t } from '../texte/texte.js';
import { erzeugeRahmen } from './rahmen.js';
import { betrag, winkel } from '../kern/komplex.js';
import { MESSUNG } from '../kern/messkette.js';

const S = 120, R = 8; // Feld ±8 % bzw. ±8°
const wrap = (w) => ((w + 540) % 360) - 180;

export function erzeugeStreuung(parent) {
  const { box, inhalt } = erzeugeRahmen(parent, 'genauigkeit');
  const svg = el('svg', { viewBox: `0 0 ${2 * S + 30} ${S + 34}`, class: 'diagramm', role: 'img', 'aria-label': t('instr.genauigkeit') }, inhalt);
  const g = el('g', {}, svg);

  /** messung: messlauf() mit einzel (Zeiger je Messung) und genauigkeit (mittel, stabil je Kanal). */
  function setze(messung) {
    g.replaceChildren();
    const k = MESSUNG.betragStreuung * 100, w = MESSUNG.winkelStreuung;
    messung.genauigkeit.kanaele.forEach((kan, s) => {
      const x0 = 14 + s * (S + 10), y0 = 6, X = (v) => x0 + S / 2 + (v / R) * (S / 2), Y = (v) => y0 + S / 2 - (v / R) * (S / 2);
      el('rect', { x: x0, y: y0, width: S, height: S, class: 'feld' }, g);
      el('rect', { x: X(-w), y: Y(k), width: X(w) - X(-w), height: Y(-k) - Y(k), class: `kasten${kan.stabil ? ' gut' : ' schlecht'}` }, g);
      el('line', { x1: X(0), y1: y0, x2: X(0), y2: y0 + S, class: 'gitter' }, g);
      el('line', { x1: x0, y1: Y(0), x2: x0 + S, y2: Y(0), class: 'gitter' }, g);
      const m = kan.mittel, bm = betrag(m);
      for (const e of messung.einzel) {
        const z = e.zeiger[s];
        const dx = Math.max(-R, Math.min(R, wrap(winkel(z) - winkel(m)))), dy = bm > 0 ? Math.max(-R, Math.min(R, ((betrag(z) - bm) / bm) * 100)) : 0;
        el('circle', { cx: X(dx), cy: Y(dy), r: 3.5, class: `punkt spur-${s ? 'b' : 'a'}` }, g);
      }
      text(s ? 'B' : 'A', { x: x0 + 6, y: y0 + 14, class: `sensor-text spur-${s ? 'b' : 'a'}` }, g);
      text('±5 % · ±5°', { x: x0 + S / 2, y: y0 + S + 14, class: 'achsen-zahl', 'text-anchor': 'middle' }, g);
    });
    box.dataset.stabil = String(messung.stabil);
  }
  return { box, setze };
}
