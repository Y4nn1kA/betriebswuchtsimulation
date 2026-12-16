// Phase 6, Bild 3 „Rechenweg“ (vier aufklappbare Zeilen) und Bild 4 „Musterlösung“ (Tabelle Du / Musterlösung).
import { html } from '../svg.js';
import { t, EBENEN, zahlText, grammText } from '../../texte/texte.js';
import { musterSpieler } from './p6_muster.js';
import { protokollDaten, f, musterFuer, letzteRest } from './p6_daten.js';
import { formelZeilen, loesungZeilen, aufteilungen } from '../rechnung.js';
import { gesetzte } from '../../kern/bilder.js';
import { zurueckZumErgebnis } from './p6_ergebnis.js';

const METHODE = { 'kleinste Quadrate': 'rechnung.lsq', exakt: 'rechnung.exakt', 'kleinste Quadratsumme der Massen': 'rechnung.minnorm' };

export function rechenweg(ctx, flaeche) {
  const d = protokollDaten(ctx.z), wurzel = html('div', { class: 'p6-rechenweg' }, '', flaeche);
  const a0 = d.laeufe[0].A.map((x, s) => t('p6.rw.a0', { s: s ? 'B' : 'A', b: f.z(x.betrag, 3), w: f.z(x.winkel, 1) }));
  const zeilen = [
    [t('p6.rw.f1'), ...a0],
    [t('r.formel'), ...formelZeilen(d)],
    [t('p6.rw.f3'), d.loesung ? t(METHODE[d.loesung.methode] ?? 'rechnung.exakt') : '', ...loesungZeilen(d)].filter(Boolean),
    [t('p6.rw.f4'), ...aufteilungen(d).flatMap((a) => (aufteilungen(d).length > 1 ? [a.kopf] : []).concat(a.zeilen))],
  ];
  zeilen.forEach((inhalt, i) => {
    const zeile = html('div', { class: 'p6-rw-zeile', 'data-zeile': String(i + 1) }, '', wurzel);
    const kopf = html('button', { type: 'button', class: 'p6-rw-kopf', 'aria-expanded': 'false' }, '', zeile);
    html('span', { class: 'p6-rw-nr' }, String(i + 1), kopf);
    html('span', {}, t(`p6.rw.${i + 1}`), kopf);
    const koerper = html('div', { class: 'p6-rw-koerper', hidden: '' }, '', zeile);
    inhalt.forEach((x, k) => html('p', { class: k ? 'p6-rw-zahl' : 'p6-rw-formel' }, x, koerper));
    kopf.addEventListener('click', () => { const auf = koerper.hidden; koerper.hidden = !auf; kopf.setAttribute('aria-expanded', String(auf)); });
  });
  return { satz: t('p6.rw.satz'), knopf: zurueckZumErgebnis(ctx) };
}

/** Probemassen je Ebene (letzter Probelauf) als Text. */
function probenText(z) {
  const teile = z.rotor.konfig.scheiben.map((_, j) => {
    const p = z.laeufe.filter((l) => l.art === 'probelauf' && l.ebene === j).at(-1);
    return p ? t('p6.m.probe', { g: grammText(p.gewichte.reduce((a, x) => a + x, 0)), l: p.loch }) : '–';
  });
  return teile.length > 1 ? teile.map((x, j) => t('p6.m.ebene', { e: EBENEN[j], t: x })).join(' · ') : teile[0];
}

function ausgleichText(z) {
  const k = z.laeufe.findLast((l) => l.art === 'kontrolllauf' || l.art === 'korrekturlauf');
  if (!k) return '–';
  const g = gesetzte(k.belegungen), mehr = new Set(g.map((x) => x.ebene)).size > 1;
  return g.map((x) => (mehr ? `${t('p6.ebene', { e: EBENEN[x.ebene] })}: ` : '') + t('r.teil', { g: grammText(x.g), l: x.loch })).join(' + ') || '–';
}

/** Spalte einer Sitzung als Werte der vier Tabellenzeilen plus Ergebnis. */
export const musterSpalte = (z) => {
  const r = letzteRest(z);
  return [String(z.laeufe.length), probenText(z), ausgleichText(z), r ? t('p6.m.restWert', { rest: zahlText(r.rest, 0), p: zahlText(r.p, 0) }) : '–',
    t(`ergebnis.${z.ergebnis ?? 'ziel erreicht'}`)];
};

export function musterloesung(ctx, flaeche) {
  const mz = musterFuer(ctx.z.eingabe), du = musterSpalte(ctx.z), muster = musterSpalte(mz);
  const reihe = html('div', { class: 'p6-muster-reihe' }, '', flaeche);
  const tab = html('table', { class: 'p6-muster' }, '', reihe);
  const kopf = html('tr', {}, '', html('thead', {}, '', tab));
  html('th', {}, '', kopf);
  [t('p6.m.du'), t('p6.m.muster')].forEach((x) => html('th', { scope: 'col' }, x, kopf));
  const body = html('tbody', {}, '', tab);
  ['laeufe', 'proben', 'ausgleich', 'rest', 'ergebnis'].forEach((id, i) => {
    const r = html('tr', { 'data-zeile': id }, '', body);
    html('th', { scope: 'row' }, t(`p6.m.${id}`), r);
    html('td', { 'data-spalte': 'du' }, du[i], r);
    html('td', { 'data-spalte': 'muster' }, muster[i], r);
  });
  const spieler = musterSpieler(reihe, mz, ctx.z.eingabe.G);
  return { satz: t('p6.m.satz'), knopf: zurueckZumErgebnis(ctx), aufraeumen: spieler.aufraeumen };
}
