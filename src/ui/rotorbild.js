// Seitenansicht des Rotors (SVG, Längen in mm): Welle, Lager A und B, Scheiben, Sensoren, Bezugsmarke, Antrieb.
// Scheiben lassen sich ziehen (Lage) und am Griff oben größer oder kleiner ziehen (Durchmesser).
import { el, text, svgPunkt, verlauf } from './svg.js';
import { t, EBENEN } from '../texte/texte.js';
import { MASCHINE } from '../kern/rotor.js';

const L = MASCHINE.L, UE = MASCHINE.wellenUeberstand, RW = MASCHINE.wellenD / 2, B = MASCHINE.scheibenB;
const BODEN = 200;

function zeichneLager(g, x, name) {
  const l = el('g', { class: 'lager' }, g);
  el('path', { d: `M${x - 30} 40 L${x + 30} 40 L${x + 46} ${BODEN - 12} L${x - 46} ${BODEN - 12} Z`, class: 'guss' }, l);
  el('rect', { x: x - 62, y: BODEN - 13, width: 124, height: 13, rx: 2, class: 'guss-fuss' }, l);
  for (const dx of [-50, 50]) el('circle', { cx: x + dx, cy: BODEN - 6.5, r: 3.5, class: 'schraube' }, l);
  el('rect', { x: x - 38, y: -48, width: 76, height: 96, rx: 10, class: 'guss' }, l);
  el('line', { x1: x - 38, y1: 0, x2: x + 38, y2: 0, class: 'teilfuge' }, l);
  for (const dx of [-27, 27]) for (const y of [-36, 36]) el('circle', { cx: x + dx, cy: y, r: 3, class: 'schraube' }, l);
  text(name, { x, y: BODEN + 29, class: 'beschriftung', 'text-anchor': 'middle' }, l);
}

function zeichneSensor(g, x, s, richtung) {
  const k = el('g', { class: `sensor sensor-${s.toLowerCase()}` }, g);
  el('path', { d: `M${x} -84 C${x} -130 ${x + richtung * 70} -118 ${x + richtung * 90} -190`, class: 'kabel' }, k);
  el('rect', { x: x - 8, y: -84, width: 16, height: 36, rx: 2, class: 'sensor-koerper' }, k);
  el('rect', { x: x - 10, y: -52, width: 20, height: 5, class: 'sensor-fuss' }, k);
  text(s, { x: x + richtung * -22, y: -58, class: 'sensor-name', 'text-anchor': 'middle' }, k);
  el('title', {}, k).textContent = t('rotor.sensor', { s });
}

function zeichneBezug(g) {
  const x = -52, b = el('g', { class: 'bezug' }, g);
  el('rect', { x: x - 4, y: -RW, width: 8, height: 2 * RW, class: 'reflex' }, b);
  el('line', { x1: x, y1: RW + 2, x2: x, y2: 62, class: 'strahl' }, b);
  el('rect', { x: x - 9, y: 62, width: 18, height: 26, rx: 2, class: 'sensor-koerper' }, b);
  el('path', { d: `M${x} 88 C${x} 140 ${x - 40} 150 ${x - 70} 170`, class: 'kabel' }, b);
  text(t('rotor.bezug'), { x: x - 14, y: 82, class: 'beschriftung klein', 'text-anchor': 'end' }, b);
}

function zeichneAntrieb(g) {
  const a = el('g', { class: 'antrieb' }, g);
  el('rect', { x: L + UE - 8, y: -34, width: 30, height: 68, rx: 4, class: 'kupplung' }, a);
  el('rect', { x: L + UE + 26, y: -72, width: 110, height: 144, rx: 8, class: 'motor' }, a);
  for (let i = 0; i < 7; i++) el('line', { x1: L + UE + 40 + i * 14, y1: -66, x2: L + UE + 40 + i * 14, y2: 66, class: 'rippe' }, a);
  el('path', { d: `M${L + UE + 36} 72 L${L + UE + 126} 72 L${L + UE + 136} ${BODEN - 12} L${L + UE + 26} ${BODEN - 12} Z`, class: 'guss' }, a);
  el('rect', { x: L + UE + 14, y: BODEN - 13, width: 134, height: 13, rx: 2, class: 'guss-fuss' }, a);
  text(t('rotor.antrieb'), { x: L + UE + 81, y: BODEN + 29, class: 'beschriftung', 'text-anchor': 'middle' }, a);
}

/** Baut die Seitenansicht in parent. aktion: {lage(i, zWunsch), durchmesser(i, DWunsch), auswahl(i), taste(i, key)}. */
export function erzeugeSeitenansicht(parent, aktion) {
  const svg = el('svg', { viewBox: `-200 -200 ${L + UE + 200 + 150} ${BODEN + 240}`, class: 'rotor-seite', role: 'group', 'aria-label': t('rotor.seite') }, parent);
  const defs = el('defs', {}, svg);
  verlauf(defs, 'v-metall', [[0, 'st-metall-dunkel'], [0.28, 'st-metall-hell'], [0.6, 'st-metall-mitte'], [1, 'st-metall-dunkel']]);
  verlauf(defs, 'v-guss', [[0, 'st-guss-hell'], [1, 'st-guss-dunkel']], { x1: 0, y1: 0, x2: 1, y2: 0.3 });
  verlauf(defs, 'v-motor', [[0, 'st-motor-hell'], [0.5, 'st-motor-mitte'], [1, 'st-motor-dunkel']]);
  const f = el('filter', { id: 'f-schatten', x: '-20%', y: '-20%', width: '140%', height: '140%' }, defs);
  el('feDropShadow', { dx: 3, dy: 5, stdDeviation: 4, 'flood-opacity': 0.25 }, f);

  el('rect', { x: -200, y: BODEN, width: L + UE + 350, height: 40, class: 'fundament' }, svg);
  const raster = el('g', { class: 'raster' }, svg);
  el('rect', { x: -UE, y: -RW, width: L + 2 * UE, height: 2 * RW, class: 'welle' }, svg);
  zeichneBezug(svg);
  const scheiben = el('g', { class: 'scheiben' }, svg);
  zeichneLager(svg, 0, t('rotor.lagerA'));
  zeichneLager(svg, L, t('rotor.lagerB'));
  zeichneSensor(svg, 0, 'A', -1);
  zeichneSensor(svg, L, 'B', 1);
  zeichneAntrieb(svg);

  let ziehen = null;
  svg.addEventListener('pointerdown', (e) => {
    const ziel = e.target.closest('[data-index]');
    if (!ziel) return;
    const i = Number(ziel.dataset.index);
    ziehen = { i, art: e.target.closest('.griff') ? 'durchmesser' : 'lage', id: e.pointerId };
    svg.setPointerCapture(e.pointerId);
    svg.classList.add('zieht');
    aktion.auswahl(i);
    e.preventDefault();
  });
  svg.addEventListener('pointermove', (e) => {
    if (!ziehen || e.pointerId !== ziehen.id) return;
    const p = svgPunkt(svg, e);
    if (ziehen.art === 'lage') aktion.lage(ziehen.i, p.x);
    else aktion.durchmesser(ziehen.i, 2 * Math.abs(p.y));
  });
  const ende = (e) => {
    if (!ziehen || e.pointerId !== ziehen.id) return;
    ziehen = null; svg.classList.remove('zieht'); raster.replaceChildren();
  };
  svg.addEventListener('pointerup', ende);
  svg.addEventListener('pointercancel', ende);
  svg.addEventListener('keydown', (e) => {
    const ziel = e.target.closest('[data-index]');
    if (ziel && ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
      aktion.taste(Number(ziel.dataset.index), e.key); e.preventDefault();
    }
  });
  svg.addEventListener('focusin', (e) => {
    const ziel = e.target.closest('[data-index]');
    if (ziel) aktion.auswahl(Number(ziel.dataset.index));
  });

  /** Neu zeichnen. erlaubt: Lagen, die beim Ziehen als Raster gezeigt werden. */
  function aktualisiere(konfig, aktiv, erlaubt = []) {
    const fokus = document.activeElement?.closest?.('.scheibe') ? aktiv : -1;
    scheiben.replaceChildren();
    konfig.scheiben.forEach((s, i) => {
      const werte = { ebene: EBENEN[i], z: s.z, D: s.D };
      const g = el('g', { class: `scheibe${i === aktiv ? ' aktiv' : ''}`, 'data-index': i, 'data-z': s.z, 'data-d': s.D,
        tabindex: 0, role: 'slider', 'aria-label': t('rotor.scheibeAria', werte), 'aria-valuemin': 80, 'aria-valuemax': 520,
        'aria-valuenow': s.z, 'aria-valuetext': t('rotor.scheibe', werte) }, scheiben);
      el('ellipse', { cx: s.z + 6, cy: BODEN - 1, rx: s.D * 0.18, ry: 3, class: 'bodenschatten' }, g);
      el('rect', { x: s.z - B / 2, y: -s.D / 2, width: B, height: s.D, rx: 2.5, class: 'scheibe-koerper' }, g);
      el('rect', { x: s.z - 20, y: -RW - 13, width: 40, height: 2 * RW + 26, rx: 3, class: 'nabe' }, g);
      el('line', { x1: s.z - B / 2 + 2, y1: -s.D / 2 + 3, x2: s.z - B / 2 + 2, y2: s.D / 2 - 3, class: 'kante' }, g);
      text(EBENEN[i], { x: s.z, y: s.D / 2 + 28, class: 'ebene-name', 'text-anchor': 'middle' }, g);
      // Ziehen erkennbar (Regel 7): Griffrillen auf der Scheibe und Doppelpfeil ↔ darunter (nur im Bild zum Einrichten sichtbar)
      const zh = el('g', { class: 'zieh-hinweis', 'aria-hidden': 'true' }, g);
      for (const dy of [-8, 0, 8]) el('line', { x1: s.z - B / 2 + 3, y1: dy, x2: s.z + B / 2 - 3, y2: dy, class: 'griffrille' }, zh);
      el('path', { d: `M${s.z - 16} ${s.D / 2 + 12} h32 M${s.z - 16} ${s.D / 2 + 12} l5 -4 M${s.z - 16} ${s.D / 2 + 12} l5 4 M${s.z + 16} ${s.D / 2 + 12} l-5 -4 M${s.z + 16} ${s.D / 2 + 12} l-5 4`, class: 'zieh-pfeil' }, zh);
      const gr = el('g', { class: 'griff', 'aria-label': t('rotor.griffAria', werte) }, g);
      el('circle', { cx: s.z, cy: -s.D / 2, r: 11, class: 'griff-flaeche' }, gr);
      el('path', { d: `M${s.z} ${-s.D / 2 - 7} l-4 4 h8 Z M${s.z} ${-s.D / 2 + 7} l-4 -4 h8 Z`, class: 'griff-pfeil' }, gr);
    });
    raster.replaceChildren();
    if (ziehen) for (const z of erlaubt) el('line', { x1: z, y1: BODEN - 30, x2: z, y2: BODEN - 22, class: 'rastpunkt' }, raster);
    if (fokus >= 0) scheiben.querySelector(`[data-index="${fokus}"]`)?.focus();
  }
  return { aktualisiere, svg, zieht: () => ziehen };
}
