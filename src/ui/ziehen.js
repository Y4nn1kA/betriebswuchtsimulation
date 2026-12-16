// Ziehen mit Zeigerereignissen (Maus, Stift, Finger): ein Gewicht folgt dem Zeiger, Ablegen meldet die Stelle.
// Bewegt sich der Zeiger kaum, gilt es als Klick (für Tastatur- und Klickbedienung).
import { html } from './svg.js';

/**
 * evt: pointerdown; beschriftung: Text am gezogenen Gewicht.
 * rueck: {ueber(x, y), ablegen(x, y), klick()} mit Bildschirmkoordinaten.
 */
export function starteZiehen(evt, beschriftung, rueck) {
  const quelle = evt.currentTarget ?? evt.target, x0 = evt.clientX, y0 = evt.clientY, id = evt.pointerId;
  let geist = null;
  quelle.setPointerCapture?.(id);
  const bewegen = (e) => {
    if (e.pointerId !== id) return;
    if (!geist && Math.hypot(e.clientX - x0, e.clientY - y0) < 4) return;
    if (!geist) {
      geist = html('div', { class: 'gewicht-geist', 'aria-hidden': 'true' }, beschriftung, document.body);
      document.documentElement.classList.add('zieht-gewicht');
    }
    geist.style.left = `${e.clientX}px`;
    geist.style.top = `${e.clientY}px`;
    rueck.ueber(e.clientX, e.clientY);
  };
  const ende = (e) => {
    if (e.pointerId !== id) return;
    quelle.removeEventListener('pointermove', bewegen);
    quelle.removeEventListener('pointerup', ende);
    quelle.removeEventListener('pointercancel', ende);
    document.documentElement.classList.remove('zieht-gewicht');
    if (geist) { geist.remove(); if (e.type === 'pointerup') rueck.ablegen(e.clientX, e.clientY); else rueck.ueber(null, null); }
    else if (e.type === 'pointerup') rueck.klick();
  };
  quelle.addEventListener('pointermove', bewegen);
  quelle.addEventListener('pointerup', ende);
  quelle.addEventListener('pointercancel', ende);
  evt.preventDefault();
}
