// Zeigerdiagramm: 0° oben, Winkel gegen den Drehsinn (wie die Löcher in der Vorderansicht).
// Zeiger A und B, Zielkreise, grauer Urlauf mit Wirkungspfeil, gestrichelte Vorhersage.
import { el, text } from './svg.js';
import { t, zahlText } from '../texte/texte.js';
import { erzeugeRahmen } from './rahmen.js';
import { betrag, winkel } from '../kern/komplex.js';

const R = 130, M = 162;
/** Bildpunkt eines Zeigers bei Maßstab k (px je mm/s): 0° oben, gegen den Uhrzeigersinn. */
export const bildpunkt = (z, k) => ({ x: -z.im * k, y: -z.re * k });

function schoeneSchritte(max) {
  const roh = max / 3, e = 10 ** Math.floor(Math.log10(roh)), f = roh / e;
  return (f < 1.5 ? 1 : f < 3.5 ? 2 : 5) * e;
}

export function erzeugeZeigerbild(parent) {
  const { box, inhalt } = erzeugeRahmen(parent, 'zeiger');
  const svg = el('svg', { viewBox: `${-M} ${-M} ${2 * M} ${2 * M}`, class: 'diagramm zeigerbild', role: 'img', 'aria-label': t('instr.zeiger') }, inhalt);
  const defs = el('defs', {}, svg);
  for (const [id, kl] of [['spitze-a', 'spur-a'], ['spitze-b', 'spur-b'], ['spitze-grau', 'grau'], ['spitze-wirkung-a', 'wirkung-a'], ['spitze-wirkung-b', 'wirkung-b']]) {
    const m = el('marker', { id, viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 5, markerHeight: 5, orient: 'auto-start-reverse' }, defs);
    el('path', { d: 'M0 1 L10 5 L0 9 L2 5 Z', class: `spitze ${kl}` }, m);
  }
  const gitter = el('g', {}, svg), inhaltG = el('g', {}, svg);
  let szene = null;

  /** szene: {zeiger:[A,B], grau?:[A,B], vorhersage?:[A,B], kreise?:[rA,rB]} (mm/s, komplex). */
  function setze(s) {
    szene = s;
    const alle = [...s.zeiger, ...(s.grau ?? []), ...(s.vorhersage ?? [])].map(betrag);
    const max = Math.max(...alle, ...(s.kreise ?? []).map((r) => r * 1.3), 1e-3);
    const schritt = schoeneSchritte(max), rand = Math.ceil(max / schritt) * schritt, k = R / rand;
    szene.k = k;
    gitter.replaceChildren();
    for (let r = schritt; r <= rand + 1e-12; r += schritt) {
      el('circle', { r: r * k, class: 'gitter-kreis' }, gitter);
      const p = bildpunkt({ re: Math.SQRT1_2, im: Math.SQRT1_2 }, r * k);  // Ringzahlen auf der 45°-Linie
      text(zahlText(r, schritt < 0.1 ? 3 : schritt < 1 ? 2 : 1), { x: p.x - 2, y: p.y - 2, class: 'achsen-zahl', 'text-anchor': 'end' }, gitter);
    }
    for (let w = 0; w < 360; w += 30) {
      const p = bildpunkt({ re: Math.cos((w * Math.PI) / 180), im: Math.sin((w * Math.PI) / 180) }, R);
      el('line', { x1: 0, y1: 0, x2: p.x, y2: p.y, class: 'gitter' }, gitter);
      const q = bildpunkt({ re: Math.cos((w * Math.PI) / 180), im: Math.sin((w * Math.PI) / 180) }, R + 14);
      if (w % 90 === 0) text(`${w}°`, { x: q.x, y: q.y + 4, class: 'achsen-zahl', 'text-anchor': 'middle' }, gitter);
    }
    text('mm/s', { x: M - 4, y: -M + 12, class: 'achsen-zahl', 'text-anchor': 'end' }, gitter);
    zeichne(1);
    s.zeiger.forEach((z, i) => { box.dataset[`betrag${i ? 'B' : 'A'}`] = String(betrag(z)); box.dataset[`winkel${i ? 'B' : 'A'}`] = String(winkel(z)); });
    box.dataset.kreise = JSON.stringify(s.kreise ?? []);
    box.dataset.vorhersage = JSON.stringify((s.vorhersage ?? []).map((z) => [z.re, z.im]));
  }

  const pfeil = (z, k, kl, spitze, g, von = { re: 0, im: 0 }) => {
    const a = bildpunkt(von, k), b = bildpunkt(z, k);
    return el('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, class: kl, 'marker-end': `url(#${spitze})` }, g);
  };

  /** f: Aufbau der neuen Zeiger von 0 bis 1 (Animation). */
  function zeichne(f) {
    if (!szene) return;
    const { k } = szene;
    inhaltG.replaceChildren();
    (szene.kreise ?? []).forEach((r, i) => el('circle', { r: r * k, class: `zielkreis spur-${i ? 'b' : 'a'}` }, inhaltG));
    (szene.grau ?? []).forEach((z) => pfeil(z, k, 'zeiger grau', 'spitze-grau', inhaltG));
    (szene.vorhersage ?? []).forEach((z, i) => pfeil(z, k, `zeiger vorhersage spur-${i ? 'b' : 'a'}`, `spitze-${i ? 'b' : 'a'}`, inhaltG));
    const skal = (z) => ({ re: z.re * f, im: z.im * f });
    szene.zeiger.forEach((z, i) => {
      const g = szene.grau?.[i];
      const ziel = g ? { re: g.re + (z.re - g.re) * f, im: g.im + (z.im - g.im) * f } : skal(z);
      if (g) pfeil(ziel, k, `wirkungspfeil wirkung-${i ? 'b' : 'a'}`, `spitze-wirkung-${i ? 'b' : 'a'}`, inhaltG, g);
      const p = pfeil(ziel, k, `zeiger spur-${i ? 'b' : 'a'}`, `spitze-${i ? 'b' : 'a'}`, inhaltG);
      p.dataset.sensor = i ? 'B' : 'A';
      const q = bildpunkt(ziel, k);
      text(i ? 'B' : 'A', { x: q.x + (q.x >= 0 ? 6 : -14), y: q.y + (q.y >= 0 ? 14 : -6), class: `sensor-text spur-${i ? 'b' : 'a'}` }, inhaltG);
    });
  }
  return { box, setze, zeichne };
}
