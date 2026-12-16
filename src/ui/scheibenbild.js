// Vorderansicht der aktiven Scheibe: Löcher 1 bis 12, Loch 1 bei 0° an der Bezugsmarke,
// gezählt gegen den Drehsinn (Drehsinn im Uhrzeigersinn, Zählung gegen den Uhrzeigersinn).
import { el, text, verlauf, svgPunkt } from './svg.js';
import { t, grammText } from '../texte/texte.js';
import { MASCHINE, lochkreisRadius, lochWinkel } from '../kern/rotor.js';

const RW = MASCHINE.wellenD / 2, R_AUSSEN = 200;

/** Punkt bei Winkel w (Grad, 0 oben, gegen den Uhrzeigersinn) und Radius r. */
export const polarPunkt = (w, r) => ({ x: -r * Math.sin((w * Math.PI) / 180), y: -r * Math.cos((w * Math.PI) / 180) });

/** aktion (optional): {greifen(evt, loch), loch(loch)} für Ziehen aus einem Loch und Tastatur. */
export function erzeugeVorderansicht(parent, aktion = {}) {
  const svg = el('svg', { viewBox: `${-R_AUSSEN - 12} ${-R_AUSSEN - 12} ${2 * R_AUSSEN + 24} ${2 * R_AUSSEN + 24}`, class: 'rotor-vorn', role: 'img' }, parent);
  const titel = el('title', {}, svg);
  const defs = el('defs', {}, svg);
  verlauf(defs, 'v-flaeche', [[0, 'st-metall-hell'], [0.55, 'st-metall-mitte'], [1, 'st-metall-dunkel']], { cx: 0.38, cy: 0.3, r: 0.85 }, 'radialGradient');
  verlauf(defs, 'v-rand', [[0, 'st-metall-hell'], [1, 'st-metall-dunkel']], { x1: 0, y1: 0, x2: 1, y2: 1 });
  const scheibe = el('g', { class: 'vorn-scheibe' }, svg);

  const marken = el('g', {}, svg);
  let geometrie = null;
  svg.addEventListener('pointerdown', (e) => {
    const g = e.target.closest('.loch.belegt');
    if (g && aktion.greifen) aktion.greifen(e, Number(g.dataset.loch));
  });
  svg.addEventListener('keydown', (e) => {
    const g = e.target.closest('.loch');
    if (g && aktion.loch && (e.key === 'Enter' || e.key === ' ')) { aktion.loch(Number(g.dataset.loch)); e.preventDefault(); }
  });
  svg.addEventListener('click', (e) => {
    const g = e.target.closest('.loch');
    if (g && aktion.loch && e.detail > 0 && !g.classList.contains('belegt')) aktion.loch(Number(g.dataset.loch));
  });

  /**
   * opt.belegung: Gewichte je Loch (12 Listen); opt.ziel: hervorgehobenes Loch; opt.bedienbar: Löcher fokussierbar;
   * opt.soll: {winkel, teile: [{loch, masse}]} Sollstelle und Zerlegung auf die Nachbarlöcher.
   */
  function aktualisiere(s, ebene, opt = {}) {
    const { belegung = null, ziel = null, bedienbar = false, soll = null, pfeil = null, eng = false } = opt;
    titel.textContent = t('rotor.vorn', { ebene });
    scheibe.replaceChildren();
    const R = s.D / 2, rl = lochkreisRadius(s.D), lochR = rl < 45 ? 4 : 6;
    // eng: nur die Scheibe mit Bezugsmarke (linke Leiste), sonst Platz für Drehsinn und Lochnummern
    if (eng) svg.setAttribute('viewBox', `${-R - 6} ${-R - 36} ${2 * R + 12} ${2 * R + 42}`);
    // Bezugsmarke oben (0°) und Drehsinn im Uhrzeigersinn, dicht an der Scheibe
    marken.replaceChildren();
    const rm = R + 32;
    el('path', { d: `M0 ${-R - 22} l-7 -12 h14 Z`, class: 'bezug-dreieck' }, marken);
    text('0°', { x: 11, y: -R - 25, class: 'beschriftung klein' }, marken);
    const a = polarPunkt(-22, rm), b = polarPunkt(-56, rm);
    el('path', { d: `M${a.x} ${a.y} A${rm} ${rm} 0 0 1 ${b.x} ${b.y}`, class: 'drehsinn' }, marken);
    const sp = polarPunkt(-62, rm), l1 = polarPunkt(-54, rm + 7), l2 = polarPunkt(-54, rm - 7);
    el('path', { d: `M${sp.x} ${sp.y} L${l1.x} ${l1.y} L${l2.x} ${l2.y} Z`, class: 'drehsinn-spitze' }, marken);
    const tp = polarPunkt(-40, rm + 8);
    text(t('rotor.drehsinn'), { x: tp.x + 4, y: tp.y - 4, class: 'beschriftung klein' }, marken);
    el('circle', { r: R, class: 'vorn-rand' }, scheibe);
    el('circle', { r: R - 4, class: 'vorn-flaeche' }, scheibe);
    el('circle', { r: Math.max(RW, Math.min(40, rl - 10)), class: 'vorn-nabe' }, scheibe);
    el('circle', { r: RW, class: 'vorn-welle' }, scheibe);
    el('rect', { x: -3, y: -RW, width: 6, height: 10, class: 'reflex' }, scheibe);
    for (let h = 1; h <= MASCHINE.lochzahl; h++) {
      const p = polarPunkt(lochWinkel(h), rl), q = polarPunkt(lochWinkel(h), R + 11);
      const stapel = belegung?.[h - 1] ?? [];
      const g = el('g', { class: `loch${stapel.length ? ' belegt' : ''}${ziel === h ? ' ziel' : ''}`, 'data-loch': h,
        'data-gewichte': stapel.join('+'), tabindex: bedienbar ? 0 : undefined, role: bedienbar ? 'button' : 'img',
        'aria-label': t(stapel.length ? 'rotor.lochBelegt' : 'rotor.loch', { h, g: grammText(stapel.reduce((a, b) => a + b, 0)) }) }, scheibe);
      el('circle', { cx: p.x, cy: p.y, r: lochR + 9, class: 'loch-fang' }, g);
      el('circle', { cx: p.x, cy: p.y, r: lochR, class: 'loch-bohrung' }, g);
      // Beim Ziehen eines Gewichts: freie Löcher (weniger als drei Gewichte) mit gestricheltem Ring (Regel 7)
      if (stapel.length < 3) el('circle', { cx: p.x, cy: p.y, r: lochR + 4 + 3 * stapel.length, class: 'loch-frei' }, g);
      stapel.forEach((_, k) => el('circle', { cx: p.x, cy: p.y, r: lochR + 2 + 3 * k, class: 'gewicht-ring' }, g));
      if (stapel.length) {
        const m = polarPunkt(lochWinkel(h), rl - lochR - 13);
        text(grammText(stapel.reduce((a, b) => a + b, 0)), { x: m.x, y: m.y + 4, class: 'gewicht-zahl', 'text-anchor': 'middle' }, g);
      }
      text(String(h), { x: q.x, y: q.y + 3.5, class: 'loch-nummer', 'text-anchor': 'middle' }, g);
    }
    if (soll) zeichneSoll(soll, rl, R);
    if (pfeil) zeichnePfeil(pfeil, rl);
    geometrie = { rl };
  }

  function zeichneSoll(soll, rl, R) {  // Grammzahl außen hinter der Lochnummer, nie auf ihr
    const g = el('g', { class: 'soll', 'data-soll-winkel': soll.winkel.toFixed(2) }, scheibe);
    const p = polarPunkt(soll.winkel, rl);
    el('line', { x1: 0, y1: 0, x2: p.x, y2: p.y, class: 'soll-pfeil' }, g);
    el('circle', { cx: p.x, cy: p.y, r: 7, class: 'soll-punkt' }, g);
    for (const teil of soll.teile) {
      if (teil.masse < 1e-9) continue;
      const w = lochWinkel(teil.loch), q = polarPunkt(w, rl), n = polarPunkt(w, R + 11);
      el('line', { x1: 0, y1: 0, x2: q.x, y2: q.y, class: 'soll-teil' }, g);
      // Seitlich: neben der Lochnummer nach außen (Anfang bzw. Ende am Rand der Nummer); oben und unten: darüber bzw. darunter
      const seitlich = Math.abs(n.x) > 0.4 * (R + 11);
      const x = seitlich ? n.x + Math.sign(n.x) * 10 : n.x, y = seitlich ? n.y + 3.5 : n.y + (n.y > 0 ? 17 : -9);
      text(`${grammText(teil.masse)} g`, { x, y, class: 'soll-zahl', 'text-anchor': seitlich ? (n.x > 0 ? 'start' : 'end') : 'middle', 'data-loch': teil.loch }, g);
    }
  }
  /** Unwucht-Pfeil der linken Leiste (gefunden, Soll, wahr): Länge fest bis kurz vor den Lochkreis, Richtung = Winkel. */
  function zeichnePfeil(p, rl) {
    const e = polarPunkt(p.w, rl * 0.82), s1 = polarPunkt(p.w - 14, rl * 0.6), s2 = polarPunkt(p.w + 14, rl * 0.6);
    const g = el('g', { class: 'vorn-pfeil-g', 'data-art': p.art, 'data-winkel': p.w.toFixed(2) }, scheibe);
    const b = polarPunkt(p.w, rl * 0.64);
    el('line', { x1: 0, y1: 0, x2: b.x, y2: b.y, class: `vorn-pfeil art-${p.art}` }, g);
    el('path', { d: `M${e.x} ${e.y} L${s1.x} ${s1.y} L${s2.x} ${s2.y} Z`, class: `vorn-pfeil-spitze art-${p.art}` }, g);
  }
  /** Drehung im Uhrzeigersinn (Drehsinn) für die Animation, f von 0 bis 1 ergibt zwei Umdrehungen. */
  function drehe(f) { scheibe.setAttribute('transform', f > 0 && f < 1 ? `rotate(${(f * 720) % 360})` : ''); }
  /** Loch unter einem Bildschirmpunkt (rastet im Umkreis von 30 mm ein) oder null. */
  function lochBei(x, y) {
    if (!geometrie || x === null) return null;
    const r = svg.getBoundingClientRect();
    if (x < r.left || x > r.right || y < r.top || y > r.bottom) return null;
    const p = svgPunkt(svg, { clientX: x, clientY: y });
    let best = null, d = 30;
    for (let h = 1; h <= MASCHINE.lochzahl; h++) {
      const q = polarPunkt(lochWinkel(h), geometrie.rl), dh = Math.hypot(p.x - q.x, p.y - q.y);
      if (dh < d) { d = dh; best = h; }
    }
    return best;
  }
  return { aktualisiere, svg, drehe, lochBei };
}
