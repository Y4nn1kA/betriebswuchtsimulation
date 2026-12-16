// Links „Maschine“: Rotor klein mit Zustand, Definiert, darunter die Ebenen groß mit allem, was man über sie weiß
// (Gewichte, gefundene Unwucht, Soll, am Ende die wahre Unwucht; Rückmeldung 15.12. Punkt 2).
// Bedient wird hier nichts.
import { html, el, text } from './svg.js';
import { t, EBENEN, zahlText, grammText } from '../texte/texte.js';
import '../texte/leisten.js';
import { erzeugeSeitenansicht } from './rotorbild.js';
import { erzeugeVorderansicht } from './scheibenbild.js';
import { MASCHINE } from '../kern/rotor.js';
import { hilfeFuer } from './hilfe.js';

export function erzeugeMaschine(ort) {
  ort.replaceChildren();
  const kopf = html('button', { type: 'button', class: 'leiste-auf', 'aria-expanded': 'false' }, t('maschine.auf'), ort);
  kopf.addEventListener('click', () => { const auf = !ort.classList.contains('offen'); ort.classList.toggle('offen', auf); kopf.setAttribute('aria-expanded', String(auf)); });
  const rotorOrt = html('div', { class: 'maschine-rotor' }, '', ort);
  const seite = erzeugeSeitenansicht(rotorOrt, { lage() {}, durchmesser() {}, auswahl() {}, taste() {} });
  seite.svg.setAttribute('tabindex', '-1');
  const zustand = html('p', { class: 'maschine-zustand' }, '', ort);
  const zustandHilfe = html('div', { class: 'maschine-hilfe' }, '', ort);
  let gesichertHilfe = false;

  const def = html('section', { class: 'maschine-definiert' }, '', ort);
  html('h2', { class: 'maschine-titel' }, t('maschine.definiert'), def);
  const liste = html('dl', { class: 'definiert' }, '', def);

  const ebenenOrt = html('section', { class: 'maschine-vorn', 'aria-label': t('maschine.vorn') }, '', ort);
  html('h2', { class: 'maschine-titel' }, t('maschine.ebenen'), ebenenOrt);
  const raster = html('div', { class: 'maschine-ebenen' }, '', ebenenOrt);
  const vorn = [0, 1, 2].map(() => {
    const box = html('div', { class: 'vorn-klein ebene-karte' }, '', raster);
    const name = html('span', { class: 'ebene-name' }, '', box);
    const bild = erzeugeVorderansicht(box);
    return { box, name, bild, info: html('span', { class: 'ebene-info' }, '', box) };
  });
  const laeufe = html('p', { class: 'maschine-laeufe' }, '', ebenenOrt);

  function zeileDef(name, wert) { html('dt', {}, name, liste); html('dd', {}, wert, liste); }

  /**
   * a: {konfig, n, G, ziel (U_per je Lager) | null, unwucht: 'verdeckt' | 'selbst', felder: Zahl der gefüllten
   * Zeilen (Einrichten), zustand: 'steht' | 'gesichert' | 'laeuft', laeufe, belegungen, aktiveEbene,
   * pfeile: [{g, w, art: 'gefunden' | 'soll' | 'wahr'} | null] je Ebene}
   */
  function aktualisiere(a) {
    seite.aktualisiere(a.konfig, a.aktiveEbene ?? -1);
    ort.dataset.zustand = a.zustand;
    rotorOrt.classList.toggle('laeuft', a.zustand === 'laeuft');
    zustand.textContent = a.zustand === 'laeuft' ? t('maschine.laeuft', { n: a.n }) : t(`maschine.${a.zustand}`);
    zustand.classList.toggle('gesichert', a.zustand === 'gesichert');
    // „?“ am Wort gesichert; bleibt samt geöffnetem Text stehen, solange die Maschine gesichert ist
    const gesichert = a.zustand === 'gesichert';
    if (gesichert !== gesichertHilfe) { zustandHilfe.replaceChildren(); gesichertHilfe = gesichert; }
    if (gesichert && !zustand.querySelector('.hilfe-knopf')) { zustandHilfe.replaceChildren(); hilfeFuer(zustand, 'gesichert', zustandHilfe); }
    liste.replaceChildren();
    const felder = a.felder ?? 5;
    zeileDef(t('maschine.lagerabstand'), `${MASCHINE.L} mm`);
    if (felder >= 1) zeileDef(t('maschine.scheiben'), a.konfig.scheiben.map((s, i) => t('maschine.scheibe', { ebene: EBENEN[i], z: s.z, D: s.D })).join(' · '));
    if (felder >= 2) zeileDef(t('maschine.drehzahl'), `${a.n} 1/min`);
    if (felder >= 2 && a.ziel) zeileDef(t('maschine.ziel'), t('maschine.zielWert', { G: zahlText(a.G, 1), a: Math.round(a.ziel[0]), b: Math.round(a.ziel[1]) }));
    if (felder >= 3) zeileDef(t('maschine.unwucht'), t(`maschine.${a.unwucht ?? 'verdeckt'}`));
    const m = a.konfig.scheiben.length;
    raster.dataset.anzahl = String(m); raster.style.setProperty('--anzahl', String(m));
    vorn.forEach((v, j) => {
      const s = a.konfig.scheiben[j];
      v.box.hidden = !s;
      if (!s) return;
      v.box.classList.toggle('aktiv', j === a.aktiveEbene);
      v.name.textContent = t('maschine.ebeneTitel', { e: EBENEN[j] });
      const p = a.pfeile?.[j] ?? null;
      v.bild.aktualisiere(s, EBENEN[j], { belegung: a.belegungen?.[j] ?? null, pfeil: p, eng: true });
      v.info.textContent = p ? `${t(`maschine.${p.art}`)} ${grammText(p.g)} g · ${zahlText(p.w, 0)}°` : '';
      v.box.dataset.pfeil = p ? p.art : '';
    });
    laeufe.textContent = t('maschine.laeufe', { n: a.laeufe ?? 0 });
  }
  return { aktualisiere };
}
