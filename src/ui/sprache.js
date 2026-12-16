// Sprache DE | EN: beim Laden festlegen (Adresse ?sprache=, sonst zuletzt gewählt), feste Texte der Seite setzen,
// Umschalter im Kopf. Beim Umschalten wird der Arbeitsstand gesichert und die Seite in der neuen Sprache neu geladen;
// die Sitzung wird aus Eingabe und Aktionen exakt nachgerechnet.
import { t, setzeSprache, aktuelleSprache } from '../texte/texte.js';
import { html } from './svg.js';

const SCHLUESSEL = 'wuchten-zustand';
const merke = (k, v) => { try { localStorage.setItem(k, v); } catch { /* privat: ohne Merken */ } };
const lies = (k) => { try { return localStorage.getItem(k); } catch { return null; } };

export function spracheBeimLaden(adresse) {
  setzeSprache(adresse.get('sprache') ?? lies('sprache') ?? 'de');
  const s = aktuelleSprache();
  document.documentElement.lang = s;
  document.title = t('titel');
  document.querySelector('.kopf-titel').textContent = t('titel');
  document.querySelector('.kopf-portfolio').textContent = t('kopf.portfolio');
  const zip = document.querySelector('.kopf-zip');
  zip.textContent = t('kopf.zip'); zip.title = t('kopf.zipTitel');
  for (const b of ['maschine', 'buehne', 'ablauf']) document.querySelector(`.bereich-${b}`).setAttribute('aria-label', t(`bereich.${b}`));
  return s;
}

/** Gesicherter Arbeitsstand vom Umschalten (einmalig), sonst null. */
export function gesicherterZustand() {
  try {
    const roh = sessionStorage.getItem(SCHLUESSEL);
    sessionStorage.removeItem(SCHLUESSEL);
    return roh ? JSON.parse(roh) : null;
  } catch { return null; }
}

/** Ersetzt „DE | EN“ im Kopf durch zwei Knöpfe. sichern() liefert den Arbeitsstand als Objekt. */
export function erzeugeSprachschalter(sichern) {
  const ort = document.querySelector('.kopf-sprache');
  ort.replaceChildren();
  ort.setAttribute('role', 'group'); ort.setAttribute('aria-label', t('sprache.wahl'));
  ['de', 'en'].forEach((s, i) => {
    if (i) html('span', { class: 'sprache-strich', 'aria-hidden': 'true' }, '|', ort);
    const k = html('button', { type: 'button', class: 'sprache-knopf', lang: s, 'aria-pressed': String(s === aktuelleSprache()) }, s.toUpperCase(), ort);
    k.addEventListener('click', () => {
      if (s === aktuelleSprache()) return;
      try { sessionStorage.setItem(SCHLUESSEL, JSON.stringify(sichern())); } catch { /* ohne Sichern */ }
      merke('sprache', s);
      const a = new URLSearchParams(location.search); a.set('sprache', s);
      location.replace(`${location.pathname}?${a}`);
    });
  });
}
