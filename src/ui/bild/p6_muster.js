// Phase 6 Bild 4: die Musterlösung „im Kleinen zum Abspielen“ neben der Tabelle (Drehbuch Abschnitt 5).
// Ein kleines Pfeilbild am stärkeren Lager zeigt Lauf für Lauf, wie die Musterlösung den Pfeil in den Zielkreis bringt.
import { html } from '../svg.js';
import { t, zahlText } from '../../texte/texte.js';
import '../../texte/phase6.js';
import { erzeugePfeilbild } from '../pfeilbild.js';

const LAGER = ['A', 'B'];
const SCHRITT_MS = 1300;

function name(l, korrektur) {
  if (l.art === 'ausgang') return t('phase.ausgang');
  if (l.art === 'probelauf') return t('phase.probe');
  if (l.art === 'kontrolllauf') return t('phase.kontrolle');
  return t('p6.m.korrektur', { k: korrektur });
}

/** Zeichnet den Spieler in parent. muster: Sitzung der Musterlösung. Rückgabe {aufraeumen}. */
export function musterSpieler(parent, muster, G) {
  const L = muster.laeufe;
  let k = 0;
  const namen = L.map((l) => name(l, l.art === 'korrekturlauf' ? ++k : 0));
  const box = html('figure', { class: 'p6-spieler' }, '', parent);
  const bild = erzeugePfeilbild(box);
  const leiste = html('div', { class: 'p6-spieler-leiste' }, '', box);
  const knopf = html('button', { type: 'button', class: 'knopf-klein p6-abspielen' }, t('p6.m.abspielen'), leiste);
  const stand = html('span', { class: 'p6-spieler-stand', 'aria-live': 'polite' }, '', leiste);
  let timer = null;

  function zeige(i) {
    const l = L[i], kreis = l.zielkreise ?? null;
    bild.setze({
      pfeile: [0, 1].map((q) => ({ lager: q, z: l.messung.mittel[q], art: i === 0 ? 'ausgang' : 'neu', text: `${t('pfeil.lager', { s: LAGER[q] })} · ${namen[i]}` })),
      punkte: [0, 1].flatMap((q) => L.slice(0, i).map((x) => ({ lager: q, z: x.messung.mittel[q] }))),
      kreise: kreis, zielText: kreis ? t('p4.ziel', { G: zahlText(G, 1) }) : '',
    });
    box.dataset.schritt = String(i);
    stand.textContent = t('p6.m.stand', { nr: i + 1, n: L.length });
  }
  function abspielen() {
    clearTimeout(timer);
    let i = 0;
    const weiter = () => { zeige(i); if (++i < L.length) timer = setTimeout(weiter, SCHRITT_MS); };
    weiter();
  }
  knopf.addEventListener('click', abspielen);
  zeige(L.length - 1);
  return { aufraeumen() { clearTimeout(timer); } };
}
