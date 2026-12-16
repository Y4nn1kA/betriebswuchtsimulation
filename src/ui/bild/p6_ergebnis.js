// Phase 6 „Abschluss“: ein Bild (Rückmeldung 15.12. nachmittags, Frage 5 A). Zeile mit kleiner Scheibe je Ebene
// (wahre Unwucht rot, gefundene blau) und „Rotor betriebsgewuchtet“, darunter „Unwucht … % genau gefunden, …° daneben“.
// Zwei gleich breite Knöpfe „Wuchtbericht (PDF)“ und „Neuen Rotor wuchten“, darunter Links „Messwerte (CSV)“, „Rotor
// merken“, „Rechenweg“, „Musterlösung“. Kein Hauptknopf. Andere Enden bekommen eine passende Überschrift und ihren Satz.
import { html, el } from '../svg.js';
import { t, mmsText, EBENEN } from '../../texte/texte.js';
import '../../texte/phase6.js';
import { erzeugeVorderansicht, polarPunkt } from '../scheibenbild.js';
import { betrag, winkel, skal } from '../../kern/komplex.js';
import { lochkreisRadius } from '../../kern/rotor.js';
import * as loecher from '../../kern/loecher.js';
import { treffer } from '../../kern/bilder.js';
import { neuerVerlauf } from '../../kern/verlauf.js';
import { druckeBericht, csvHerunterladen } from '../druck.js';
import { merke } from '../meine.js';
import { gesamtwert } from './p6_daten.js';

const grad = (u) => (winkel(u) + 360) % 360;
const ENDE = { 'ziel erreicht': 'ziel', 'zu viele laeufe': 'zu_viele_laeufe', 'ursache pruefen': 'ursache_pruefen',
  'schon im ziel': 'schon_im_ziel', 'laeuft ruhig': 'laeuft_ruhig', 'nicht wuchten': 'nicht_wuchten' };

/** Gefundene Unwucht je Scheibe aus dem letzten Kontroll- oder Korrekturlauf (gesetzte Gewichte, umgekehrt) oder null. */
export const gefunden = (z) => {
  const k = z.laeufe.findLast((l) => l.art === 'kontrolllauf' || l.art === 'korrekturlauf');
  return k ? k.belegungen.map((b, j) => skal(loecher.summe(b, z.rotor.radien[j]), -1)) : null;
};

/** Kleine Scheibe je Ebene: wahre Unwucht rot, gefundene blau (gleiche Länge, nur die Richtung zählt). */
function scheiben(z, parent) {
  const fund = gefunden(z), box = html('div', { class: 'p6-scheiben-klein' }, '', parent);
  z.rotor.konfig.scheiben.forEach((s, j) => {
    const v = erzeugeVorderansicht(html('div', { class: 'p6-scheibe-klein', 'data-ebene': EBENEN[j] }, '', box));
    v.aktualisiere(s, EBENEN[j], { eng: true });
    const rl = lochkreisRadius(s.D) * 0.85, g = el('g', { class: 'p6-pfeile' }, v.svg);
    for (const [art, u] of [['wahr', z.rotor.wahr[j]], ['gefunden', fund?.[j]]]) {
      if (!u || betrag(u) < 1e-9) continue;
      const p = polarPunkt(grad(u), rl);
      el('line', { x1: 0, y1: 0, x2: p.x, y2: p.y, class: `p6-pfeil ${art}`, 'data-pfeil': art, 'data-winkel': grad(u).toFixed(1) }, g);
      el('circle', { cx: p.x, cy: p.y, r: 9, class: `p6-pfeil-ende ${art}` }, g);
    }
  });
}

export function ergebnis(ctx, flaeche) {
  const z = ctx.z, e = ENDE[z.ergebnis ?? 'ziel erreicht'] ?? 'ziel', tr = treffer(z);
  const wurzel = html('div', { class: 'p6-abschluss', 'data-ende': e }, '', flaeche);
  const kopf = html('div', { class: 'p6-kopfzeile' }, '', wurzel);
  if (tr) scheiben(z, kopf);
  html('h3', { class: 'p6-titel' }, t(`p6.titel.${e}`), kopf);
  if (tr) html('p', { class: 'p6-treffer', 'data-prozent': String(Math.round(tr.prozent)), 'data-grad': String(Math.round(tr.grad)) },
    t('p6.treffer', { prozent: Math.round(tr.prozent), grad: Math.round(tr.grad) }), wurzel);
  // Zwei gleich breite Knöpfe
  const knoepfe = html('div', { class: 'p6-knoepfe' }, '', wurzel);
  const pdf = html('button', { type: 'button', class: 'knopf knopf-haupt p6-pdf', 'data-klein': 'pdf' }, t('p6.u.pdf'), knoepfe);
  pdf.addEventListener('click', () => druckeBericht(z));
  const neu = html('button', { type: 'button', class: 'knopf p6-neu', 'data-klein': 'neu' }, t('p6.u.neuerRotor'), knoepfe);
  // Neue Sitzung: Einstellungen als Vorschlag, neue verdeckte Unwucht (neue Saat), keine Läufe
  neu.addEventListener('click', () => {
    const e = ctx.app.verlauf.eingabe, saat = 1 + Math.floor(Math.random() * 1e6);
    ctx.app.verlauf = neuerVerlauf({ konfig: e.konfig, n: e.n, G: e.G, Gw: e.Gw ?? e.G, saat: saat === e.saat ? saat + 1 : saat });
    // Aus dem Durchlauf heraus geht es mit „Selbst wuchten“ weiter (der Durchlauf hält dabei an)
    Object.assign(ctx.app, { weg: 'selbst', pos: 0, gesehen: 0, entwurf: null, lupe: null, gemerkt: null }); ctx.zeichne();
  });
  // Links
  const links = html('div', { class: 'p6-links' }, '', wurzel);
  const link = (id, text, tun) => html('button', { type: 'button', class: 'p6-link', 'data-klein': id }, text, links).addEventListener('click', tun);
  link('csv', t('p6.u.csv'), () => csvHerunterladen(z));
  link('merken', ctx.app.gemerkt ? t('p1.meine.gemerkt', { name: ctx.app.gemerkt }) : t('p6.u.merken'), () => { ctx.app.gemerkt = merke(z.eingabe); ctx.zeichne(); });
  for (const id of ['rechenweg', 'musterloesung']) {
    const i = ctx.liste.findIndex((x) => x.phase === 'abschluss' && x.id === id);
    if (i >= 0) link(id, t(`bild.${id}`), () => ctx.springe(i));
  }
  // Andere Enden: der Satz sagt, warum; bei „Ziel erreicht“ genügt die Überschrift
  if (e === 'ziel') return {};
  const n = z.laeufe.findLast((l) => l.urteil) ?? null;
  return { satz: t(`p6.ergebnis.${e}`, { n: z.laeufe.length, v0: mmsText(gesamtwert(z.laeufe[0]).vMax), v1: n ? mmsText(gesamtwert(n).vMax) : '' }) };
}

/** Rechenweg und Musterlösung: eigene Ansicht, „Zurück“ führt zum Ergebnis. */
export function zurueckZumErgebnis(ctx) {
  const i = ctx.liste.findIndex((x) => x.phase === 'abschluss' && x.id === 'ergebnis');
  return { id: 'zurueck-ergebnis', text: t('p6.zurueck'), tun: () => ctx.springe(i) };
}
