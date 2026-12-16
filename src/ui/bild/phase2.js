// Bilder der Phase 2 „Ausgangsmessung“ (Drehbuch Abschnitt 5): sieben Bilder. In dieser Phase kein Zielkreis, keine g·mm.
// Die Zeichenfunktionen nehmen einen Lauf (Ausgangsmessung) als Eingabe und sind für spätere Bilder wiederverwendbar.
import { melde } from './index.js';
import { t, mmsText, zahlText } from '../../texte/texte.js';
import '../../texte/phase2.js';
import { animiere, stoppe } from '../animation.js';
import { erzeugePfeilbild } from '../pfeilbild.js';
import { rotorFest } from './p1_rotorfest.js';
import { zeichneRohsignal } from './p2_signal.js';
import { zeichneWieStark } from './p2_skala.js';
import { zeichneSpektrum } from './p2_spektrum.js';
import { zeichneEingangspruefung } from './p2_pruefung.js';
import { zeichnePfeilTakte } from './p2_pfeil.js';

export { zeichneRohsignal, zeichneWieStark, zeichneSpektrum, zeichneEingangspruefung, zeichnePfeilTakte };

const knopf = (ctx, id, text, tun = ctx.weiter) => ({ id, text: t(text), tun, aktiv: true });
const lauf0 = (ctx) => ctx.zBild.laeufe[0];

function bereit(ctx, fl) {
  rotorFest(fl, ctx.eingabe.konfig, { hervor: true });
  return { punkte: [{ text: t('p2.bereit.p1'), hilfe: 'richtung' }, t('p2.bereit.p2'), { text: t('p2.bereit.p3'), hilfe: 'marke' }], knopf: knopf(ctx, 'messen', 'p2.messen', () => ctx.aktion({ art: 'messen' })) };
}

function rohsignal(ctx, fl) {
  const lauf = lauf0(ctx), e = (ctx.app.entwurf ??= {});
  const s = zeichneRohsignal(fl, lauf);
  if (ctx.animation && !e.gezeigt) { s.zeichne(0); animiere(1000, s.zeichne); }
  e.gezeigt = true;
  return {
    punkte: [...[0, 1].map((k) => ({ text: t('p2.roh.lager', { s: 'AB'[k], v: mmsText(lauf.bewertung.gesamt[k]) }), hilfe: k ? null : 'gesamtwert' })),
      { text: t('p2.roh.marke'), hilfe: 'marke' }],
    knopf: knopf(ctx, 'einordnen', 'p2.einordnen'), aufraeumen: stoppe };
}

function wieStark(ctx, fl) {
  const lauf = lauf0(ctx), bereich = lauf.bewertung.bereich;
  zeichneWieStark(fl, lauf);
  const gut = bereich === 'gut';
  return { knopf: knopf(ctx, gut ? 'abschluss' : 'zerlegen', gut ? 'p2.zumAbschluss' : 'p2.zerlegen') };
}

function spektrum(ctx, fl) {
  const lauf = lauf0(ctx), e = (ctx.app.entwurf ??= {});
  const s = zeichneSpektrum(fl, lauf, ctx.z.eingabe.n);
  if (ctx.animation && !e.gezeigt) { s.zeichne(0); animiere(1100, s.zeichne); }
  e.gezeigt = true;
  const p = Math.round(lauf.bewertung.punkte.find((x) => x.id === 'drehtakt').werte.anteil * 100);
  const f = zahlText(ctx.z.eingabe.n / 60, 1);
  return { punkte: [{ text: t('p2.spektrum.fft', { p, f }), hilfe: 'spektrum' }, t('p2.spektrum.nur')], knopf: knopf(ctx, 'pruefen', 'p2.pruefen'), aufraeumen: stoppe };
}

function pruefung(ctx, fl) {
  const lauf = lauf0(ctx), e = (ctx.app.entwurf ??= {});
  const r = zeichneEingangspruefung(fl, lauf, { animation: ctx.animation && !e.gezeigt });
  e.gezeigt = true;
  return { satz: t(r.ok ? 'p2.pruef.ja' : 'p2.pruef.nein'), knopf: knopf(ctx, r.ok ? 'weiter' : 'abschluss', r.ok ? 'p2.weiter' : 'p2.zumAbschluss'), aufraeumen: r.aufraeumen };
}

function pfeil(ctx, fl) {
  const lauf = lauf0(ctx), e = (ctx.app.entwurf ??= {});
  if (!ctx.animation) e.takt = 2;
  const takt = e.takt ?? 1;
  const d = zeichnePfeilTakte(fl, lauf, { kreis: takt === 2, f: takt === 1 && !e.a ? 0 : 1 });
  let timer = null;
  // Pause bis zum zweiten Takt zählt als laufende Animation (Durchlauf und Prüfungen warten darauf)
  const zumZweiten = () => { document.documentElement.dataset.animation = 'laeuft'; timer = setTimeout(() => { e.takt = 2; ctx.zeichne(); }, 1500); };
  if (ctx.animation && takt === 1 && !e.a) { e.a = true; animiere(1600, d.kurve, zumZweiten); }
  else if (ctx.animation && takt === 1) zumZweiten();
  else if (ctx.animation && takt === 2 && !e.b) { e.b = true; d.kreis(0); animiere(3000, (f) => d.kreis(f * 1.25)); }
  return { satz: takt === 2 ? [t('p2.pfeil.satz1'), t('p2.pfeil.satz2')] : t('p2.pfeil.satz1'), knopf: knopf(ctx, 'weiter', 'p2.weiter'),
    aufraeumen() { stoppe(); if (timer) { clearTimeout(timer); document.documentElement.dataset.animation = 'ruhe'; } } };
}

function beideLager(ctx, fl) {
  const lauf = lauf0(ctx), pb = erzeugePfeilbild(fl);
  pb.setze({ pfeile: lauf.messung.mittel.map((z, s) => ({ lager: s, z, art: 'ausgang', text: t('p2.beide.pfeil', { s: 'AB'[s] }) })), hilfe: { ausgang: ['ausgangsmessung', 'pfeil'] } });
  return { satz: t('p2.beide.satz'), knopf: knopf(ctx, 'probelauf', 'p2.zumProbelauf') };
}

melde({ 'ausgang.bereit': bereit, 'ausgang.rohsignal': rohsignal, 'ausgang.wieStark': wieStark, 'ausgang.spektrum': spektrum,
  'ausgang.pruefung': pruefung, 'ausgang.pfeil': pfeil, 'ausgang.beideLager': beideLager });
