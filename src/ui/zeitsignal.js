// Zeitsignal A und B über drei Umdrehungen, senkrechte Striche an der Bezugsmarke.
import { el, text } from './svg.js';
import { t, zahlText } from '../texte/texte.js';
import { erzeugeRahmen } from './rahmen.js';

const B = 600, H = 170, RL = 46, RR = 8, RO = 10, RU = 30, UMDR = 3;

/** Größter Ausschlag über die gezeigten drei Umdrehungen (nur: ein Kanal oder alle). */
export function spitze(roh, nur) {
  const m0 = roh.marken[0], m1 = roh.marken[Math.min(UMDR, roh.marken.length - 1)];
  let y = 0;
  roh.signale.forEach((s, k) => { if (nur === undefined || k === nur) for (let i = Math.ceil(m0 * roh.fs); i <= Math.floor(m1 * roh.fs); i++) y = Math.max(y, Math.abs(s[i])); });
  return y;
}

export function erzeugeZeitsignal(parent) {
  const { box, inhalt } = erzeugeRahmen(parent, 'zeitsignal');
  const svg = el('svg', { viewBox: `0 0 ${B} ${H}`, class: 'diagramm', role: 'img', 'aria-label': t('instr.zeitsignal') }, inhalt);
  const achsen = el('g', { class: 'achsen' }, svg), marken = el('g', {}, svg);
  const linien = [el('polyline', { class: 'spur spur-a' }, svg), el('polyline', { class: 'spur spur-b' }, svg)];
  const breite = B - RL - RR, hoehe = H - RO - RU;

  let daten = null;
  /** roh: Messung aus messkette (fs, zeit, marken, signale). opt: {nur: Kanal 0|1 (nur diese Spur), ymax: gemeinsamer Maßstab}. */
  function setze(roh, opt = {}) {
    achsen.replaceChildren(); marken.replaceChildren();
    const m0 = roh.marken[0], m1 = roh.marken[Math.min(UMDR, roh.marken.length - 1)];
    const i0 = Math.ceil(m0 * roh.fs), i1 = Math.floor(m1 * roh.fs);
    const ymax = opt.ymax ? opt.ymax * 1.1 : spitze(roh, opt.nur) * 1.1 || 1;
    const X = (tz) => RL + ((tz - m0) / (m1 - m0)) * breite, Y = (v) => RO + hoehe / 2 - (v / ymax) * (hoehe / 2);
    el('line', { x1: RL, y1: Y(0), x2: B - RR, y2: Y(0), class: 'gitter' }, achsen);
    el('line', { x1: RL, y1: RO, x2: RL, y2: RO + hoehe, class: 'achse' }, achsen);
    for (const v of [ymax / 1.1, -ymax / 1.1]) {
      el('line', { x1: RL - 4, y1: Y(v), x2: RL, y2: Y(v), class: 'achse' }, achsen);
      text(zahlText(v, v === 0 ? 0 : 2), { x: RL - 7, y: Y(v) + 4, class: 'achsen-zahl', 'text-anchor': 'end' }, achsen);
    }
    text(t('achse.mms'), { x: RL + 6, y: RO + 9, class: 'achsen-zahl' }, achsen);
    text(t('achse.zeit'), { x: B - RR, y: H - 4, class: 'achsen-zahl', 'text-anchor': 'end' }, achsen);
    const dauerMs = (m1 - m0) * 1000;
    for (const ms of [0, dauerMs / 2, dauerMs]) text(zahlText(ms, 0), { x: X(m0 + ms / 1000), y: RO + hoehe + 14, class: 'achsen-zahl', 'text-anchor': 'middle' }, achsen);
    for (const m of roh.marken) if (m >= m0 - 1e-9 && m <= m1 + 1e-9) el('line', { x1: X(m), y1: RO, x2: X(m), y2: RO + hoehe, class: 'marke' }, marken);
    daten = { roh, i0, i1, X, Y, nur: opt.nur };
    box.dataset.ymax = String(ymax / 1.1);
    zeichne(1);
  }
  /** f: Anteil der gezeigten Zeit (Animation baut das Signal von links auf). */
  function zeichne(f) {
    if (!daten) return;
    const { roh, i0, i1, X, Y, nur } = daten, bis = i0 + Math.round((i1 - i0) * f);
    roh.signale.forEach((s, k) => {
      const p = [];
      if (nur !== undefined && k !== nur) { linien[k].setAttribute('points', ''); return; }
      for (let i = i0; i <= bis; i++) p.push(`${X(roh.zeit[i]).toFixed(1)},${Y(s[i]).toFixed(1)}`);
      linien[k].setAttribute('points', p.join(' '));
    });
  }
  return { box, setze, zeichne };
}
