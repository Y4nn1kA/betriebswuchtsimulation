// Einrichten, Bild 3, Stufe 2: „Unwucht selbst festlegen“. Je Scheibe ein Pfeil zum Ziehen (0° oben, gegen den
// Uhrzeigersinn wie die Löcher), dazu Masse und Winkel als Felder. Am Feld steht der erlaubte Bereich für genau diese
// Kombination (grammBereich, src/kern/eigene.js); jeder Wert darin wird angenommen, darüber setzt das Feld sichtbar
// auf die Grenze und ein Satz sagt warum (Rückmeldung 15.12. Punkt 5).
import { el, html } from '../svg.js';
import { t, grammText, zahlText, EBENEN } from '../../texte/texte.js';
import '../../texte/stufe2.js';
import { grammGrenzen, grundUnwucht, grammBereich } from '../../kern/eigene.js';
import { aendere } from '../../kern/verlauf.js';

const R = 46, M = 56;
let zieht = null; // {j, rect, ctx}
let hinweis = null; // {j, schluessel, stand}: zuletzt begrenzt; gilt nur, solange die Unwucht genau so bleibt
/** Beim Wechsel des Bildes vergessen (app.js). */
export const vergissHinweis = () => { hinweis = null; };

/** Liste so kürzen, dass sie erlaubt ist: nur Scheibe j (oder alle, j < 0) wird verkleinert. */
export function rasteUnwucht(k, n, G, liste, j = -1) {
  const neu = (f) => liste.map((u, i) => (j < 0 || i === j ? { ...u, g: Math.floor(u.g * f * 10) / 10 } : u));
  const ok = (f) => !grundUnwucht(k, n, G, neu(f));
  if (!grundUnwucht(k, n, G, liste)) return liste;
  let lo = 0, hi = 1;
  for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (ok(m)) lo = m; else hi = m; }
  return neu(lo);
}

const runden = (u) => ({ g: Math.max(0, Math.round(u.g * 10) / 10), w: ((Math.round(u.w) % 360) + 360) % 360 });

/**
 * Würfel-Güte, die nach dem Setzen dieser Unwucht gilt. Wurde zuvor nur die Wuchtgüte gewechselt, stellt die erste
 * Änderung der Unwucht von der alten auf die neue Güte um (verlauf.aendere); Grenze und Prüfung müssen mit dieser rechnen.
 */
const gueteNach = (ctx, unwucht) => aendere(ctx.app.verlauf, { unwucht }).eingabe.Gw ?? ctx.eingabe.G;

function setzeScheibe(ctx, j, u) {
  const e = ctx.eingabe, neu = e.unwucht.map((x, i) => (i === j ? runden(u) : x));
  const G = gueteNach(ctx, neu), b = grammBereich(e.konfig, e.n, G, neu, j);
  hinweis = null;
  if (!b) { hinweis = { j, schluessel: 'p1.unwucht.winkelNicht', stand: JSON.stringify(e.unwucht) }; ctx.zeichne(); return; }
  if (neu[j].g > b.bis) { neu[j] = { ...neu[j], g: b.bis }; hinweis = { j, schluessel: `p1.unwucht.mehr.${b.oben}` }; }
  else if (neu[j].g < b.von) { neu[j] = { ...neu[j], g: b.von }; hinweis = { j, schluessel: `p1.unwucht.weniger.${b.unten}` }; }
  if (hinweis) hinweis.stand = JSON.stringify(neu);
  ctx.aendereEingabe({ unwucht: neu });
}

function ausPunkt(rect, x, y, gmax) {
  const px = ((x - rect.left) / rect.width) * 2 * M - M, py = ((y - rect.top) / rect.height) * 2 * M - M;
  const w = (Math.atan2(-px, -py) * 180) / Math.PI;
  return { g: Math.min(1, Math.hypot(px, py) / R) * gmax, w };
}

window.addEventListener('pointermove', (ev) => {
  if (!zieht) return;
  const { j, rect, ctx, gmax } = zieht;
  setzeScheibe(ctx, j, ausPunkt(rect, ev.clientX, ev.clientY, gmax));
});
window.addEventListener('pointerup', () => { zieht = null; });

// Maßstab des Kreises je Scheibe: größte Grenze über acht Richtungen, wenn die übrigen Scheiben leer sind (mal 1,25).
// So füllt ein erlaubter Pfeil den Kreis sichtbar; je Einstellung einmal gerechnet.
const massstab = new Map();
function kreisMassstab(k, n, G) {
  const key = JSON.stringify([k, n, G]);
  if (!massstab.has(key)) {
    if (massstab.size > 32) massstab.clear();
    const leer = k.scheiben.map(() => ({ g: 0, w: 0 })), gmax = grammGrenzen(k, n, G);
    massstab.set(key, k.scheiben.map((_, j) => {
      const b = Math.max(...[0, 45, 90, 135, 180, 225, 270, 315].map((w) => grammBereich(k, n, G, leer.map((u, i) => (i === j ? { g: 0, w } : u)), j)?.bis ?? 0));
      return Math.min(gmax[j], Math.max(1, b * 1.25));
    }));
  }
  return massstab.get(key);
}

/** Zeichnet die Felder je Scheibe. */
export function baueEigeneUnwucht(ctx, parent) {
  const e = ctx.eingabe, G = gueteNach(ctx, e.unwucht), gmax = kreisMassstab(e.konfig, e.n, G).map((x, j) => Math.max(x, e.unwucht[j].g));
  const box = html('div', { class: 'p1-eigen' }, '', parent);
  e.unwucht.forEach((u, j) => {
    const zeile = html('div', { class: 'p1-eigen-scheibe', 'data-ebene': j }, '', box);
    html('p', { class: 'p1-titel' }, t('p1.unwucht.ebene', { e: EBENEN[j] }), zeile);
    const svg = el('svg', { viewBox: `${-M} ${-M} ${2 * M} ${2 * M}`, class: 'p1-eigen-bild', role: 'img',
      'aria-label': t('p1.unwucht.pfeil', { e: EBENEN[j], g: grammText(u.g), w: u.w }) }, zeile);
    el('circle', { r: R, class: 'p1-eigen-kreis' }, svg);
    el('line', { x1: 0, y1: -R - 6, x2: 0, y2: -R + 4, class: 'p1-eigen-marke' }, svg);
    const L = (u.g / gmax[j]) * R, a = (u.w * Math.PI) / 180;
    el('line', { x1: 0, y1: 0, x2: -L * Math.sin(a), y2: -L * Math.cos(a), class: 'p1-eigen-pfeil' }, svg);
    el('circle', { cx: -L * Math.sin(a), cy: -L * Math.cos(a), r: 5, class: 'p1-eigen-griff' }, svg);
    svg.addEventListener('pointerdown', (ev) => {
      zieht = { j, rect: svg.getBoundingClientRect(), ctx, gmax: gmax[j] };
      setzeScheibe(ctx, j, ausPunkt(zieht.rect, ev.clientX, ev.clientY, gmax[j]));
      ev.preventDefault();
    });
    // Erlaubter Bereich bei genau diesem Winkel und den übrigen Scheiben
    const b = grammBereich(e.konfig, e.n, G, e.unwucht, j) ?? { von: 0, bis: u.g };
    const felder = html('div', { class: 'p1-eigen-felder' }, '', zeile);
    const begrenzt = hinweis?.j === j && hinweis.stand === JSON.stringify(e.unwucht);
    const feld = (cls, label, wert, einheit, attrs, aus) => {
      const l = html('label', { class: 'p1-eigen-feld' }, '', felder);
      html('span', {}, label, l);
      const rahmen = html('span', { class: 'p1-eigen-eingabe' }, '', l);
      const inp = html('input', { type: 'text', class: cls, value: wert, inputmode: 'decimal', ...attrs }, '', rahmen);
      html('span', { class: 'p1-eigen-einheit', 'aria-hidden': 'true' }, einheit, rahmen);
      inp.addEventListener('change', () => { const v = Number(inp.value.trim().replace(',', '.')); if (inp.value.trim() !== '' && Number.isFinite(v)) setzeScheibe(ctx, j, aus(v)); else ctx.zeichne(); });
      return inp;
    };
    const gf = feld('p1-eigen-g', t('p1.unwucht.gramm'), zahlText(u.g, 1), 'g', { 'aria-label': t('p1.unwucht.grammAria', { e: EBENEN[j] }), 'data-von': b.von, 'data-bis': b.bis }, (v) => ({ ...u, g: v }));
    feld('p1-eigen-w', t('p1.unwucht.winkel'), u.w, '°', { 'aria-label': t('p1.unwucht.winkelAria', { e: EBENEN[j] }) }, (v) => ({ ...u, w: v }));
    if (begrenzt) gf.classList.add('begrenzt');
    html('p', { class: 'p1-eigen-grenze', 'data-von': b.von, 'data-bis': b.bis },
      b.von > 0 ? t('p1.unwucht.bereich', { a: grammText(b.von), g: grammText(b.bis) }) : t('p1.unwucht.grenze', { g: grammText(b.bis) }), zeile);
    if (begrenzt) html('p', { class: 'p1-eigen-grund', role: 'status' }, t(hinweis.schluessel), zeile);
  });
  return box;
}

/** Anfangswerte beim Einschalten: je Scheibe ein Drittel der Grenze bei 0°, dann eingerastet. */
export function startUnwucht(e) {
  const G = e.Gw ?? e.G, gmax = grammGrenzen(e.konfig, e.n, G);
  return rasteUnwucht(e.konfig, e.n, G, gmax.map((g, j) => ({ g: Math.round(g / 3 * 10) / 10, w: 90 * j })));
}
