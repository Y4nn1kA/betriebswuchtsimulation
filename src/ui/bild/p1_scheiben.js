// Einrichten Bild 1, Rahmen „Scheiben“ (Rückmeldung 15.12. nachmittags): Anzahl mit − und +; je Scheibe eine Zeile
// mit Zahlenstrahl 0 bis 600 mm, Regler, Zahlenfeld in mm und Durchmesser als Auswahl. Bereiche, in die die Scheibe
// nicht darf (zu nah an einer anderen, zu nah am Lager), sind fein schraffiert; der Regler hält dort an.
// Während des Ziehens am Regler bewegt sich nur die Vorschau (Bild und Feld); übernommen wird beim Loslassen.
import { html } from '../svg.js';
import { t } from '../../texte/texte.js';
import '../../texte/phase1.js';
import { EBENEN } from '../../texte/texte.js';
import { rasteLage, setzeDurchmesser, erlaubteLagen } from '../../kern/einrichten.js';
import { GRENZEN, MASCHINE } from '../../kern/rotor.js';
import { rahmenFeld } from '../gliederung.js';

const L = MASCHINE.L, prozent = (z) => `${(z / L) * 100}%`;

/** Zusammenhängende erlaubte Abschnitte [von, bis] aus der Lagenliste (Schritt zSchritt). */
export function abschnitte(lagen) {
  const out = [];
  for (const z of lagen) {
    const letzt = out.at(-1);
    if (letzt && z - letzt[1] <= GRENZEN.zSchritt + 1e-9) letzt[1] = z; else out.push([z, z]);
  }
  return out;
}

/** Wunschlage am Regler: bleibt im erlaubten Abschnitt der aktuellen Lage (hält an der Schraffur an). */
export function regelLage(lagen, zJetzt, zWunsch) {
  const ab = abschnitte(lagen).find(([a, b]) => zJetzt >= a - 1e-9 && zJetzt <= b + 1e-9) ?? [zJetzt, zJetzt];
  const z = Math.round(Math.max(ab[0], Math.min(ab[1], zWunsch)) / GRENZEN.zSchritt) * GRENZEN.zSchritt;
  return Math.max(ab[0], Math.min(ab[1], z));
}

/** Baut den Rahmen. ctx: Bild-Kontext; setze(konfig, i): übernehmen; vorschau(konfig): nur Bild; minusPlus: {minus, plus}. */
export function baueScheiben(ctx, parent, { setze, vorschau, minusPlus, aktiv }) {
  const konfig = ctx.eingabe.konfig, n = konfig.scheiben.length;
  const f = rahmenFeld(parent, t('p1.rahmen.scheiben'), { klasse: 'p1-scheiben', id: 'scheiben' });
  const kopf = html('div', { class: 'p1-scheiben-kopf' }, '', f);
  const minus = html('button', { type: 'button', class: 'knopf-rund', 'aria-label': t('rotor.minus'), 'data-aktion': 'minus' }, '−', kopf);
  const angabe = html('span', { class: 'rotor-angabe', 'aria-live': 'polite', 'data-anzahl': n }, t('p1.rotor.scheiben', { n }), kopf);
  const plus = html('button', { type: 'button', class: 'knopf-rund', 'aria-label': t('rotor.plus'), 'data-aktion': 'plus' }, '+', kopf);
  ctx.hilfe(angabe, 'ebenen');
  html('span', { class: 'p1-lagerabstand' }, t('p1.rahmen.lagerabstand', { L }), kopf);
  minus.disabled = n <= GRENZEN.anzahl[0]; plus.disabled = n >= GRENZEN.anzahl[1];
  minus.addEventListener('click', minusPlus.minus); plus.addEventListener('click', minusPlus.plus);

  konfig.scheiben.forEach((s, i) => {
    const lagen = erlaubteLagen(konfig, i), E = EBENEN[i];
    const zeile = html('div', { class: 'p1-scheibe-zeile', 'data-index': i, 'data-aktiv': String(i === aktiv) }, '', f);
    html('span', { class: 'p1-scheibe-name' }, t('p1.rahmen.scheibe', { e: E }), zeile);
    const strahl = html('div', { class: 'p1-strahl' }, '', zeile);
    const bahn = html('div', { class: 'p1-strahl-bahn' }, '', strahl);
    // Schraffur überall, wo die Scheibe nicht hin darf (Lücken zwischen den erlaubten Abschnitten und an den Enden)
    let von = 0;
    for (const [a, b] of [...abschnitte(lagen), [L, L]]) {
      if (a > von) { const sp = html('span', { class: 'p1-sperre', 'data-von': von, 'data-bis': a }, '', bahn); sp.style.left = prozent(von); sp.style.width = prozent(a - von); }
      von = b;
    }
    const regler = html('input', { type: 'range', class: 'p1-lage-regler', min: 0, max: L, step: GRENZEN.zSchritt, value: s.z,
      'aria-label': t('p1.rahmen.lageAria', { e: E }), 'aria-valuetext': `${s.z} mm` }, '', strahl);
    html('span', { class: 'p1-strahl-zahl links' }, '0', strahl);
    html('span', { class: 'p1-strahl-zahl rechts' }, `${L} mm`, strahl);
    const feldOrt = html('label', { class: 'p1-lage-feld' }, '', zeile);
    const feld = html('input', { type: 'number', class: 'p1-lage-zahl', min: GRENZEN.z[0], max: GRENZEN.z[1], step: GRENZEN.zSchritt, value: s.z,
      inputmode: 'numeric', 'aria-label': t('p1.rahmen.lageFeld', { e: E }) }, '', feldOrt);
    html('span', { class: 'p1-einheit' }, 'mm', feldOrt);
    const wahl = html('select', { class: 'p1-durchmesser', 'aria-label': t('p1.rahmen.durchmesser', { e: E }) }, '', zeile);
    for (let D = GRENZEN.D[0]; D <= GRENZEN.D[1]; D += GRENZEN.DSchritt) {
      const o = html('option', { value: D }, `Ø ${D} mm`, wahl);
      if (D === s.D) o.selected = true;
    }
    // Regler: hält an der Schraffur an; Vorschau beim Ziehen, übernehmen beim Loslassen (oder je Pfeiltaste).
    // Rückmeldung 16.12. („Scheiben springen zurück“): Hält das Skript den Regler am Anschlag fest, melden manche
    // Browser beim Loslassen kein „change“ (der Wert gilt dann als schon gemeldet). Darum übernimmt auch das Loslassen
    // selbst; was zuerst kommt, gilt, und nur einmal (danach wird der Rahmen ohnehin neu gebaut).
    const ziel = () => regelLage(lagen, s.z, Number(regler.value));
    let bewegt = false, erledigt = false;
    const uebernehmen = () => {
      if (erledigt || !bewegt) return;
      erledigt = true;
      setze(rasteLage(konfig, i, ziel()), i, regler);
    };
    regler.addEventListener('input', () => {
      const z = ziel(); regler.value = z; feld.value = z; regler.setAttribute('aria-valuetext', `${z} mm`);
      bewegt = true;
      vorschau(rasteLage(konfig, i, z), i);
    });
    regler.addEventListener('change', () => { bewegt = true; uebernehmen(); });
    regler.addEventListener('pointerdown', () => {
      const los = () => {
        window.removeEventListener('pointerup', los, true); window.removeEventListener('pointercancel', los, true);
        setTimeout(uebernehmen, 0);   // erst das „change“ des Browsers abwarten, falls es kommt
      };
      window.addEventListener('pointerup', los, true); window.addEventListener('pointercancel', los, true);
    });
    feld.addEventListener('change', () => {
      const v = Number(String(feld.value).replace(',', '.'));
      if (Number.isFinite(v)) setze(rasteLage(konfig, i, v), i, feld); else feld.value = s.z;
    });
    wahl.addEventListener('change', () => setze(setzeDurchmesser(konfig, i, Number(wahl.value)), i, wahl));
  });
  return f;
}
