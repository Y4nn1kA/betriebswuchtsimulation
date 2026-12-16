// Wuchtbericht: eine Druckansicht, Seite 1 Protokoll, ab Seite 2 die Rechnung; dazu CSV-Download.
// Das Blatt hängt am body; im Druck ist nur es sichtbar (styles/druck.css). Nach dem Drucken wird es entfernt.
import { html } from './svg.js';
import { aktuelleSprache } from '../texte/texte.js';
import '../texte/bericht.js';
import { protokollDaten, csvText } from './bild/p6_daten.js';
import { fuelleRechnung } from './rechnung.js';
import { fuelleProtokoll } from './protokoll.js';

/** Baut das Blatt (ohne zu drucken). Für den Druck und für Tests. */
export function bauBericht(z) {
  document.querySelector('.druckblatt')?.remove();
  const b = html('article', { class: 'druckblatt', lang: aktuelleSprache() }, '', document.body);
  document.documentElement.dataset.druck = 'bericht';
  const d = protokollDaten(z);
  fuelleProtokoll(html('section', { class: 'druck-protokoll' }, '', b), d);
  fuelleRechnung(html('section', { class: 'druck-rechnung' }, '', b), d);
  return b;
}

export function druckeBericht(z) {
  bauBericht(z);
  window.print();
}

window.addEventListener('afterprint', () => { document.querySelector('.druckblatt')?.remove(); delete document.documentElement.dataset.druck; });

export function csvHerunterladen(z) {
  const url = URL.createObjectURL(new Blob(['﻿' + csvText(z, aktuelleSprache())], { type: 'text/csv;charset=utf-8' }));
  const a = html('a', { href: url, download: `wuchten-rotor-${z.rotor.saat}.csv` }, '', document.body);
  a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
