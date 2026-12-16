// Rahmen eines Instruments: Titel, kleines „?“ (Erklärbox) zum Warum, Inhalt.
import { html } from './svg.js';
import { t } from '../texte/texte.js';
import { hilfeFuer } from './hilfe.js';

/** Liefert {box, inhalt, titel}. id: Schlüsselteil für Texte instr.<id> und hilfe.<id>. */
export function erzeugeRahmen(parent, id) {
  const box = html('figure', { class: `instrument instrument-${id}`, 'data-instrument': id }, '', parent);
  const kopf = html('figcaption', { class: 'instrument-kopf' }, '', box);
  const titel = html('span', { class: 'instrument-titel' }, t(`instr.${id}`), kopf);
  hilfeFuer(kopf, id); // „?“ als Erklärbox über der Seite (wie alle „?“)
  const inhalt = html('div', { class: 'instrument-inhalt' }, '', box);
  return { box, inhalt, titel };
}
