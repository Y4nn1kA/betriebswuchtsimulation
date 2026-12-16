// Lupe: ein gesicherter Lauf groß auf der Bühne (Klick auf seine Miniatur rechts), mit Werten,
// Knopf „Zurück zum aktuellen Schritt“. Die Sitzung bleibt unverändert.
import { html } from '../svg.js';
import { t, mmsText, zahlText } from '../../texte/texte.js';
import '../../texte/leisten.js';
import { erzeugePfeilbild } from '../pfeilbild.js';
import { betrag, winkel } from '../../kern/komplex.js';
import { laufName } from '../miniatur.js';

const LAGER = ['A', 'B'];

export function lupeBild(l, m, zurueck) {
  return (flaeche) => {
    flaeche.dataset.lupe = String(l.nummer);
    html('p', { class: 'lupe-titel' }, laufName(l, m), flaeche);
    erzeugePfeilbild(flaeche).setze({
      pfeile: [0, 1].map((s) => {
        const z = l.messung.mittel[s];
        return { lager: s, z, art: 'neu', text: t('lupe.pfeil', { s: LAGER[s], v: mmsText(betrag(z)), w: zahlText((winkel(z) + 360) % 360, 0) }) };
      }),
    });
    return { satz: t('lupe.satz'), knopf: { id: 'aktuell', text: t('buehne.aktuell'), tun: zurueck } };
  };
}
