// Kleine Zeigerdiagramme je Lauf für die rechte Leiste („das Gesicherte“) und die Lupe auf der Bühne.
// 0° oben, Winkel gegen den Uhrzeigersinn wie im großen Pfeildiagramm. Jede Miniatur hat ihren eigenen Maßstab.
import { el, html } from './svg.js';
import { t, EBENEN, mmsText, zahlText } from '../texte/texte.js';
import { betrag, winkel } from '../kern/komplex.js';
import { bildpunkt } from './zeigerbild.js';

const R = 40, LAGER = ['A', 'B'];

/** Phase, in die ein Lauf gehört. */
export const laufPhase = (l) => (l.art === 'ausgang' ? 'ausgang' : l.art === 'probelauf' ? 'probe' : 'kontrolle');

/** Beschriftung „Lauf 0“, „Lauf 1 · Ebene I“, „Lauf 4 · Korrektur 1“. */
export function laufName(l, m) {
  const nr = t('mini.lauf', { n: l.nummer });
  if (l.art === 'probelauf') return m > 1 ? `${nr} · ${t('mini.ebene', { e: EBENEN[l.ebene] })}` : nr;
  if (l.art === 'korrekturlauf') return `${nr} · ${t('mini.korrektur', { k: l.korrektur })}`;
  return nr;
}

/** Zahlen eines Laufs je Lager: „A 2,39 mm/s · 47°“. */
export const laufWerte = (l) => [0, 1].map((s) => t('mini.wert', { s: LAGER[s], v: mmsText(betrag(l.messung.mittel[s])), w: zahlText((winkel(l.messung.mittel[s]) + 360) % 360, 0) }));

/** SVG mit den Pfeilen A und B eines Laufs. */
export function miniSvg(parent, l) {
  const svg = el('svg', { viewBox: `${-R - 6} ${-R - 6} ${2 * R + 12} ${2 * R + 12}`, class: 'mini-svg', 'aria-hidden': 'true' }, parent);
  el('circle', { r: R, class: 'mini-kreis' }, svg);
  el('line', { x1: 0, y1: -R, x2: 0, y2: R, class: 'mini-achse' }, svg);
  el('line', { x1: -R, y1: 0, x2: R, y2: 0, class: 'mini-achse' }, svg);
  const z = l.messung.mittel, k = (R * 0.92) / Math.max(1e-6, ...z.map(betrag));
  z.forEach((p, s) => {
    const q = bildpunkt(p, k);
    el('line', { x1: 0, y1: 0, x2: q.x, y2: q.y, class: `mini-pfeil lager-${LAGER[s].toLowerCase()}` }, svg);
    el('circle', { cx: q.x, cy: q.y, r: 2.6, class: `mini-spitze lager-${LAGER[s].toLowerCase()}` }, svg);
  });
  return svg;
}

/**
 * Reihe der Miniaturen einer Phase. gross: aufgeklappte Phase (etwa 120 px, mit Zahlen).
 * zeige(nummer): Klick zeigt den Lauf groß auf der Bühne.
 */
export function miniReihe(parent, laeufe, m, gross, zeige) {
  const reihe = html('div', { class: `mini-reihe${gross ? ' gross' : ''}` }, '', parent);
  for (const l of laeufe) {
    const name = laufName(l, m);
    const b = html('button', { type: 'button', class: 'mini', 'data-lauf': l.nummer, 'aria-label': `${name}: ${laufWerte(l).join(', ')}` }, '', reihe);
    miniSvg(b, l);
    html('span', { class: 'mini-name' }, name, b);
    if (gross) for (const w of laufWerte(l)) html('span', { class: 'mini-zahl' }, w, b);
    b.addEventListener('click', (e) => { e.stopPropagation(); zeige(l.nummer); });
  }
  return reihe;
}

/** Flug der neuesten Miniatur von der Bühnenmitte in die Leiste (0,6 s), nur mit Animation. */
export function fliege(ziel, von) {
  if (!ziel || !von || !ziel.animate) return;
  const a = von.getBoundingClientRect(), b = ziel.getBoundingClientRect();
  if (!b.width || !a.width) return;
  const dx = a.left + a.width / 2 - (b.left + b.width / 2), dy = a.top + a.height / 2 - (b.top + b.height / 2);
  const a2 = ziel.animate([{ transform: `translate(${dx}px, ${dy}px) scale(2.2)`, opacity: 0.6 }, { transform: 'none', opacity: 1 }],
    { duration: 600, easing: 'cubic-bezier(.3,.7,.3,1)' });
  // Während des Flugs liegt die Miniatur über der Bühne: markiert, damit Layoutprüfungen sie dann auslassen
  ziel.dataset.flog = 'ja'; ziel.dataset.fliegt = 'ja';
  a2.onfinish = a2.oncancel = () => { delete ziel.dataset.fliegt; };
}
