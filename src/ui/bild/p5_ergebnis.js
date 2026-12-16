// Kontrolllauf: ein Bild „Ergebnis“ statt Vergleichen und Urteil (Rückmeldung 15.12. nachmittags). Je Lager Zielkreis,
// gemessener Pfeil und gestrichelt „erwartet aus deinen Gewichten“, darunter ein Haken; Rahmen „Restunwucht“ mit
// Balken je Lager; Rahmen „Vorher → nachher“ neutral; kleine Zeile mit Ausgleichen und Messläufen. Haken, Balken und
// Knopf folgen derselben Regel des Rechenkerns (urteil.lagerOk; erreicht = beide Lager im Ziel).
import { html } from '../svg.js';
import { t, zahlText, mmsText } from '../../texte/texte.js';
import '../../texte/phase4.js';
import '../../texte/phase5.js';
import { erzeugePfeilbild } from '../pfeilbild.js';
import { rahmenFeld } from '../gliederung.js';
import { hilfeFuer } from '../hilfe.js';
import { bewerteAusgang, bereich } from '../../kern/bereich.js';
import { betrag } from '../../kern/komplex.js';
import { weichtAb } from '../../kern/fall.js';

const LAGER = ['A', 'B'];
const ARTEN = ['ausgang', 'probelauf', 'kontrolllauf', 'korrekturlauf'];

/** Lauf dieses Bildes: der Kontroll- bzw. Korrekturlauf Nummer korrektur (alte Läufe bleiben ihre eigenen). */
const laufDes = (z, k) => z.laeufe.filter((l) => l.urteil && (l.art === 'kontrolllauf' || l.art === 'korrekturlauf'))[k];

function balken(parent, u, grenzen) {
  const rahmen = rahmenFeld(parent, t('p5.rahmen.rest'), { klasse: 'p5-rest', id: 'rest' });
  const skala = Math.max(1.25, ...u.verhaeltnis) * 1.05;
  [0, 1].forEach((s) => {
    const v = u.verhaeltnis[s], ok = u.lagerOk[s];
    const zeile = html('div', { class: 'p5-zeile', 'data-lager': LAGER[s], 'data-ok': String(ok), 'data-verhaeltnis': v.toFixed(4) }, '', rahmen);
    html('span', { class: `p5-name lager-${LAGER[s].toLowerCase()}` }, t('pfeil.lager', { s: LAGER[s] }), zeile);
    const bahn = html('div', { class: 'p5-bahn' }, '', zeile);
    html('div', { class: `p5-fuell ${ok ? 'gut' : 'schlecht'}` }, '', bahn).style.width = `${Math.min(100, (v / skala) * 100)}%`;
    html('div', { class: 'p5-grenze' }, '', bahn).style.left = `${(1 / skala) * 100}%`;
    html('span', { class: 'p5-wert' }, `${t('p5.balken', { rest: zahlText(betrag(u.restLager[s]), 0), erlaubt: zahlText(grenzen[s], 0) })} ${ok ? '✓' : '✗'}`, zeile);
  });
}

function vorherNachher(parent, z, l) {
  const rahmen = rahmenFeld(parent, t('p5.rahmen.vn'), { klasse: 'p5-vn', id: 'vn' });
  const v0 = bewerteAusgang(z.laeufe[0].messung).gesamt, v1 = bewerteAusgang(l.messung).gesamt;
  const liste = html('ul', { class: 'p5-vn-liste' }, '', rahmen);
  [0, 1].forEach((s) => {
    const li = html('li', { 'data-lager': LAGER[s] }, '', liste);
    html('span', { class: `p5-name lager-${LAGER[s].toLowerCase()}` }, t('pfeil.lager', { s: LAGER[s] }), li);
    html('span', { class: 'p5-vn-wert' }, t('p5.vn', { v0: mmsText(v0[s]), b0: t(`bereich.${bereich(v0[s])}`), v1: mmsText(v1[s]), b1: t(`bereich.${bereich(v1[s])}`) }), li);
  });
}

/** „1 Ausgleich · 3 Messläufe (Ausgangsmessung, Probelauf, Kontrolllauf)“ bis einschließlich dieses Laufs. */
function laufZeile(z, l, k) {
  const bis = z.laeufe.slice(0, z.laeufe.indexOf(l) + 1);
  // je Art einmal genannt, mehrfache mit Anzahl („2 Probeläufe“)
  const arten = ARTEN.map((a) => [a, bis.filter((x) => x.art === a).length]).filter(([, n]) => n)
    .map(([a, n]) => (n > 1 ? t(`p5.art.${a}.n`, { n }) : t(`p5.art.${a}`)));
  const a = k === 0 ? t('p5.ausgleiche.1') : k === 1 ? t('p5.ausgleiche.k1') : t('p5.ausgleiche.n', { k });
  return t('p5.laeufe', { a, n: bis.length, arten: arten.join(', ') });
}

export function ergebnisKontrolle(ctx, flaeche) {
  const z = ctx.zBild, k = ctx.bild.korrektur ?? 0, l = laufDes(z, k) ?? z.laeufe.at(-1), u = l.urteil;
  const pfeil = erzeugePfeilbild(flaeche);
  pfeil.setze({
    pfeile: [0, 1].flatMap((s) => [
      { lager: s, z: l.messung.mittel[s], art: 'neu', text: t('p5.gemessen', { s: t('pfeil.lager', { s: LAGER[s] }) }) },
      { lager: s, z: l.vorhersage[s], art: 'erwartet', text: t('p5.erwartet') },
    ]),
    kreise: l.zielkreise, zielText: t('p4.ziel', { G: zahlText(z.eingabe.G, 1) }), hilfe: { erwartet: 'erwartet', ziel: 'zielkreis' },
    haken: [0, 1].map((s) => ({ ok: u.lagerOk[s], text: t(u.lagerOk[s] ? 'p5.haken.ja' : 'p5.haken.nein', { v: mmsText(betrag(l.messung.mittel[s])) }) })),
  });
  pfeil.box.dataset.erreicht = String(u.erreicht);
  if (weichtAb(l, l.aref ?? z.A0)) hilfeFuer(html('p', { class: 'p5-abweichung' }, t('p5.abweichung'), flaeche), 'erwartet');
  const unten = html('div', { class: 'p5-rahmen' }, '', flaeche);
  balken(unten, u, z.rotor.ziel.UperLager);
  vorherNachher(unten, z, l);
  html('p', { class: 'p5-laeufe' }, laufZeile(z, l, k), flaeche);
  // Vier Ausgänge wie bisher: Ziel, Korrektur berechnen, Ursache prüfen, zu viele Läufe
  const s = u.verhaeltnis[1] > u.verhaeltnis[0] ? 1 : 0, U = z.rotor.ziel.UperLager;
  const werte = { rest: zahlText(betrag(u.restLager[s]), 0), erlaubt: zahlText(U[s], 0) };
  const muster = () => { const i = ctx.liste.findIndex((x) => x.phase === 'abschluss' && x.id === 'musterloesung'); return i >= 0 ? ctx.springe(i) : ctx.weiter(); };
  const letzter = l === z.laeufe.at(-1);
  if (u.erreicht) return { knopf: { id: 'abschluss', text: t('p4.knopf.abschluss'), tun: ctx.weiter } };
  if (z.ergebnis === 'ursache pruefen' && letzter) return { satz: t('p4.urteil.schlechter'), knopf: { id: 'muster', text: t('p4.knopf.muster'), tun: muster } };
  if (z.ergebnis === 'zu viele laeufe' && letzter) return { satz: t('p4.urteil.zuViele', werte), knopf: { id: 'muster', text: t('p4.knopf.muster'), tun: muster } };
  return { satz: t('p4.urteil.nicht', werte), satzHilfe: 'korrekturlauf', knopf: { id: 'korrektur', text: t('p4.knopf.korrektur'), tun: ctx.weiter } };
}
