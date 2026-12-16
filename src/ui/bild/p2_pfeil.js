// Ausgangsmessung, „Aus der Kurve wird ein Pfeil“ in zwei Takten: (a) glatte Kurve mit Höhe und Verspätung,
// (b) Kreis mit drehendem Pfeil in Scheitellänge, der beim Marken-Strich auf den Effektivwert schrumpft. Ohne Animation stehen beide Takte als Standbild da.
import { el, text, html } from '../svg.js';
import { t, mmsText, zahlText } from '../../texte/texte.js';
import '../../texte/phase2.js';
import { hilfeFuer } from '../hilfe.js';
import { betrag, winkel } from '../../kern/komplex.js';

const B = 700, H = 270, CX = 120, CY = 135, R = 100, X0 = 270, W = 340, RAD = Math.PI / 180;

/** lauf: Ausgangsmessung (Lager A). opt: {kreis: Kreis zeigen, f: Fortschritt des Takts (a) 0..1, g: Fortschritt der Drehung (b) 0..1}. Rückgabe {box, kurve(f), kreis(g)}. */
export function zeichnePfeilTakte(parent, lauf, opt = {}) {
  const A = lauf.messung.mittel[0], bet = betrag(A), phi = winkel(A), roh = lauf.messung.roh;
  const box = html('figure', { class: 'p2-pfeil', 'data-betrag': bet, 'data-winkel': phi }, '', parent);
  const svg = el('svg', { viewBox: `0 0 ${B} ${H}`, class: 'diagramm', role: 'img', 'aria-label': `${t('p2.pfeil.kurve')}, ${t('p2.pfeil.pfeil', { v: mmsText(bet), w: Math.round(phi) })}` }, box);
  const defs = el('defs', {}, svg);
  const m = el('marker', { id: 'p2-spitze', viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 5, markerHeight: 5, orient: 'auto-start-reverse' }, defs);
  el('path', { d: 'M0 1 L10 5 L0 9 L2 5 Z', class: 'p2-spitze' }, m);
  const peak = Math.SQRT2 * bet, Y = (v) => CY - (v / peak) * R, XP = X0 + (phi / 360) * W;
  // Takt (a): Kurve
  const a = el('g', { class: 'p2-takt-a' }, svg);
  for (const x of [X0, X0 + W]) el('line', { x1: x, y1: CY - R - 14, x2: x, y2: CY + R + 8, class: 'marke' }, a);
  el('line', { x1: X0, y1: CY, x2: X0 + W, y2: CY, class: 'gitter' }, a);
  text(t('p2.pfeil.marke'), { x: X0, y: CY + R + 24, class: 'achsen-zahl', 'text-anchor': 'middle' }, a);
  const m0 = roh.marken[0], m1 = roh.marken[1], i0 = Math.ceil(m0 * roh.fs), i1 = Math.floor(m1 * roh.fs), rp = [];
  for (let i = i0; i <= i1; i++) rp.push([X0 + ((roh.zeit[i] - m0) / (m1 - m0)) * W, Math.max(CY - R * 1.3, Math.min(CY + R * 1.3, Y(roh.signale[0][i])))]);
  const rohLinie = el('polyline', { class: 'p2-roh-blass' }, a), glatt = el('polyline', { class: 'spur spur-a p2-glatt' }, a);
  const gp = []; for (let g = 0; g <= 360; g += 3) gp.push([X0 + (g / 360) * W, CY - R * Math.cos((g - phi) * RAD)]);
  const punkte = (p, f) => p.slice(0, Math.max(2, Math.round(p.length * f))).map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const masse = el('g', { class: 'p2-masse' }, a);
  el('line', { x1: X0 + W + 26, y1: CY - R, x2: X0 + W + 26, y2: CY + R, class: 'p2-mass', 'marker-start': 'url(#p2-spitze)', 'marker-end': 'url(#p2-spitze)' }, masse);
  text(t('p2.pfeil.hoehe'), { x: X0 + W + 34, y: CY + 5, class: 'p2-mass-text' }, masse);
  el('line', { x1: X0, y1: CY - R - 14, x2: XP, y2: CY - R - 14, class: 'p2-mass', 'marker-start': 'url(#p2-spitze)', 'marker-end': 'url(#p2-spitze)' }, masse);
  el('line', { x1: XP, y1: CY - R - 18, x2: XP, y2: CY - R, class: 'marke' }, masse);
  text(t('p2.pfeil.verspaetung', { w: Math.round(phi) }), { x: X0 + W / 2 + 40, y: CY - R - 20, class: 'p2-mass-text', 'text-anchor': 'middle' }, masse);
  // Takt (b): Kreis mit Pfeil
  const b = el('g', { class: 'p2-takt-b' }, svg);
  el('circle', { cx: CX, cy: CY, r: R, class: 'gitter-kreis' }, b);
  el('line', { x1: CX, y1: CY - R - 8, x2: CX, y2: CY + R + 8, class: 'achse' }, b);
  el('line', { x1: CX - R - 8, y1: CY, x2: CX + R + 8, y2: CY, class: 'achse' }, b);
  text('0°', { x: CX + 6, y: CY - R - 12, class: 'achsen-zahl' }, b);
  const faden = el('line', { class: 'p2-faden' }, b), punkt = el('circle', { r: 4, class: 'p2-punkt' }, b);
  const pfeil = el('line', { x1: CX, y1: CY, class: 'p2-pfeil-linie', 'marker-end': 'url(#p2-spitze)' }, b);
  const beschr = text(t('p2.pfeil.pfeil', { v: mmsText(bet), w: Math.round(phi) }), { x: 4, y: CY + R + 26, class: 'p2-pfeil-text' }, b);
  beschr.dataset.betrag = mmsText(bet); beschr.dataset.winkel = String(Math.round(phi));
  // Beschriftung am Pfeil selbst (Rückmeldung 15.12. nachmittags, Ausgangsmessung 6): „Ausgangsmessung“ neben der Spitze
  const name = text(t('p2.pfeil.name'), { class: 'p2-pfeil-name' }, b);
  // „?“ am Wort Effektivwert (Drehbuch Phase 2 Bild 6)
  const eff = html('figcaption', { class: 'p2-eff' }, '', box);
  html('span', {}, t('p2.pfeil.eff'), eff);
  hilfeFuer(eff.firstChild, 'effektivwert', eff);

  function kurve(f) { rohLinie.setAttribute('points', punkte(rp, f)); glatt.setAttribute('points', punkte(gp, f)); masse.style.opacity = f < 1 ? '0' : '1'; }
  /** g: 0..1 eine Umdrehung in Scheitellänge, bei 1 steht der Pfeil beim Marken-Strich; 1..1,25 schrumpft er auf den Effektivwert. */
  function kreis(g) {
    const th = Math.min(g, 1) * 360, al = (th - phi) * RAD, s = Math.max(0, Math.min(1, (g - 1) / 0.25));
    const L = R * (1 - (1 - Math.SQRT1_2) * s), tx = CX + L * Math.sin(al), ty = CY - L * Math.cos(al);
    pfeil.setAttribute('x2', tx.toFixed(1)); pfeil.setAttribute('y2', ty.toFixed(1));
    const px = g >= 1 ? X0 : X0 + (th / 360) * W, hy = CY - R * Math.cos(al);
    faden.setAttribute('x1', (CX + R * Math.sin(al)).toFixed(1)); faden.setAttribute('y1', hy.toFixed(1)); faden.setAttribute('x2', px.toFixed(1)); faden.setAttribute('y2', hy.toFixed(1));
    punkt.setAttribute('cx', px.toFixed(1)); punkt.setAttribute('cy', hy.toFixed(1));
    faden.style.opacity = punkt.style.opacity = g > 1 ? '0' : '1';
    box.dataset.laenge = (L / R).toFixed(3);
    beschr.style.opacity = s >= 1 ? '1' : '0';
    const rechts = Math.sin(al) >= 0;
    name.setAttribute('x', (tx + (rechts ? 8 : -8)).toFixed(1)); name.setAttribute('y', (ty + (Math.cos(al) >= 0 ? -6 : 16)).toFixed(1));
    name.setAttribute('text-anchor', rechts ? 'start' : 'end'); name.style.opacity = s >= 1 ? '1' : '0';
    eff.hidden = s < 1;
  }
  const zeigeKreis = (an) => { b.style.display = an ? '' : 'none'; eff.style.display = an ? '' : 'none'; };
  zeigeKreis(!!opt.kreis); kurve(opt.f ?? 1); kreis(opt.g ?? 1.25);
  return { box, kurve, kreis, zeigeKreis };
}
