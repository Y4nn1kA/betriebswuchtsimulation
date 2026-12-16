// Ausgangsmessung, Eingangsprüfung: vier Haken erscheinen nacheinander, je mit Beleg.
import { html } from '../svg.js';
import { t, zahlText } from '../../texte/texte.js';
import '../../texte/phase2.js';
import { hilfeFuer } from '../hilfe.js';
import { animiere } from '../animation.js';

/** Textwerte der vier Prüfpunkte aus der Bewertung des Rechenkerns. */
const BELEGE = {
  gleichmaessig: (w) => ({ n: Math.round(w.n), dn: Math.max(1, Math.ceil(w.dn)) }),
  wiederholbar: (w) => ({ b: zahlText(w.b * 100, 1), w: zahlText(w.w, 1) }),
  drehtakt: (w) => ({ p: Math.round(w.anteil * 100) }),
  gefahrlos: () => ({}),
};
const SCHLUESSEL = { gleichmaessig: 'gleich', wiederholbar: 'wieder', drehtakt: 'takt', gefahrlos: 'gefahr' };

/** lauf: Ausgangsmessung. opt: {animation}. Rückgabe {box, ok, aufraeumen()}. */
export function zeichneEingangspruefung(parent, lauf, opt = {}) {
  const b = lauf.bewertung, box = html('div', { class: 'p2-pruefung', 'data-ok': String(b.ok) }, '', parent);
  html('h3', { class: 'p2-pruef-titel' }, t('p2.pruef.titel'), box);
  const liste = html('ul', { class: 'p2-haken' }, '', box), hilfeOrt = html('div', {}, '', box);
  const zeilen = b.punkte.map((p) => {
    const li = html('li', { class: `haken ${p.ok ? 'ok' : 'nein'}`, 'data-punkt': p.id, 'data-ok': String(p.ok) },
      t(`p2.pruef.${SCHLUESSEL[p.id]}.${p.ok ? 'ja' : 'nein'}`, BELEGE[p.id](p.werte)), liste);
    if (p.id === 'wiederholbar') hilfeFuer(li, 'wiederholbar', hilfeOrt);
    return li;
  });
  // Nacheinander erscheinen über den gemeinsamen Animationshelfer: meldet „läuft“, Abbrechen zeigt sofort alle
  const DAUER = 500 + zeilen.length * 650, zeigeBis = (ms) => zeilen.forEach((li, i) => { li.hidden = ms < 500 + i * 650; });
  if (opt.animation) animiere(DAUER, (f) => zeigeBis(DAUER * (1 - Math.cbrt(1 - f))));
  return { box, ok: b.ok, aufraeumen() { zeigeBis(Infinity); } };
}
