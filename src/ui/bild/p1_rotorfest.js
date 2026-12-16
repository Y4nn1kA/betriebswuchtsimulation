// Rotor groß in der Seitenansicht ohne Bedienung (Einrichten „Unwucht“, Ausgangsmessung „Bereit“).
import { el, text, html } from '../svg.js';
import { erzeugeSeitenansicht } from '../rotorbild.js';
import { t } from '../../texte/texte.js';
import '../../texte/phase1.js';
import { MASCHINE } from '../../kern/rotor.js';

/** Zeichnet den Rotor nur zum Ansehen. opt.frage: Fragezeichen auf den Scheiben; opt.hervor: Sensoren und Marke mit Hof. */
export function rotorFest(parent, konfig, opt = {}) {
  const box = html('div', { class: `p1-rotor p1-rotor-fest${opt.hervor ? ' hervor' : ''}` }, '', parent);
  const sicht = erzeugeSeitenansicht(box, { lage() {}, durchmesser() {}, auswahl() {}, taste() {} });
  sicht.aktualisiere(konfig, -1);
  for (const e of sicht.svg.querySelectorAll('[tabindex]')) { e.removeAttribute('tabindex'); e.removeAttribute('role'); }
  if (opt.frage) {
    const g = el('g', { class: 'rotor-fragen' }, sicht.svg);
    for (const s of konfig.scheiben) text('?', { x: s.z, y: Math.min(s.D * 0.2, 44), class: 'rotor-frage', 'font-size': Math.min(s.D * 0.55, 110), 'text-anchor': 'middle' }, g);
  }
  if (opt.hervor) {
    const g = el('g', { class: 'rotor-hof' }, sicht.svg);
    sicht.svg.insertBefore(g, sicht.svg.firstChild.nextSibling);
    for (const [x, y, k] of [[0, -66, 'a'], [MASCHINE.L, -66, 'b'], [-52, 75, 'marke']]) el('circle', { cx: x, cy: y, r: 46, class: `hof hof-${k}` }, g);
    box.setAttribute('aria-label', t('rotor.seite'));
  }
  return box;
}
