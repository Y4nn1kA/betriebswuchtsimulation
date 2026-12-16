// Protokoll auf einem Blatt A4, gegliedert wie ein Wuchtbericht: Anlass und Ziel, Aufbau mit Skizze,
// Messkette, Probe- und Ausgleichsmassen, erster und letzter Lauf, Zeigerdiagramm, Bewertung.
import { html } from './svg.js';
import { t } from '../texte/texte.js';
import { f } from './bild/p6_daten.js';
import { erzeugeSeitenansicht } from './rotorbild.js';
import { erzeugeVorderansicht } from './scheibenbild.js';
import { erzeugePfeilbild } from './pfeilbild.js';

/** Abschnittsüberschrift als schmales Band im Ton ihrer Phase (Regel 1). */
const kopf = (ort, schluessel, phase) => html('h2', { class: 'druck-band', 'data-phase': phase }, t(schluessel), ort);

const leer = { lage() {}, durchmesser() {}, auswahl() {}, taste() {} };
const LOCH = 30;

/** Zeilen der Massentabelle: Probemassen (je Ebene die letzte) und die gesetzten Ausgleichsmassen. */
export function massenZeilen(d) {
  const r = d.eingaben.scheiben.map((s) => s.radius), zeilen = [];
  d.eingaben.scheiben.forEach((_, j) => {
    const p = d.laeufe.filter((l) => l.probe && l.ebene === j).at(-1);
    if (p) zeilen.push([f.e(j), t('p.probeArt'), String(r[j]), f.g(p.probe.masse), f.w(p.probe.winkel), String(p.probe.loch)]);
  });
  const k = d.laeufe.filter((l) => l.art === 'kontrolllauf' || l.art === 'korrekturlauf').at(-1);
  k?.belegungen.forEach((bel, j) => bel.forEach((g, i) => {
    const m = g.reduce((a, x) => a + x, 0);
    if (m > 0) zeilen.push([f.e(j), t('p.ausgleichArt'), String(r[j]), f.g(m), f.w(i * LOCH), String(i + 1)]);
  }));
  return zeilen;
}

/** Zeigerdiagramm: Ausgangsmessung und letzter Lauf je Lager, Zielkreise wenn bekannt. */
function zeiger(ort, d) {
  const z = d.z, erster = z.laeufe[0], letzter = z.laeufe.at(-1), pfeile = [];
  [0, 1].forEach((s) => {
    const S = s ? 'B' : 'A';
    pfeile.push({ lager: s, z: erster.messung.mittel[s], art: letzter === erster ? 'ausgang' : 'grau', text: t('p.zeigerA', { s: S }) });
    if (letzter !== erster) pfeile.push({ lager: s, z: letzter.messung.mittel[s], art: 'neu', text: t('p.zeigerE', { s: S }) });
  });
  erzeugePfeilbild(ort).setze({ pfeile, kreise: d.zielkreise, zielText: t('p.zielkreis') });
}

export function fuelleProtokoll(b, d) {
  const e = d.eingaben, erster = d.laeufe[0], letzter = d.laeufe.at(-1);
  html('h1', {}, t('druck.protokoll'), b);
  html('p', { class: 'druck-klein' }, t('druck.simuliert', { saat: e.saat }), b);

  const oben = html('div', { class: 'druck-zwei' }, '', b);
  const links = html('div', {}, '', oben), rechts = html('div', {}, '', oben);
  kopf(links, 'p.anlass', 'einrichten');
  html('p', {}, t('p.anlassText', { e: e.scheiben.length, G: f.z(e.G, 1), n: e.n, U: f.w(e.Uper) }), links);
  e.scheiben.forEach((s) => html('p', {}, t('r.scheibe', { e: f.e(s.ebene), z: s.z, D: s.D, r: s.radius }), links));
  kopf(links, 'p.messkette', 'ausgang');
  html('p', {}, t('p.messketteText'), links);
  kopf(links, 'p.aufbau', 'einrichten');
  html('p', {}, t('p.aufbauText'), links);
  const seite = erzeugeSeitenansicht(rechts, leer);
  seite.svg.classList.add('druck-skizze');
  seite.aktualisiere(d.z.rotor.konfig, -1);
  const scheiben = html('div', { class: 'druck-scheiben' }, '', rechts);
  const bel = letzter.belegungen ?? [];
  e.scheiben.forEach((s, j) => erzeugeVorderansicht(scheiben).aktualisiere({ D: s.D }, f.e(j), { belegung: bel[j] ?? null }));

  const mitte = html('div', { class: 'druck-zwei druck-massen' }, '', b);
  const tab = html('div', {}, '', mitte), ur = html('div', { class: 'druck-zeiger' }, '', mitte);
  kopf(tab, 'p.massen', 'ausgleich');
  const mz = massenZeilen(d);
  if (mz.length) f.tabelle(tab, [t('p.kopfEbene'), t('p.kopfArt'), t('p.kopfRadius'), t('p.kopfGramm'), t('p.kopfWinkel'), t('p.kopfLoch')], mz);
  else html('p', {}, t('p.keineMasse'), tab);
  html('p', { class: 'druck-klein' }, t('p.zaehlung'), tab);
  kopf(ur, 'p.zeiger', 'kontrolle');
  zeiger(ur, d);

  kopf(b, 'p.laeufe', 'kontrolle');
  const gz = (l, s) => f.mms(l.gesamt.gesamt[s]), dt = (l, s) => `${f.z(l.A[s].betrag, 3)} ∠ ${f.w(l.A[s].winkel)}`;
  const zeile = (l) => [`${l.nummer} · ${l.artText}`, `${gz(l, 0)} / ${gz(l, 1)}`, t(`bereich.${l.gesamt.bereich}`), dt(l, 0), dt(l, 1)];
  f.tabelle(b, [t('p.kopfLauf'), t('p.kopfGesamt'), t('p.kopfBereich'), `${t('p.kopfDrehtakt')} A`, `${t('p.kopfDrehtakt')} B`],
    erster === letzter ? [zeile(d.laeufe[0])] : [zeile(d.laeufe[0]), zeile(d.laeufe.at(-1))]);

  kopf(b, 'p.bewertung', 'abschluss');
  const u = letzter.urteil ?? d.nachProbe, p = (s) => f.w(u.verhaeltnis[s] * 100), ez = t(`ergebnis.${d.ergebnis ?? 'laeuft ruhig'}`);
  html('p', { class: 'druck-bewertung' }, !u ? t('p.bewertungOhne', { e: ez })
    : d.ergebnis === 'ziel erreicht'
      ? t('p.bewertungZiel', { n: d.laeufe.length, a: p(0), b: p(1), a0: f.mms(erster.gesamt.gesamt[0]), a1: f.mms(letzter.gesamt.gesamt[0]), b0: f.mms(erster.gesamt.gesamt[1]), b1: f.mms(letzter.gesamt.gesamt[1]) })
      : t('p.bewertungRest', { e: ez, a: p(0), b: p(1) }), b);
}
