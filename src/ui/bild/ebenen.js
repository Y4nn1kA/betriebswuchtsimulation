// Kopf „Ebene I“ für Probelauf und Setzen (Rückmeldung 15.12. Punkt 7): kleiner Rotor mit hervorgehobener
// Scheibe, bei mehreren Ebenen ein deutlicher Schrittanzeiger mit Haken je erledigter Ebene (springen möglich).
import { html } from '../svg.js';
import { t, EBENEN } from '../../texte/texte.js';
import '../../texte/leisten.js';
import { erzeugeSeitenansicht } from '../rotorbild.js';

/** o: {konfig, j, erledigt: [bool], waehle(i) | null, gesperrt(i) → bool} */
export function ebenenKopf(parent, o) {
  const m = o.konfig.scheiben.length;
  const kopf = html('div', { class: 'ebenen-kopf', 'data-ebene': EBENEN[o.j] }, '', parent);
  const rotorOrt = html('div', { class: 'ebenen-rotor-ort', 'aria-hidden': 'true' }, '', kopf);
  const seite = erzeugeSeitenansicht(rotorOrt, { lage() {}, durchmesser() {}, auswahl() {}, taste() {} });
  seite.svg.classList.add('ebenen-rotor');
  seite.svg.setAttribute('tabindex', '-1');
  seite.aktualisiere(o.konfig, o.j);
  if (m === 1) {
    html('p', { class: 'ebenen-titel' }, t('kopf.ebene', { e: EBENEN[0] }), kopf);
    return kopf;
  }
  const reihe = html('div', { class: 'ebenen-schritte', role: 'group', 'aria-label': t('maschine.ebenen') }, '', kopf);
  for (let i = 0; i < m; i++) {
    const fertig = !!o.erledigt?.[i];
    const b = html('button', { type: 'button', class: 'ebenen-schritt', 'data-ebene': i, 'data-erledigt': fertig ? 'ja' : 'nein',
      'aria-current': i === o.j ? 'step' : undefined, 'aria-label': fertig ? t('kopf.erledigt', { e: EBENEN[i] }) : t('kopf.ebene', { e: EBENEN[i] }) },
    t('kopf.ebene', { e: EBENEN[i] }), reihe);
    if (!o.waehle || o.gesperrt?.(i)) b.disabled = true;
    else b.addEventListener('click', () => o.waehle(i));
  }
  return kopf;
}
