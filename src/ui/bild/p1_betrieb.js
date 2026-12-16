// Einrichten, Bild 2: Rahmen „Drehzahl“ (Resonanzkurve und Schiene, Frage 2 C) und Rahmen „Wuchtgüte“ mit der
// erlaubten Restunwucht. Der Regler springt nie: er zeigt immer die gewählte Drehzahl, auch wenn sie gesperrt ist.
import { html } from '../svg.js';
import { t, grammText } from '../../texte/texte.js';
import '../../texte/phase1.js';
import { drehzahlSkala } from '../../kern/wuerfel.js';
import { ziel } from '../../kern/toleranz.js';
import { GRENZEN } from '../../kern/rotor.js';
import { EIGENE_GUETE, rasteGuete } from '../../kern/eigene.js';
import '../../texte/stufe2.js';
import { rahmenFeld } from '../gliederung.js';
import { zeichneResonanz } from './p1_resonanz.js';

const GUETEN = [[6.3, 'g63'], [2.5, 'g25'], [1, 'g1']];
const [N0, N1, DN] = [GRENZEN.nUnten, GRENZEN.nOben, GRENZEN.nSchritt];
let cur = null, regler = null, refokus = false, zieht = false;

const waehle = (n) => {
  n = Math.max(N0, Math.min(N1, Math.round(n / DN) * DN));
  if (n !== cur.eingabe.n) cur.aendereEingabe({ n });
};
const ausPunkt = (x) => { const r = regler.getBoundingClientRect(); return N0 + ((x - r.left) / r.width) * (N1 - N0); };

window.addEventListener('pointermove', (e) => { if (zieht && regler) waehle(ausPunkt(e.clientX)); });
window.addEventListener('pointerup', () => { zieht = false; });

function sperrSatz(ctx) {
  if (ctx.ungueltig === 'rot') return t('p1.betrieb.sperreRot');
  if (ctx.ungueltig === 'grau') return t('p1.betrieb.sperreGrau');
  if (ctx.ungueltig === 'konfig') return t('p1.betrieb.sperreKonfig');
  if (ctx.ungueltig === 'unwucht') return t('p1.unwucht.eigenSatz');
  return null;
}

export function baueBetrieb(ctx, flaeche) {
  cur = ctx;
  const e = ctx.eingabe, skala = drehzahlSkala(e.konfig, e.G);
  const stufe = skala.find((x) => x.n === e.n);
  const box = html('div', { class: 'p1-betrieb' }, '', flaeche);

  // Rahmen „Drehzahl“ (Frage 2 C): Resonanzkurve, darunter die Schiene mit der Zahl unter dem Knopf
  const fd = rahmenFeld(box, t('p1.rahmen.drehzahl'), { hilfe: 'drehzahl', id: 'drehzahl' });
  zeichneResonanz(fd, e.konfig, skala, e.n);
  regler = html('div', { class: 'p1-regler', role: 'slider', tabindex: 0, 'aria-label': t('p1.betrieb.regler'), 'aria-valuemin': N0, 'aria-valuemax': N1,
    'aria-valuenow': e.n, 'aria-valuetext': `${e.n} 1/min, ${t(`p1.betrieb.${stufe?.art ?? 'ok'}`)}`, 'data-art': stufe?.art ?? 'ok' }, '', fd);
  const band = html('div', { class: 'p1-band' }, '', regler);
  for (const s of skala) html('span', { class: `p1-stufe art-${s.art}`, 'data-n': s.n }, '', band);
  const prozent = ((e.n - N0) / (N1 - N0)) * 100;
  html('span', { class: 'p1-griff' }, '', regler).style.left = `${prozent}%`;
  const zahl = html('span', { class: 'p1-drehzahl', 'data-n': e.n }, `${e.n} 1/min`, regler);
  zahl.style.left = `${prozent}%`;
  regler.addEventListener('pointerdown', (ev) => { zieht = true; waehle(ausPunkt(ev.clientX)); ev.preventDefault(); });
  regler.addEventListener('keydown', (ev) => {
    const d = { ArrowLeft: -DN, ArrowDown: -DN, ArrowRight: DN, ArrowUp: DN, PageDown: -5 * DN, PageUp: 5 * DN }[ev.key];
    if (!d && ev.key !== 'Home' && ev.key !== 'End') return;
    refokus = true; ev.preventDefault();
    waehle(ev.key === 'Home' ? N0 : ev.key === 'End' ? N1 : cur.eingabe.n + d);
  });
  if (refokus) { refokus = false; regler.focus(); }
  const achse = html('div', { class: 'p1-achse' }, '', fd);
  html('span', { class: 'links' }, `${N0} 1/min`, achse);
  html('span', { class: 'rechts' }, `${N1} 1/min`, achse);

  // Rahmen „Wuchtgüte“: drei Karten, „eigene Güte“ als vierte, gestrichelte Karte; darunter die erlaubte Restunwucht
  const g = rahmenFeld(box, t('p1.betrieb.guete'), { hilfe: 'wuchtguete', klasse: 'p1-guete', id: 'guete' });
  const eigen = ctx.app.eigeneGuete || !GUETEN.some(([x]) => x === e.G);
  const reihe = html('div', { class: 'p1-gueten', role: 'group', 'aria-label': t('p1.betrieb.guete') }, '', g);
  for (const [G, k] of GUETEN) {
    const b = html('button', { type: 'button', class: 'p1-guete-knopf', 'aria-pressed': String(!eigen && e.G === G), 'data-g': G }, t(`p1.betrieb.${k}`), reihe);
    b.addEventListener('click', () => { ctx.app.eigeneGuete = false; ctx.aendereEingabe({ G }); });
  }
  const ek = html('button', { type: 'button', class: 'p1-guete-knopf p1-guete-eigen-karte', 'aria-pressed': String(eigen), 'data-g': 'eigen' }, t('p1.rahmen.eigene'), reihe);
  ek.addEventListener('click', () => { ctx.app.eigeneGuete = true; ctx.zeichne(); });
  if (eigen) {
    const l = html('label', { class: 'p1-eigen-feld' }, '', g);
    html('span', {}, t('p1.guete.feld'), l);
    const inp = html('input', { type: 'number', class: 'p1-guete-eigen', min: EIGENE_GUETE.min, max: EIGENE_GUETE.max, step: EIGENE_GUETE.schritt, value: e.G, inputmode: 'decimal' }, '', l);
    inp.addEventListener('change', () => { const v = Number(inp.value.replace(',', '.')); if (Number.isFinite(v)) ctx.aendereEingabe({ G: rasteGuete(v) }); else inp.value = e.G; });
  }
  const zw = ziel(e.konfig, e.n, e.G).UperLager;
  const gleich = grammText(zw[0]) === grammText(zw[1]);
  const rest = html('p', { class: 'p1-rest', 'data-a': zw[0], 'data-b': zw[1] },
    gleich ? t('p1.rahmen.restGleich', { a: grammText(zw[0]) }) : t('p1.betrieb.rest', { a: grammText(zw[0]), b: grammText(zw[1]) }), g);
  ctx.hilfe(rest, 'restunwucht');

  const sperre = sperrSatz(ctx);
  return { satz: sperre ?? '', knopf: { id: 'weiter', text: t('buehne.weiter'), tun: ctx.weiter, aktiv: !sperre } };
}
