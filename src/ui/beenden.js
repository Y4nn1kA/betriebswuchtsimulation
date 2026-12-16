// „Simulation beenden“ im Kopf neben „Animation“ (Rückmeldung 16.12.): sichtbar, sobald ein Weg gewählt ist.
// Ein Klick fragt nach („Wirklich beenden? Ja / Nein“), erst „Ja“ führt zurück zum Start. Keine Browser-Dialoge.
import { html } from './svg.js';
import { t } from '../texte/texte.js';

/** Liefert {zeige(sichtbar)}; beenden() wird nach „Ja“ gerufen. */
export function erzeugeBeenden(parent, beenden) {
  const ort = html('span', { class: 'kopf-beenden', hidden: '' }, '', parent);
  // Am Handy ist der Kopf schmal: dort die kurzen Fassungen („Beenden“, „Beenden?“)
  const knopf = html('button', { type: 'button', class: 'kopf-knopf', 'data-aktion': 'simulation-beenden', 'aria-label': t('kopf.beenden') }, '', ort);
  html('span', { class: 'lang', 'aria-hidden': 'true' }, t('kopf.beenden'), knopf);
  html('span', { class: 'kurz', 'aria-hidden': 'true' }, t('kopf.beendenKurz'), knopf);
  const frage = html('span', { class: 'kopf-frage', role: 'group', 'aria-label': t('kopf.beendenFrage'), hidden: '' }, '', ort);
  const satz = html('span', { class: 'kopf-frage-text', 'aria-hidden': 'true' }, '', frage);
  html('span', { class: 'lang' }, t('kopf.beendenFrage'), satz);
  html('span', { class: 'kurz' }, t('kopf.beendenFrageKurz'), satz);
  const ja = html('button', { type: 'button', class: 'kopf-knopf kopf-ja', 'data-aktion': 'beenden-ja' }, t('kopf.ja'), frage);
  const nein = html('button', { type: 'button', class: 'kopf-knopf', 'data-aktion': 'beenden-nein' }, t('kopf.nein'), frage);

  const fragen = (an) => {
    knopf.hidden = an; frage.hidden = !an;
    (an ? nein : knopf).focus();
  };
  knopf.addEventListener('click', () => fragen(true));
  nein.addEventListener('click', () => fragen(false));
  ja.addEventListener('click', () => { frage.hidden = true; knopf.hidden = false; beenden(); });
  frage.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); fragen(false); } });

  return {
    zeige(sichtbar) {
      ort.hidden = !sichtbar;
      if (!sichtbar) { frage.hidden = true; knopf.hidden = false; }
    },
  };
}
