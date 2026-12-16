// Massenkasten: Gewichte der Reihe 1-2-5 in unbegrenzter Zahl. Ziehen in ein Loch oder antippen und dann ein Loch wählen.
import { html } from './svg.js';
import { t, grammText } from '../texte/texte.js';
import { erzeugeRahmen } from './rahmen.js';
import { starteZiehen } from './ziehen.js';

/** aktion: {ziehen(evt, g), waehlen(g)} */
export function erzeugeMassenkasten(parent, aktion) {
  const { box, inhalt } = erzeugeRahmen(parent, 'kasten');
  const reihe = html('div', { class: 'kasten-reihe', role: 'group', 'aria-label': t('instr.kasten') }, '', inhalt);
  let werte = [];

  /** kasten: Gewichte in g; vorschlag: hervorgehobene Gewichte; gewaehlt: angetipptes Gewicht; frei: Ziehen erlaubt. */
  function aktualisiere(kasten, vorschlag = [], gewaehlt = null, frei = true) {
    box.hidden = !kasten;
    if (!kasten) return;
    if (JSON.stringify(kasten) !== JSON.stringify(werte)) {
      werte = kasten;
      reihe.replaceChildren();
      for (const g of kasten) {
        const k = html('button', { type: 'button', class: 'gewicht', 'data-g': g, 'aria-pressed': 'false' }, '', reihe);
        html('span', { class: 'gewicht-koerper', 'aria-hidden': 'true' }, '', k);
        html('span', { class: 'griffpunkte', 'aria-hidden': 'true' }, '', k);   // Ziehen erkennbar (Regel 7)
        html('span', { class: 'gewicht-text' }, `${grammText(g)} g`, k);
        k.addEventListener('pointerdown', (e) => { if (!k.disabled) aktion.ziehen(e, g); });
        k.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { aktion.waehlen(g); e.preventDefault(); } });
      }
    }
    for (const k of reihe.children) {
      const g = Number(k.dataset.g);
      k.classList.toggle('vorschlag', vorschlag.includes(g));
      k.setAttribute('aria-pressed', String(gewaehlt === g));
      k.disabled = !frei;
    }
  }
  return { box, aktualisiere };
}
