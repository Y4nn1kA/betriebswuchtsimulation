// Urteil als zwei Balken: Restunwucht in Lagerebene A und B gegen ihre Grenze.
import { el, text } from './svg.js';
import { t, zahlText } from '../texte/texte.js';
import { erzeugeRahmen } from './rahmen.js';
import { betrag } from '../kern/komplex.js';

const B = 300, H = 92, RL = 62, RR = 10;

export function erzeugeUrteilsbalken(parent) {
  const { box, inhalt } = erzeugeRahmen(parent, 'balken');
  const svg = el('svg', { viewBox: `0 0 ${B} ${H}`, class: 'diagramm', role: 'img', 'aria-label': t('instr.balken') }, inhalt);
  const g = el('g', {}, svg);
  let szene = null;

  /** urteil: {restLager, verhaeltnis}; grenzen: U_per,A und U_per,B in g·mm. */
  function setze(urteil, grenzen) {
    szene = { urteil, grenzen };
    zeichne(1);
    box.dataset.verhaeltnis = JSON.stringify(urteil.verhaeltnis);
  }
  function zeichne(f) {
    if (!szene) return;
    g.replaceChildren();
    const { urteil, grenzen } = szene, v = urteil.verhaeltnis;
    const skala = Math.max(1.25, ...v) * 1.05, breite = B - RL - RR, X = (x) => RL + (x / skala) * breite;
    v.forEach((x, s) => {
      const y = 8 + s * 42, gut = x <= 1;
      text(t('balken.lager', { s: s ? 'B' : 'A' }), { x: RL - 8, y: y + 13, class: 'achsen-zahl', 'text-anchor': 'end' }, g);
      el('rect', { x: RL, y, width: breite, height: 18, class: 'balken-grund' }, g);
      el('rect', { x: RL, y, width: X(x * f) - RL, height: 18, class: `balken ${gut ? 'gut' : 'schlecht'}`, 'data-lager': s ? 'B' : 'A' }, g);
      el('line', { x1: X(1), y1: y - 3, x2: X(1), y2: y + 21, class: 'grenzlinie' }, g);
      text(t('balken.wert', { rest: zahlText(betrag(urteil.restLager[s]), 0), grenze: zahlText(grenzen[s], 0) }), { x: B - RR, y: y + 31, class: 'achsen-zahl balken-wert', 'text-anchor': 'end' }, g);
    });
  }
  return { box, setze, zeichne };
}
