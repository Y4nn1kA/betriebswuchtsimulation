// Ausgangsmessung, Rohsignal: die Zeitsignale beider Lager untereinander (A oben, B unten), gleicher Maßstab,
// Marken-Striche (Rückmeldung 15.12. nachmittags, Regel 6). Kein Umschalter.
import { t } from '../../texte/texte.js';
import '../../texte/phase2.js';
import { html } from '../svg.js';
import { erzeugeZeitsignal, spitze } from '../zeitsignal.js';

/** lauf: Ausgangsmessung. Rückgabe {box, zeichne(f)}: f = Anteil des schon geschriebenen Signals. */
export function zeichneRohsignal(parent, lauf) {
  const box = html('div', { class: 'p2-signal', 'data-gesamt': lauf.bewertung.gesamt.join(' ') }, '', parent);
  const roh = lauf.messung.roh, ymax = spitze(roh);
  const zs = [0, 1].map((k) => {
    const z = erzeugeZeitsignal(box);
    z.box.dataset.kanal = 'AB'[k]; z.box.dataset.gesamt = String(lauf.bewertung.gesamt[k]);
    const titel = z.box.querySelector('.instrument-titel');
    titel.textContent = t('pfeil.lager', { s: 'AB'[k] }); titel.classList.add(`lager-${'ab'[k]}`);
    z.setze(roh, { nur: k, ymax });
    z.box.dataset.punkte = String(z.box.querySelector(`.spur-${'ab'[k]}`).getAttribute('points').split(' ').length);
    return z;
  });
  return { box, zeichne: (f) => zs.forEach((z) => z.zeichne(f)) };
}
