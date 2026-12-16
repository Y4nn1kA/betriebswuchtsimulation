// Spektrum A und B bis zum 6-fachen der Drehfrequenz, 1× hervorgehoben.
import { el, text } from './svg.js';
import { t, zahlText } from '../texte/texte.js';
import { erzeugeRahmen } from './rahmen.js';

const B = 300, H = 160, RL = 40, RR = 8, RO = 10, RU = 30, OMAX = 6.5;

export function erzeugeSpektrum(parent) {
  const { box, inhalt } = erzeugeRahmen(parent, 'spektrum');
  const svg = el('svg', { viewBox: `0 0 ${B} ${H}`, class: 'diagramm', role: 'img', 'aria-label': t('instr.spektrum') }, inhalt);
  const g = el('g', {}, svg);
  const breite = B - RL - RR, hoehe = H - RO - RU;

  /** auswertung: Ergebnis von auswerten() (spektren je Kanal, anteil). */
  function setze(auswertung) {
    g.replaceChildren();
    const sp = auswertung.spektren.map((s) => s.filter((x) => x.ordnung > 0 && x.ordnung <= OMAX));
    const ymax = Math.max(...sp.flat().map((x) => x.betrag), 1e-6) * 1.1;
    const X = (o) => RL + (o / OMAX) * breite, Y = (v) => RO + hoehe - (v / ymax) * hoehe;
    el('line', { x1: RL, y1: RO + hoehe, x2: B - RR, y2: RO + hoehe, class: 'achse' }, g);
    el('line', { x1: RL, y1: RO, x2: RL, y2: RO + hoehe, class: 'achse' }, g);
    for (let o = 1; o <= 6; o++) text(`${o}×`, { x: X(o), y: RO + hoehe + 14, class: 'achsen-zahl', 'text-anchor': 'middle' }, g);
    text(zahlText(ymax / 1.1, 2), { x: RL - 5, y: Y(ymax / 1.1) + 4, class: 'achsen-zahl', 'text-anchor': 'end' }, g);
    text(t('achse.mms'), { x: RL + 6, y: RO + 9, class: 'achsen-zahl' }, g);
    text(t('achse.ordnung'), { x: B - RR, y: H - 2, class: 'achsen-zahl', 'text-anchor': 'end' }, g);
    sp.forEach((s, k) => {
      for (const x of s) {
        if (x.betrag < ymax * 0.004) continue;
        const xx = X(x.ordnung) + (k === 0 ? -1.6 : 1.6), eins = Math.abs(x.ordnung - 1) < 1e-9;
        el('line', { x1: xx, y1: Y(0), x2: xx, y2: Y(x.betrag), class: `linie-spektrum spur-${k ? 'b' : 'a'}${eins ? ' eins' : ''}` }, g);
      }
    });
    const p = sp.map((s) => s.find((x) => Math.abs(x.ordnung - 1) < 1e-9)?.betrag ?? 0);
    box.dataset.einsA = String(p[0]); box.dataset.einsB = String(p[1]); box.dataset.anteil = String(auswertung.anteil);
  }
  return { box, setze };
}
