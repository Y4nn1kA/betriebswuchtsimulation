// Bilder der Phase 1 „Einrichten“ (Drehbuch Abschnitt 5): Auftragskarte, Rotor, Betrieb und Ziel, Unwucht.
import { melde } from './index.js';
import { html } from '../svg.js';
import { t, grammText } from '../../texte/texte.js';
import '../../texte/phase1.js';
import { baueRotor } from './p1_rotor.js';
import { baueBetrieb } from './p1_betrieb.js';
import { rotorFest } from './p1_rotorfest.js';
import { baueEigeneUnwucht, startUnwucht, vergissHinweis } from './p1_unwucht.js';
import { erzeugeSchalter } from '../schalter.js';
import { bauePanel } from '../meine.js';

/** „Meine Rotoren ▾“ rechts im Phasenkopf: öffnet Merken, Liste und Datei als Klappe oben in der Bühne. */
function meineLink(ctx, flaeche) {
  if (!ctx.kopfRechts || ctx.app.weg !== 'selbst') return;
  const offen = ctx.app.meineOffen === ctx.bild.id;   // gilt nur für das Bild, auf dem sie geöffnet wurde
  const k = html('button', { type: 'button', class: 'kopf-link meine-link', 'aria-expanded': String(offen), 'aria-controls': 'meine-klappe' },
    `${t('p1.meine.link')} ${offen ? '▴' : '▾'}`, ctx.kopfRechts);
  k.addEventListener('click', () => { ctx.app.meineOffen = offen ? false : ctx.bild.id; ctx.zeichne(); });
  if (!offen) return;
  const klappe = html('div', { class: 'meine-klappe', id: 'meine-klappe', role: 'region', 'aria-label': t('p1.meine.titel') }, '', flaeche);
  flaeche.prepend(klappe);   // oben in der Bühne, vor dem Bild
  bauePanel(ctx, klappe);
  klappe.addEventListener('keydown', (e) => { if (e.key === 'Escape') { ctx.app.meineOffen = false; ctx.zeichne(); } });
}
const mitMeine = (f) => (ctx, flaeche) => { const r = f(ctx, flaeche); meineLink(ctx, flaeche); return r; };

const anfahren = (ctx) => ({ id: 'anfahren', text: t('p1.anfahren'), tun: ctx.weiter, aktiv: !ctx.ungueltig });

function auftrag(ctx, flaeche) {
  const e = ctx.eingabe, karte = html('ul', { class: 'p1-auftrag', 'data-bild': 'auftrag' }, '', flaeche);
  for (const s of [t('p1.auftrag.maschine', { D: e.konfig.scheiben[0].D, n: e.n }), t('p1.auftrag.meldung'),
    t('p1.auftrag.ziel', { G: grammText(e.G) }), t('p1.auftrag.vorOrt')]) html('li', {}, s, karte);
  const aendern = () => { ctx.app.weg = 'selbst'; ctx.app.pos = 0; ctx.app.entwurf = null; ctx.zeichne(); };
  return { satz: t('p1.auftrag.satz'), knopf: anfahren(ctx), klein: [{ id: 'aendern', text: t('p1.aendern'), tun: aendern }] };
}

function unwucht(ctx, flaeche) {
  const e = ctx.eingabe, eigen = !!e.unwucht;
  const schalter = html('div', { class: 'p1-schalter' }, '', flaeche);
  erzeugeSchalter(schalter, t('p1.unwucht.eigen'), eigen, (an) => { vergissHinweis(); ctx.aendereEingabe({ unwucht: an ? startUnwucht(e) : null }); });
  if (eigen) {
    baueEigeneUnwucht(ctx, flaeche);
    return { satz: t('p1.unwucht.eigenSatz'), knopf: anfahren(ctx) };
  }
  rotorFest(flaeche, e.konfig, { frage: true });
  return { satz: t('p1.unwucht.satz'), satzHilfe: 'unwucht', knopf: anfahren(ctx) };
}

melde({
  'einrichten.auftrag': auftrag,
  'einrichten.rotor': mitMeine(baueRotor),
  'einrichten.betrieb': mitMeine(baueBetrieb),
  'einrichten.unwucht': mitMeine(unwucht),
});
