// Schiebeschalter (role="switch"): ein Baustein für Animation und spätere Schalter.
import { html } from './svg.js';

/** Liefert {knopf, setze(an)}; beiAenderung(an) wird bei Klick oder Leertaste gerufen. */
export function erzeugeSchalter(parent, beschriftung, an, beiAenderung) {
  const knopf = html('button', { type: 'button', class: 'schalter', role: 'switch', 'aria-checked': String(!!an) }, '', parent);
  html('span', { class: 'schalter-bahn', 'aria-hidden': 'true' }, '', knopf);
  html('span', { class: 'schalter-text' }, beschriftung, knopf);
  const setze = (wert) => knopf.setAttribute('aria-checked', String(!!wert));
  knopf.addEventListener('click', () => { const neu = knopf.getAttribute('aria-checked') !== 'true'; setze(neu); beiAenderung(neu); });
  return { knopf, setze };
}
