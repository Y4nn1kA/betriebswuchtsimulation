// Pfeildiagramm (Zeigerdiagramm) für die Bühne: Lager A und B immer zugleich, nebeneinander, gleich groß und im
// gleichen Maßstab (Rückmeldung 15.12. nachmittags, Regel 6 und Frage 3 A). Je Lager Überschrift in der Lagerfarbe,
// darunter das Bild und die Haken-Zeile; unten eine gemeinsame Legende. Beschriftete Pfeile, ältere als blasse
// Punkte, grüner Zielkreis. 0° oben, Winkel gegen den Uhrzeigersinn wie auf der Scheibe.
import { el, text, html } from './svg.js';
import { t, zahlText } from '../texte/texte.js';
import { betrag } from '../kern/komplex.js';
import { bildpunkt } from './zeigerbild.js';
import { hilfeFuer } from './hilfe.js';
import { hakenZeile } from './gliederung.js';

const R = 118, M = 150;
const LAGER = ['A', 'B'];
let zaehler = 0;

function schritt(max) {
  const roh = max / 4, p = 10 ** Math.floor(Math.log10(roh)), f = roh / p;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p;
}
/** Legendentext ohne den Lagernamen vorn („Lager A · Ausgangsmessung“ → „Ausgangsmessung“). */
const ohneLager = (s) => s.replace(/^(?:Lager|Bearing)\s[AB]\s·\s/, '');

/**
 * Rückgabe {setze(szene), box, spalten}.
 * szene: {pfeile: [{lager: 0|1, z, von?, art: 'ausgang'|'neu'|'grau'|'erwartet'|'wirkung'|'ausgleich'|'rest', text, nr?}], punkte: [{lager, z}],
 *   nullRing?: [bool, bool] je Lager kleiner grüner Ring im Nullpunkt (Ende der Ausgleichskette),
 *   kreise: [rA, rB] | null, zielText, haken?: [{ok, text, hilfe?} | null, …] je Lager,
 *   hilfe?: {<art> | 'ziel': Hilfeschlüssel oder Liste}: „?“ an der ersten Legendenzeile dieser Art}
 */
/** Ringzahl unter einer Pfeilnummer: ausblenden (die Nummer gehört zur Legende, die Nachbarringe tragen den Maßstab). */
function verdeckeRingzahlen(g) {
  const box = (e) => { try { return e.getBBox(); } catch { return null; } };   // nicht dargestellt: nichts ausblenden
  const nr = [...g.querySelectorAll('.pfeil-nr')].map(box).filter((b) => b && b.width);
  const ringe = [...g.querySelectorAll('.ring-zahl')];
  for (const z of ringe.slice(0, -1)) {   // die äußerste Ringzahl bleibt immer (Maßstab)
    const b = box(z);
    if (b && b.width && nr.some((q) => q.x < b.x + b.width + 2 && b.x < q.x + q.width + 2 && q.y < b.y + b.height + 2 && b.y < q.y + q.height + 2)) z.remove();
  }
}

export function erzeugePfeilbild(parent) {
  const id = ++zaehler;
  const box = html('figure', { class: 'pfeilbild pfeil-paar' }, '', parent);
  const reihe = html('div', { class: 'pfeil-spalten' }, '', box);
  const spalten = LAGER.map((L, s) => {
    const sp = html('div', { class: 'pfeil-spalte', 'data-lager': L }, '', reihe);
    html('h3', { class: `pfeil-kopf lager-${L.toLowerCase()}` }, t('pfeil.lager', { s: L }), sp);
    const svg = el('svg', { viewBox: `${-M} ${-M} ${2 * M} ${2 * M}`, class: 'diagramm pfeil-svg', role: 'img', 'data-lager': L }, sp);
    const defs = el('defs', {}, svg);
    for (const art of ['a', 'b', 'grau', 'a-hell', 'b-hell', 'akzent']) {
      const m = el('marker', { id: `pf${id}${s}-${art}`, viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 5, markerHeight: 5, orient: 'auto-start-reverse' }, defs);
      el('path', { d: 'M0 1 L10 5 L0 9 L2 5 Z', class: `spitze spitze-${art}` }, m);
    }
    return { sp, svg, g: el('g', {}, svg), haken: html('div', { class: 'pfeil-haken' }, '', sp) };
  });
  const legende = html('ul', { class: 'pfeil-legende' }, '', box);
  const hilfeOrt = html('div', { class: 'pfeil-hilfe' }, '', box);
  let szene = null;

  function zeichne() {
    legende.replaceChildren(); hilfeOrt.replaceChildren();
    const punkte = szene.punkte ?? [], kreise = szene.kreise ?? [];
    const enden = szene.pfeile.flatMap((p) => [p.z, p.von ?? { re: 0, im: 0 }]);
    const max = Math.max(1e-3, ...enden.map(betrag), ...punkte.map((p) => betrag(p.z)), ...kreise.map((r) => r * 1.2));
    const st = schritt(max), rand = Math.ceil(max / st) * st, k = R / rand;
    box.dataset.massstab = String(k);
    const nummern = [new Map(), new Map()];   // je Lager: Pfeil → Nummer (je Lager von 1 an, gleiche Reihenfolge)
    spalten.forEach(({ svg, g, haken }, s) => {
      g.replaceChildren(); haken.replaceChildren();
      for (let r = st; r <= rand + 1e-12; r += st) {
        el('circle', { r: r * k, class: 'gitter-kreis' }, g);
        text(zahlText(r, st < 0.1 ? 3 : st < 1 ? 2 : 1), { x: r * k * 0.71 + 2, y: -r * k * 0.71 - 2, class: 'achsen-zahl ring-zahl' }, g);
      }
      el('line', { x1: 0, y1: -R - 8, x2: 0, y2: R + 8, class: 'achse' }, g);
      el('line', { x1: -R - 8, y1: 0, x2: R + 8, y2: 0, class: 'achse' }, g);
      text('0°', { x: 4, y: -R - 10, class: 'achsen-zahl' }, g);
      text('mm/s', { x: M - 4, y: M - 6, class: 'achsen-zahl', 'text-anchor': 'end' }, g);
      if (szene.kreise) el('circle', { r: szene.kreise[s] * k, class: 'zielkreis', 'data-lager': LAGER[s] }, g);
      for (const p of punkte.filter((q) => q.lager === s)) {
        const q = bildpunkt(p.z, k);
        el('circle', { cx: q.x, cy: q.y, r: 3, class: `pfeil-punkt lager-${LAGER[s].toLowerCase()}` }, g);
      }
      const belegt = []; // Nummern, die schon stehen: eine neue weicht aus, statt sie zu überdecken
      szene.pfeile.filter((p) => p.lager === s).forEach((p, i) => {
        const a = bildpunkt(p.von ?? { re: 0, im: 0 }, k), b = bildpunkt(p.z, k);
        const kl = p.art === 'grau' ? 'grau' : p.art === 'ausgleich' ? 'akzent' : LAGER[s].toLowerCase() + (p.art === 'wirkung' ? '-hell' : '');
        el('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, class: `pfeil pfeil-${p.art} lager-${LAGER[s].toLowerCase()}`,
          'marker-end': p.art === 'rest' ? undefined : `url(#pf${id}${s}-${kl})`, 'data-art': p.art, 'data-lager': LAGER[s], 'data-betrag': betrag(p.z).toFixed(4),
          'data-re': p.z.re.toFixed(6), 'data-im': p.z.im.toFixed(6) }, g);
        if (p.art === 'rest') return;                     // Rest: kurzer Strich ohne Nummer
        const n = p.nr ?? String(i + 1);
        nummern[s].set(p, n);
        const mitte = p.art === 'wirkung' || p.art === 'ausgleich', dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1;
        const lx = mitte ? (a.x + b.x) / 2 - (dy / l) * 14 : b.x + (b.x >= a.x ? 10 : -10);
        const ly = mitte ? (a.y + b.y) / 2 + (dx / l) * 14 + 5 : b.y + (b.y >= a.y ? 16 : -8);
        let x = Math.max(-M + 10, Math.min(M - 10, lx)), y = Math.max(-M + 16, Math.min(M - 4, ly));
        for (let v = 1; v <= 4 && belegt.some((q) => Math.abs(q.x - x) < 14 && Math.abs(q.y - y) < 16); v++) {
          x = Math.max(-M + 10, Math.min(M - 10, lx + (v % 2 ? 15 : -15) * Math.ceil(v / 2)));
        }
        belegt.push({ x, y });
        text(n, { x, y, class: 'pfeil-nr', 'text-anchor': 'middle' }, g);
      });
      verdeckeRingzahlen(g);
      if (szene.nullRing?.[s]) el('circle', { r: 6, class: 'null-ring', 'data-lager': LAGER[s] }, g);
      const hk = szene.haken?.[s];
      if (hk) { const z = hakenZeile(haken, s, hk.ok, hk.text); if (hk.hilfe) hilfeFuer(z, hk.hilfe); }
      svg.setAttribute('aria-label', `${t('pfeil.lager', { s: LAGER[s] })}: ${szene.pfeile.filter((p) => p.lager === s).map((p) => p.text).join('. ')}`);
    });
    // Gemeinsame Legende: gleiche Nummer und gleicher Text an beiden Lagern → eine Zeile mit beiden Farben
    const benutzt = new Set(), hilfe = (li, art) => {
      if (!szene.hilfe?.[art] || benutzt.has(art)) return;
      benutzt.add(art);
      for (const key of [].concat(szene.hilfe[art])) hilfeFuer(li, key, hilfeOrt);
    };
    if (szene.kreise) {
      const li = html('li', { class: 'leg-ziel' }, '', legende);
      html('span', { class: 'leg-muster leg-zielkreis' }, '', li);
      li.append(szene.zielText ?? '');
      hilfe(li, 'ziel');
    }
    const zeilen = [];
    for (const s of [0, 1]) for (const [p, n] of nummern[s]) {
      if (p.art === 'rest') continue;
      const txt = ohneLager(p.text), da = zeilen.find((z) => z.n === n && z.art === p.art && z.txt === txt);
      if (da) da.lager.push(s); else zeilen.push({ n, art: p.art, txt, voll: p.text, lager: [s] });
    }
    for (const z of zeilen) {
      const li = html('li', { 'data-art': z.art }, '', legende);
      for (const s of z.lager) html('span', { class: `leg-muster leg-${z.art} lager-${LAGER[s].toLowerCase()}` }, z.n, li);
      li.append(z.lager.length === 2 ? z.txt : z.voll);
      hilfe(li, z.art);
    }
  }

  function setze(s) { szene = s; zeichne(); }
  return { setze, box, spalten: spalten.map((x) => x.sp), svg: spalten[0].svg };
}
