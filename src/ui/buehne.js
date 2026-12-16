// Mitte „Bühne“: Phasenkopf (Band im Phasenton mit dem Phasennamen, rechts Platz für einen Link), ein Bild,
// darunter Stichpunkte und höchstens ein kurzer Satz, unten Zurück, „Bild x von y“ und der Hauptknopf
// (Rückmeldung 15.12. nachmittags, Regeln 1 und 3). Im Durchlauf unter dem Kopf die Steuerleiste.
import { html } from './svg.js';
import { t } from '../texte/texte.js';
import '../texte/leisten.js';
import { hilfeFuer } from './hilfe.js';

const START_WEGE = ['selbst'];

export function erzeugeBuehne(ort) {
  ort.replaceChildren();
  const problem = html('div', { class: 'buehne-problem buehne-kopf' }, '', ort);
  const kopfName = html('h2', { class: 'kopf-name' }, '', problem);
  const kopfRechts = html('div', { class: 'kopf-rechts' }, '', problem);
  const leiste = html('div', { class: 'durchlauf-leiste', role: 'group', 'aria-label': t('dl.leiste'), hidden: '' }, '', ort);
  const flaeche = html('div', { class: 'buehne-bild' }, '', ort);
  const punkte = html('ul', { class: 'buehne-punkte' }, '', ort);
  const satz = html('div', { class: 'buehne-satz', 'aria-live': 'polite' }, '', ort);
  const klein = html('div', { class: 'buehne-klein' }, '', ort);
  const fuss = html('div', { class: 'buehne-fuss' }, '', ort);
  const zurueck = html('button', { type: 'button', class: 'knopf knopf-zurueck' }, t('buehne.zurueck'), fuss);
  const beenden = html('button', { type: 'button', class: 'knopf knopf-beenden', hidden: '' }, t('lauf.beenden'), fuss);
  const zaehler = html('span', { class: 'buehne-zaehler' }, '', fuss);
  const haupt = html('button', { type: 'button', class: 'knopf knopf-haupt' }, '', fuss);
  let aufHaupt = null, aufZurueck = null, aufBeenden = null, aufraeumen = null;
  haupt.addEventListener('click', () => aufHaupt?.());
  zurueck.addEventListener('click', () => aufZurueck?.());
  beenden.addEventListener('click', () => aufBeenden?.());

  /** Stichpunkte wie auf einer Folie: Text oder {text, hilfe: Schlüssel}. */
  function setzePunkte(liste) {
    punkte.replaceChildren();
    for (const p of liste ?? []) {
      if (!p) continue;
      const li = html('li', {}, typeof p === 'string' ? p : p.text, punkte);
      if (p.hilfe) hilfeFuer(li, p.hilfe);
      if (p.id) li.dataset.punkt = p.id;
    }
  }

  /** Ein Satz oder mehrere Absätze (höchstens ein kurzer Satz je Bild). */
  function setzeSatz(s) {
    satz.replaceChildren();
    for (const teil of [].concat(s ?? [])) if (teil) html('p', {}, teil, satz);
  }

  /**
   * Zeigt ein Bild. kopf: {phase, problem (Phasenname), i, n, zurueck: fn | null, beenden: fn | null (Maschine läuft)};
   * zeichne(flaeche, kopfRechts) → {punkte: [Text | {text, hilfe}], satz, knopf: {text, tun, aktiv}, klein: [{text, tun}], aufraeumen}.
   */
  function zeige(kopf, zeichne) {
    aufraeumen?.(); aufraeumen = null;
    ort.dataset.modus = 'bild';
    problem.hidden = false; fuss.hidden = false;
    kopfName.textContent = kopf.problem; problem.dataset.phase = kopf.phase ?? ''; kopfRechts.replaceChildren();
    zaehler.textContent = kopf.n > 1 ? t('buehne.bild', { i: kopf.i, n: kopf.n }) : '';
    zurueck.hidden = !kopf.zurueck; aufZurueck = kopf.zurueck;
    beenden.hidden = !kopf.beenden; aufBeenden = kopf.beenden ?? null;
    flaeche.replaceChildren();
    flaeche.dataset.bild = kopf.id; delete flaeche.dataset.lupe;
    const r = zeichne(flaeche, kopfRechts) ?? {};
    setzePunkte(r.punkte);
    aufraeumen = r.aufraeumen ?? null;
    setzeSatz(r.satz);
    satz.dataset.fall = r.satzFall ?? '';
    if (r.satzHilfe && satz.lastElementChild) hilfeFuer(satz.lastElementChild, r.satzHilfe, satz);
    klein.replaceChildren();
    for (const k of r.klein ?? []) {
      const b = html('button', { type: 'button', class: 'knopf knopf-klein', 'data-klein': k.id ?? '' }, k.text, klein);
      if (k.aktiv === false) b.disabled = true;
      b.addEventListener('click', () => k.tun());
    }
    haupt.hidden = !r.knopf;
    if (r.knopf) {
      haupt.textContent = r.knopf.text;
      haupt.disabled = r.knopf.aktiv === false;
      haupt.dataset.aktion = r.knopf.id ?? '';
      aufHaupt = r.knopf.tun;
    }
    return r;
  }

  /** Startbild (Drehbuch Abschnitt 4). */
  function start(waehle) {
    aufraeumen?.(); aufraeumen = null;
    ort.dataset.modus = 'start';
    problem.hidden = true; fuss.hidden = true; leiste.hidden = true;
    klein.replaceChildren(); satz.replaceChildren(); punkte.replaceChildren();
    flaeche.replaceChildren();
    flaeche.dataset.bild = 'start';
    const box = html('div', { class: 'startfeld' }, '', flaeche);
    html('h1', { class: 'start-titel' }, t('titel'), box);
    const p = html('p', { class: 'start-satz' }, '', box);
    const [vor, nach] = t('start.satz').split('{imBetrieb}');
    p.append(vor);
    const begriff = html('span', { class: 'begriff' }, t('start.imBetrieb'), p);
    hilfeFuer(begriff, 'imBetrieb', box);
    p.append(nach ?? '');
    const knoepfe = html('div', { class: 'start-knoepfe' }, '', box);
    // „Durchlauf ansehen“ ist vorerst ausgeblendet (Yannik 16.12.: braucht noch Arbeit). Die Funktion bleibt,
    // erreichbar nur über die Adresse ?weg=durchlauf (für Tests); zurückholen: 'durchlauf' wieder vorn in die Liste.
    for (const weg of START_WEGE) {
      const b = html('button', { type: 'button', class: 'knopf knopf-start', 'data-weg': weg }, t(`start.${weg}`), knoepfe);
      b.addEventListener('click', () => waehle(weg));
    }
  }

  return { zeige, start, setzeSatz, setzePunkte, leiste, flaeche };
}
