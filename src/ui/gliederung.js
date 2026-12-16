// Bausteine der Gliederung (Rückmeldung 15.12. nachmittags, Regeln 2 und 4): grauer Rahmen mit Überschrift in der
// unterbrochenen Linie oben links (fieldset/legend) und die Haken-Zeile je Lager („✓ Ziel erreicht · 0,038 mm/s“).
import { html } from './svg.js';
import { hilfeFuer } from './hilfe.js';

/** Rahmen mit Überschrift; hilfe: Schlüssel für ein „?“ an der Überschrift. Rückgabe: der Inhalt (das fieldset). */
export function rahmenFeld(parent, titel, { hilfe = null, klasse = '', id = '' } = {}) {
  const f = html('fieldset', { class: `rahmenfeld ${klasse}`.trim(), ...(id ? { 'data-feld': id } : {}) }, '', parent);
  const l = html('legend', {}, titel, f);
  if (hilfe) hilfeFuer(l, hilfe);
  return f;
}

/** Haken-Zeile eines Lagers: ok true → ✓, false → ✗, null → ohne Zeichen. s: 0 | 1 (Lager A | B). */
export function hakenZeile(parent, s, ok, text) {
  const z = html('p', { class: `haken-zeile lager-${s ? 'b' : 'a'}`, 'data-lager': s ? 'B' : 'A', 'data-ok': ok === null ? '' : String(ok) }, '', parent);
  if (ok !== null) html('span', { class: `haken-zeichen ${ok ? 'haken-ja' : 'haken-nein'}`, 'aria-hidden': 'true' }, ok ? '✓' : '✗', z);
  html('span', { class: 'haken-text' }, text, z);
  return z;
}
