// Phase 4 Bild 2 „Setzen“ und Korrekturbild (Phase 5), Rückmeldung 15.12. Punkt 6 und 7:
// Scheibe groß, daneben dauerhaft die Rechner-Karte (Soll nach Betrag und Winkel → Aufteilung auf zwei Löcher),
// Sollpfeil und Teilpfeile blass auf der Scheibe, Gewichtekasten. Keine Prognose vor der Messung.
// Mehrere Ebenen: Kopf mit Schrittanzeiger, Hauptknopf „Weiter zu Ebene II“, erst auf der letzten „Anfahren und messen“.
import { html } from '../svg.js';
import { t, zahlText, grammText, EBENEN } from '../../texte/texte.js';
import '../../texte/phase4.js';
import '../../texte/leisten.js';
import { erzeugeWerkbank } from './werkbank.js';
import { ebenenKopf } from './ebenen.js';
import { setzZustand, entwurf } from './p4_zustand.js';
import { geplanteBelegung } from '../../kern/sitzung.js';
import { betrag, winkel, sub } from '../../kern/komplex.js';
import { summe, zerlegen } from '../../kern/loecher.js';
import { lochkreisRadius } from '../../kern/rotor.js';

const gleich = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** Teile {loch, masse} der Zerlegung einer Sollunwucht U auf Scheibe j (ohne Nullteile). */
export const teileFuer = (z, U, j) => zerlegen(U, lochkreisRadius(z.rotor.konfig.scheiben[j].D)).filter((x) => x.masse > 1e-9);

/** Rechner-Karte einer Ebene: Soll (oder Restkorrektur) und Aufteilung. */
function karte(parent, U, rl, teile, korr, umbau) {
  const box = html('div', { class: 'p4-karte', 'data-soll-g': (betrag(U) / rl).toFixed(3), 'data-soll-w': ((winkel(U) + 360) % 360).toFixed(2), 'data-umbau': umbau ? 'ja' : 'nein' }, '', parent);
  html('p', { class: 'p4-karte-titel' }, t(umbau ? 'p4.karte.neu' : korr ? 'p4.karte.korrektur' : 'p4.karte.titel'), box);
  if (umbau) html('p', { class: 'p4-karte-hinweis' }, t('p4.karte.umbau'), box);
  html('p', { class: 'p4-karte-soll' }, t(korr && !umbau ? 'p4.karte.dazu' : 'p4.karte.soll', { g: grammText(betrag(U) / rl), w: zahlText((winkel(U) + 360) % 360, 0) }), box);
  const ul = html('ul', { class: 'p4-karte-teile' }, '', box);
  for (const x of teile) html('li', { 'data-loch': x.loch, 'data-g': x.masse.toFixed(3) }, t('p4.karte.teil', { g: grammText(x.masse), loch: x.loch }), ul);
  return box;
}

export function setzenBild(ctx, flaeche) {
  const zs = setzZustand(ctx), e = entwurf(ctx), konfig = zs.rotor.konfig, m = konfig.scheiben.length, korr = (ctx.bild.korrektur ?? 0) > 0;
  const j = e.ebene = Math.min(e.ebene ?? 0, m - 1), rj = lochkreisRadius(konfig.scheiben[j].D);
  // Was diese Ebene noch braucht: Soll minus das, was vor diesem Lauf schon steckt (beim Korrekturlauf die Restkorrektur)
  // Passt die Restkorrektur nicht mehr dazu (ein Loch voll), rechnet der Rechner neu: alles heraus, Gesamtmasse neu setzen.
  const plan = korr ? geplanteBelegung(zs)[j] : null;
  const umbau = !!plan && plan.some((st, h) => zs.belegung[j][h].some((g, i) => st[i] !== g));
  const diff = umbau ? zs.soll[j] : sub(zs.soll[j], summe(zs.belegung[j], rj));
  const teile = teileFuer(zs, diff, j);
  // Erledigt ist eine Ebene, an der etwas geändert wurde; Gewichte braucht jede Ebene, deren Soll mindestens
  // ein halbes kleinstes Gewicht ausmacht. Erst wenn keine solche Ebene unberührt ist, wird angefahren.
  const erledigt = konfig.scheiben.map((_, i) => !gleich(zs.belegungNeu[i], zs.belegung[i]));
  const kleinst = Math.min(...zs.rotor.kasten);
  const fehlt = konfig.scheiben.map((sch, i) => i).filter((i) => !erledigt[i]
    && betrag(sub(zs.soll[i], summe(zs.belegung[i], lochkreisRadius(konfig.scheiben[i].D)))) / lochkreisRadius(konfig.scheiben[i].D) >= kleinst / 2);
  ebenenKopf(flaeche, { konfig, j, erledigt, waehle: (i) => { e.ebene = i; ctx.zeichne(); } });
  const feld = html('div', { class: 'p4-setzen' }, '', flaeche);
  const werkOrt = html('div', { class: 'p4-werk' }, '', feld);
  const commit = (bels) => ctx.aktion({ art: 'setzen', belegungen: bels }, { bleiben: true });
  const werk = erzeugeWerkbank(werkOrt, {
    scheibe: konfig.scheiben[j], ebene: j, bel: zs.belegungNeu[j], kasten: zs.rotor.kasten, vorschlag: [], zust: e,
    leuchten: teile.map((x) => x.loch), soll: teile.map((x) => ({ ebene: j, loch: x.loch, g: x.masse })),
    sollPfeil: betrag(diff) > 1e-9 ? { winkel: winkel(diff), teile } : null,
    aenderung(neu) { const b = zs.belegungNeu.map((x) => x.map((l) => [...l])); b[j] = neu; commit(b); },
    neuzeichnen: ctx.zeichne,
  });
  // Rechner-Karte rechts neben der Scheibe, über dem Gewichtekasten
  const seite = werk.wurzel.querySelector('.werk-seite');
  const rechner = html('div', { class: 'p4-rechner' });
  const k = karte(rechner, diff, rj, teile, korr, umbau);
  ctx.hilfe(k.querySelector('.p4-karte-soll'), 'winkel', rechner);
  seite.prepend(rechner);
  const letzte = j === m - 1;
  const knopf = letzte
    ? { id: 'anfahren', text: t('p4.anfahren'), aktiv: !gleich(zs.belegungNeu, zs.belegung) && !fehlt.length, tun() {
      if (ctx.aktion({ art: 'kontrolle' })) werk.meldung('p4.fehler');
    } }
    : { id: 'naechste', text: t('weiter.ebene', { e: EBENEN[j + 1] }), tun() { e.ebene = j + 1; ctx.zeichne(); } };
  // Fehlt einer Ebene noch jedes Gewicht, ersetzt der Hinweis den zweiten Satz (höchstens zwei Sätze je Bild)
  const satz = letzte && fehlt.length && m > 1 ? [t('p4.setzen.kurz'), t('p4.fehlt', { e: EBENEN[fehlt[0]] })] : [t(korr ? 'p4.setzen.korrektur' : 'p4.setzen')];
  return { satz, knopf };
}
