// Einrichten, Bild 1: großer Rotor zum Ziehen (Rastlogik aus kern/einrichten.js), darunter der Rahmen „Scheiben“
// (p1_scheiben.js). Der Rotor bleibt beim Neuzeichnen derselbe Knoten, sonst risse das Ziehen ab.
import { html, el } from '../svg.js';
import { erzeugeSeitenansicht } from '../rotorbild.js';
import { t } from '../../texte/texte.js';
import '../../texte/phase1.js';
import { baueScheiben } from './p1_scheiben.js';
import { rasteLage, setzeDurchmesser, erlaubteLagen, hinzufuegen, entfernen } from '../../kern/einrichten.js';
import { GRENZEN } from '../../kern/rotor.js';

/** Zeichnet neu und legt je Scheibe eine breite, unsichtbare Greiffläche darüber (die Scheibe ist am Handy nur wenige Pixel breit). */
function zeichne(konfig) {
  sicht.aktualisiere(konfig, aktiv, erlaubteLagen(konfig, aktiv));
  for (const g of sicht.svg.querySelectorAll('.scheibe')) {
    const s = konfig.scheiben[Number(g.dataset.index)];
    g.insertBefore(el('rect', { x: s.z - 40, y: -s.D / 2, width: 80, height: s.D, class: 'greif-flaeche' }), g.querySelector('.griff'));
  }
}

let sicht = null, wurzel = null, cur = null, aktiv = 0, refokus = false, fokusNach = null;

/** Übernehmen; el: Bedienelement im Rahmen, das nach dem Neuzeichnen den Fokus zurückbekommt. */
const setze = (konfig, i, el = null) => {
  if (el) fokusNach = { klasse: el.classList[0], i };
  if (JSON.stringify(konfig) === JSON.stringify(cur.eingabe.konfig)) { cur.zeichne(); return; }
  aktiv = i;
  cur.aendereEingabe({ konfig });
};
const aktuell = () => cur.eingabe.konfig;

function erzeuge() {
  wurzel = html('div', { class: 'p1-rotor' });
  sicht = erzeugeSeitenansicht(wurzel, {
    lage: (i, z) => setze(rasteLage(aktuell(), i, z), i),
    durchmesser: (i, D) => setze(setzeDurchmesser(aktuell(), i, D), i),
    auswahl: (i) => { if (i !== aktiv) { aktiv = i; zeichne(aktuell()); } },
    taste: (i, key) => {
      const s = aktuell().scheiben[i];
      refokus = true;
      if (key === 'ArrowLeft' || key === 'ArrowRight') {
        const lagen = erlaubteLagen(aktuell(), i);
        const z = key === 'ArrowRight' ? lagen.find((x) => x > s.z) : [...lagen].reverse().find((x) => x < s.z);
        if (z !== undefined) setze(rasteLage(aktuell(), i, z), i);
      } else setze(setzeDurchmesser(aktuell(), i, s.D + (key === 'ArrowUp' ? 1 : -1) * GRENZEN.DSchritt), i);
    },
  });
  // Nach jedem Neuzeichnen verliert der Knoten den Zeigerfang: beim nächsten Zug wieder fangen.
  sicht.svg.addEventListener('pointermove', (e) => {
    if (sicht.zieht() && e.buttons && !sicht.svg.hasPointerCapture(e.pointerId)) sicht.svg.setPointerCapture(e.pointerId);
  });
  window.addEventListener('pointerup', (e) => {
    if (sicht.zieht()) sicht.svg.dispatchEvent(new PointerEvent('pointerup', { pointerId: e.pointerId }));
  });
}

export function baueRotor(ctx, flaeche) {
  cur = ctx;
  if (!sicht) erzeuge();
  const konfig = ctx.eingabe.konfig;
  aktiv = Math.min(aktiv, konfig.scheiben.length - 1);
  flaeche.append(wurzel);
  zeichne(konfig);
  if (refokus) { refokus = false; wurzel.querySelector(`.scheibe[data-index="${aktiv}"]`)?.focus(); }

  const rahmen = baueScheiben(ctx, flaeche, {
    setze, aktiv,
    vorschau: (k, i) => { aktiv = i; sicht.aktualisiere(k, i, erlaubteLagen(k, i)); },
    minusPlus: {
      minus: () => { const k = entfernen(konfig, aktiv); if (k) setze(k, Math.min(aktiv, k.scheiben.length - 1)); },
      plus: () => { const h = hinzufuegen(konfig); if (h) setze(h.konfig, h.index); },
    },
  });
  if (fokusNach) { rahmen.querySelector(`[data-index="${fokusNach.i}"] .${fokusNach.klasse}`)?.focus(); fokusNach = null; }
  return { knopf: { id: 'weiter', text: t('buehne.weiter'), tun: ctx.weiter } };
}
