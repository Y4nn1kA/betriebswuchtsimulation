// Inhalt der Rechnung: Eingaben, Messwerte, Probemassen, Einflusskoeffizienten mit eingesetzten Zahlen,
// Lösung, Aufteilung mit Rundungsrest, Vorhersage gegen Messung, Restunwucht gegen Grenze.
import { html } from './svg.js';
import { t } from '../texte/texte.js';
import { f, restZeilen } from './bild/p6_daten.js';

// Winkel mit einer Nachkommastelle, damit sich die Rechnung von Hand nachvollziehen lässt
const wi = (x) => f.z(x, 1);
const METHODE = { 'kleinste Quadrate': 'rechnung.lsq', exakt: 'rechnung.exakt', 'kleinste Quadratsumme der Massen': 'rechnung.minnorm' };

/** Einflusskoeffizienten: eine Zeile je Ebene und Lager mit eingesetzten Zahlen. */
export const formelZeilen = (d) => (d.einfluss ? d.einfluss.spalten.flatMap((sp) => sp.alpha.map((al, s) => t('r.formelZeile', {
  e: f.e(sp.ebene), s: s ? 'B' : 'A', a1: f.z(sp.A1[s].betrag, 4), w1: wi(sp.A1[s].winkel), a0: f.z(d.einfluss.A0[s].betrag, 4),
  w0: wi(d.einfluss.A0[s].winkel), t: f.g(sp.T.masse), wt: wi(sp.T.winkel), al: f.z(al.betrag, 4), wa: wi(al.winkel) }))) : []);

/** Lösung je Ebene. */
export const loesungZeilen = (d) => (d.loesung ? d.loesung.U.map((u, j) => t('r.loesungZeile', { e: f.e(j), g: f.z(u.masse, 2), w: wi(u.winkel) })) : []);

/** Aufteilung auf Löcher je Lauf: {kopf, zeilen}. */
export const aufteilungen = (d) => d.aufteilungen.map((a) => ({ kopf: t('r.aufteilungKopf', { n: a.nummer }),
  zeilen: a.ebenen.map((x) => t('r.sollZeile', { e: f.e(x.ebene), g: f.z(x.soll.masse, 2), w: wi(x.soll.winkel),
    teile: x.zerlegt.map((p) => t('r.teil', { g: f.z(p.masse, 2), l: p.loch })).join(', '), gesetzt: f.gesetzt(x.gesetzt),
    rg: f.z(x.rest.masse, 2), rw: wi(x.rest.winkel) })) }));

export function fuelleRechnung(b, d) {
  const e = d.eingaben;
  html('h1', {}, t('druck.rechnung'), b);
  html('p', { class: 'druck-klein' }, t('druck.simuliert', { saat: e.saat }), b);

  html('h2', {}, t('r.eingaben'), b);
  e.scheiben.forEach((s) => html('p', {}, t('r.scheibe', { e: f.e(s.ebene), z: s.z, D: s.D, r: s.radius }), b));
  html('p', {}, t('r.betrieb', { n: e.n, m: f.z(e.m, 1), G: f.z(e.G, 1) }), b);
  html('p', {}, t('r.zul', { U: f.w(e.Uper), A: f.w(e.UperLager[0]), B: f.w(e.UperLager[1]) }), b);

  html('h2', {}, t('r.messwerte'), b);
  const gw = (l) => `${f.mms(l.gesamt.gesamt[0])} / ${f.mms(l.gesamt.gesamt[1])} · ${t(`bereich.${l.gesamt.bereich}`)}`;
  f.tabelle(b, [t('r.lauf'), t('r.art'), t('r.aBetrag'), t('r.aWinkel'), t('r.bBetrag'), t('r.bWinkel'), t('r.gesamt'), t('r.streuung')],
    d.laeufe.map((l) => [String(l.nummer), l.artText, f.z(l.A[0].betrag, 4), wi(l.A[0].winkel), f.z(l.A[1].betrag, 4), wi(l.A[1].winkel),
      gw(l),
      t('r.streuWert', { a: f.z(l.streuung[0].betrag * 100, 1), aw: f.z(l.streuung[0].winkel, 1), b: f.z(l.streuung[1].betrag * 100, 1), bw: f.z(l.streuung[1].winkel, 1) })]));

  const proben = d.laeufe.filter((l) => l.probe);
  html('h2', {}, t('r.probe'), b);
  if (proben.length) f.tabelle(b, [t('r.lauf'), t('r.ebene'), t('r.gewichte'), t('r.masse'), t('r.loch'), t('r.winkel')],
    proben.map((l) => [String(l.nummer), f.e(l.ebene), l.probe.gewichte.map(f.g).join(' + '), f.g(l.probe.masse), String(l.probe.loch), wi(l.probe.winkel)]));
  else html('p', {}, t('r.keine'), b);

  if (d.einfluss) {
    html('h2', {}, t('r.einfluss'), b);
    html('p', {}, t('r.formel'), b);
    formelZeilen(d).forEach((s) => html('p', { class: 'druck-formel' }, s, b));
  }
  if (d.loesung) {
    html('h2', {}, t('r.loesung'), b);
    html('p', {}, t(METHODE[d.loesung.methode] ?? 'rechnung.exakt'), b);
    loesungZeilen(d).forEach((s) => html('p', {}, s, b));
  }
  if (d.aufteilungen.length) {
    html('h2', {}, t('r.aufteilung'), b);
    aufteilungen(d).forEach((a) => { html('h3', {}, a.kopf, b); a.zeilen.forEach((s) => html('p', {}, s, b)); });
  }
  const kontrollen = d.laeufe.filter((l) => l.vorhersage);
  if (kontrollen.length) {
    html('h2', {}, t('r.vorhersage'), b);
    const zt = (A) => `${f.z(A[0].betrag, 3)} ∠ ${wi(A[0].winkel)}° / ${f.z(A[1].betrag, 3)} ∠ ${wi(A[1].winkel)}°`;
    f.tabelle(b, [t('r.lauf'), t('r.vorherGesagt'), t('r.gemessen')], kontrollen.map((l) => [String(l.nummer), zt(l.vorhersage), zt(l.A)]));
  }
  const rest = restZeilen(d);
  if (rest.length) {
    html('h2', {}, t('r.rest'), b);
    f.tabelle(b, [t('r.lauf'), t('r.restKopf'), t('r.restKopfB'), t('r.verhaeltnis'), t('r.urteil')],
      rest.map(({ name, u }) => [name, f.w(u.rest[0]), f.w(u.rest[1]),
        `${f.w(u.verhaeltnis[0] * 100)} % / ${f.w(u.verhaeltnis[1] * 100)} %`, t(u.erreicht ? 'r.erreicht' : 'r.nichtErreicht')]));
  }
}
