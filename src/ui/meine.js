// „Meine Rotoren“ (Stufe 2): im Browser merken (localStorage, mit Namen), als Datei speichern, Datei laden.
// Geladenes wird vollständig geprüft (src/kern/eigene.js); ungültige Dateien werden mit einem Satz abgelehnt.
import { html } from './svg.js';
import { t } from '../texte/texte.js';
import '../texte/stufe2.js';
import { pruefeGemerkt, alsGemerkt } from '../kern/eigene.js';

const SCHLUESSEL = 'betriebswuchtsimulation.rotoren';

/** Gemerkte Rotoren (nur gültige). */
export function liste() {
  try {
    const roh = JSON.parse(localStorage.getItem(SCHLUESSEL) ?? '[]');
    return Array.isArray(roh) ? roh.map(pruefeGemerkt).filter((x) => !x.fehler) : [];
  } catch { return []; }
}
function schreibe(l) { try { localStorage.setItem(SCHLUESSEL, JSON.stringify(l.map((x) => alsGemerkt(x.name, x.eingabe)))); } catch { /* voll oder gesperrt */ } }

/** Merkt die Eingabe unter name (gleicher Name ersetzt). Rückgabe: der verwendete Name. */
export function merke(eingabe, name) {
  eingabe = kern(eingabe);
  const l = liste(), n = (name || '').trim().slice(0, 40) || t('p1.meine.standard', { nr: l.length + 1 });
  schreibe([...l.filter((x) => x.name !== n), { name: n, eingabe }]);
  return n;
}
const loesche = (name) => schreibe(liste().filter((x) => x.name !== name));

/** Nur die Messgrundlage (ohne Gw) für Datei und Browser. */
const kern = (e) => ({ konfig: e.konfig, n: e.n, G: e.G, saat: e.saat, ...(e.Gw != null && e.Gw !== e.G && !e.unwucht ? { Gw: e.Gw } : {}),
  ...(e.unwucht ? { unwucht: e.unwucht } : {}) });

/** Datei herunterladen. */
export function speichereDatei(eingabe, name) {
  const inhalt = JSON.stringify(alsGemerkt(name, kern(eingabe)), null, 2);
  const url = URL.createObjectURL(new Blob([inhalt], { type: 'application/json' }));
  const datei = `rotor-${(name || 'wuchten').replace(/[^\w-]+/g, '_')}.json`;
  const a = html('a', { href: url, download: datei }, '', document.body);
  a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Panel unter dem Rotor. ctx: Bild-Kontext (eingabe, laden(eingabe)). */
export function bauePanel(ctx, parent) {
  const box = html('section', { class: 'p1-meine', 'aria-label': t('p1.meine.titel') }, '', parent);
  html('p', { class: 'p1-titel' }, t('p1.meine.titel'), box);
  const meldung = html('p', { class: 'p1-meine-meldung', 'aria-live': 'polite' }, ctx.app.meineMeldung ?? '', box);
  ctx.app.meineMeldung = null;
  const sage = (text, fehler = false) => { meldung.textContent = text; meldung.dataset.fehler = String(fehler); };
  const l = liste(), ul = html('ul', { class: 'p1-meine-liste' }, '', box);
  if (!l.length) html('li', { class: 'p1-meine-leer' }, t('p1.meine.leer'), ul);
  for (const x of l) {
    const li = html('li', {}, '', ul);
    const b = html('button', { type: 'button', class: 'knopf-klein p1-meine-laden', 'data-name': x.name }, x.name, li);
    b.addEventListener('click', () => { ctx.app.meineMeldung = t('p1.meine.geladen', { name: x.name }); ctx.laden(x.eingabe); });
    const weg = html('button', { type: 'button', class: 'knopf-klein p1-meine-weg', 'aria-label': t('p1.meine.loeschen', { name: x.name }) }, '×', li);
    weg.addEventListener('click', () => { loesche(x.name); ctx.zeichne(); });
  }
  const zeile = html('div', { class: 'p1-meine-zeile' }, '', box);
  const feld = html('input', { type: 'text', class: 'p1-meine-name', maxlength: 40, 'aria-label': t('p1.meine.name'),
    placeholder: t('p1.meine.standard', { nr: l.length + 1 }) }, '', zeile);
  const merken = html('button', { type: 'button', class: 'knopf-klein p1-meine-merken' }, t('p1.meine.merken'), zeile);
  merken.addEventListener('click', () => { const n = merke(kern(ctx.eingabe), feld.value); ctx.app.meineMeldung = t('p1.meine.gemerkt', { name: n }); ctx.zeichne(); });
  const zeile2 = html('div', { class: 'p1-meine-zeile' }, '', box);
  const sp = html('button', { type: 'button', class: 'knopf-klein p1-meine-datei' }, t('p1.meine.speichern'), zeile2);
  sp.addEventListener('click', () => speichereDatei(ctx.eingabe, feld.value.trim() || t('p1.meine.standard', { nr: l.length + 1 })));
  const wahl = html('input', { type: 'file', accept: '.json,application/json', class: 'p1-meine-wahl', hidden: '' }, '', zeile2);
  const ld = html('button', { type: 'button', class: 'knopf-klein p1-meine-oeffnen' }, t('p1.meine.laden'), zeile2);
  ld.addEventListener('click', () => wahl.click());
  wahl.addEventListener('change', async () => {
    const f = wahl.files?.[0]; wahl.value = '';
    if (!f) return;
    let daten = null;
    try { daten = f.size < 100000 ? JSON.parse(await f.text()) : null; } catch { daten = null; }
    const r = pruefeGemerkt(daten);
    if (r.fehler) { sage(t(r.fehler), true); return; }
    ctx.app.meineMeldung = t('p1.meine.geladen', { name: r.name || f.name });
    ctx.laden(r.eingabe);
  });
  return box;
}
