// Phase 4 Bild 1 „Ausgleich berechnen“ (Rückmeldung 15.12. nachmittags, Frage 4 D): oben je Ebene eine Karte mit der
// gefundenen Unwucht (dunkler Pfeil) und dem Ausgleich gegenüber (blauer Pfeil mit Ring); darunter je Lager die Kette
// Ausgangsmessung + Wirkung von Ausgleich I, II, III bis zum Nullpunkt. Die Wirkungen kommen aus den gemessenen
// Einflusskoeffizienten (α · U), nicht aus dem Modell. Darunter je Lager „Unwucht heute … erlaubt …“ (früher „Was
// steckt drin?“). Der Rechenweg bleibt aufklappbar.
import { html } from '../svg.js';
import { t, zahlText, EBENEN } from '../../texte/texte.js';
import '../../texte/phase4.js';
import '../../texte/phase5.js';
import { erzeugePfeilbild } from '../pfeilbild.js';
import { erzeugeVorderansicht } from '../scheibenbild.js';
import { rahmenFeld } from '../gliederung.js';
import { betrag, winkel, mul, add } from '../../kern/komplex.js';
import { lochkreisRadius } from '../../kern/rotor.js';
import { proben, polarText, entwurf } from './p4_zustand.js';

const LAGER = ['A', 'B'];
const grad = (u) => (winkel(u) + 360) % 360;

/** Kette je Lager: Ausgangsmessung, dann die Wirkung α[s][j]·U[j] jedes Ausgleichs an der Spitze der vorigen; Ende = Rest. */
export function kette(z) {
  const U = z.loesung.U;
  return [0, 1].map((s) => {
    let p = z.A0[s];
    const pf = [{ lager: s, z: p, art: 'ausgang', text: t('p5.ausgang', { s: t('pfeil.lager', { s: LAGER[s] }) }) }];
    U.forEach((u, j) => {
      const q = add(p, mul(z.alpha[s][j], u));
      pf.push({ lager: s, von: p, z: q, art: 'ausgleich', nr: EBENEN[j], text: t('p5.wirkung', { e: EBENEN[j] }) });
      p = q;
    });
    return { pfeile: pf, ende: p };
  });
}

function rechenweg(z, P, flaeche, e) {
  const d = html('details', { class: 'p4-rechenweg' }, '', flaeche), inhalt = html('div', { class: 'p4-rw-inhalt' }, '', d);
  const zeile = (text) => html('p', { class: 'p4-rw' }, text, inhalt);
  const fuelle = () => {                       // nur bei geöffnetem Rechenweg im DOM
    inhalt.replaceChildren();
    if (!d.open) return;
    zeile(t('p4.rw.formel'));
    P.forEach((l, j) => {
      const T = polarText(l.T, 1), a0 = polarText(z.A0[0], 2);
      zeile(t('p4.rw.probe', { e: EBENEN[j], b: T.b, w: T.w, s: 'A', a: a0.b, aw: a0.w }));
      [0, 1].forEach((s) => { const a = polarText(z.alpha[s][j], 4); zeile(t('p4.rw.alpha', { s: LAGER[s], e: EBENEN[j], b: a.b, w: a.w })); });
      const U = polarText(z.loesung.U[j], 1), r = lochkreisRadius(z.rotor.konfig.scheiben[j].D);
      zeile(t('p4.rw.u', { e: EBENEN[j], b: U.b, w: U.w, g: zahlText(betrag(z.loesung.U[j]) / r, 1), r: zahlText(r, 0) }));
    });
    z.loesung.rest.forEach((r, s) => zeile(t('p4.rw.rest', { s: LAGER[s], b: zahlText(betrag(r), 3) })));
  };
  html('summary', {}, t('p4.rechenweg'), d);
  if (e.rechenweg) d.setAttribute('open', '');
  fuelle();
  d.addEventListener('toggle', () => { e.rechenweg = d.open; fuelle(); });
}

/** Karten je Ebene: Scheibe mit gefundener Unwucht und Ausgleich gegenüber, daneben beide Werte. */
function karten(z, parent) {
  const rahmen = rahmenFeld(parent, t('p5.karten'), { klasse: 'p5-karten', id: 'karten' });
  const reihe = html('div', { class: 'p5-karten-reihe' }, '', rahmen);
  z.loesung.U.forEach((u, j) => {
    const s = z.rotor.konfig.scheiben[j], g = betrag(u) / lochkreisRadius(s.D), gef = (grad(u) + 180) % 360;
    const k = html('div', { class: 'p5-karte', 'data-ebene': EBENEN[j] }, '', reihe);
    const bild = erzeugeVorderansicht(html('div', { class: 'p5-karte-bild' }, '', k));
    bild.aktualisiere(s, EBENEN[j], { eng: true, pfeil: { w: gef, art: 'gefunden' }, soll: { winkel: grad(u), teile: [] } });
    const text = html('div', { class: 'p5-karte-text' }, '', k);
    html('p', { class: 'p5-karte-titel' }, t('p5.karte', { e: EBENEN[j] }), text);
    // Wort und Wert getrennt: auf dem Handy bricht der Wert als Ganzes in die nächste Zeile
    for (const [art, w] of [['gefunden', gef], ['ausgleich', grad(u)]]) {
      const p = html('p', { class: `p5-${art}`, 'data-g': g.toFixed(3), 'data-w': w.toFixed(2) }, `${t(`p5.${art}`)} `, text);
      html('span', { class: 'p5-karte-wert' }, t('p5.wert', { g: zahlText(g, 1), w: zahlText(w, 0) }), p);
    }
  });
}

export function berechnenBild(ctx, flaeche) {
  const z = ctx.zBild, P = proben(z), m = P.length, e = entwurf(ctx);
  karten(z, flaeche);
  const ketten = kette(z), RING = 0.12;     // Ring im Nullpunkt, wenn der Rest höchstens 12 % der Ausgangsmessung ist
  const pfeil = erzeugePfeilbild(flaeche);
  pfeil.box.classList.add('p5-kette');
  const pfeile = ketten.flatMap(({ pfeile: pf, ende }, s) => (betrag(ende) > 1e-9
    ? [...pf, { lager: s, von: ende, z: { re: 0, im: 0 }, art: 'rest', text: t('p5.rest') }] : pf));
  pfeil.setze({ pfeile, nullRing: ketten.map(({ ende }, s) => betrag(ende) <= RING * betrag(z.A0[s])), hilfe: { ausgleich: 'wirkung' } });
  pfeil.box.dataset.rest = ketten.map(({ ende }) => betrag(ende).toFixed(6)).join(' ');
  // Inhalt des früheren „Was steckt drin?“: Unwucht heute gegen die erlaubte, je Lager
  const np = z.nachProbe, U = z.rotor.ziel.UperLager;
  const heute = html('ul', { class: 'p5-heute' }, '', flaeche);
  [0, 1].forEach((s) => html('li', { 'data-lager': LAGER[s], 'data-ok': String(np.urteil.verhaeltnis[s] <= 1) },
    t('p5.heute', { s: LAGER[s], rest: zahlText(betrag(np.urteil.restLager[s]), 0), erlaubt: zahlText(U[s], 0) }), heute));
  rechenweg(z, P, flaeche, e);
  return {
    punkte: [t('p5.punkt.beide'), t('p5.punkt.zugleich'), t(m === 1 ? 'p5.punkt.eine' : 'p5.punkt.null')],
    knopf: { id: 'verteilen', text: t('p4.knopf.zumSetzen'), tun: ctx.weiter },
  };
}
