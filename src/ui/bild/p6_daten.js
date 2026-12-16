// Gemeinsame Hilfen der Phase 6, des Wuchtberichts und der Extrafälle (ohne eigene Zeichnung).
import { html } from '../svg.js';
import { t, zahlText, mmsText, grammText, EBENEN, aktuelleSprache } from '../../texte/texte.js';
import '../../texte/phase6.js';
import { berichtDaten } from '../../kern/bericht.js';
import { bewerteAusgang } from '../../kern/bereich.js';
import { musterSitzung } from '../../kern/sitzung.js';
import { betrag } from '../../kern/komplex.js';

/** Kleine Hilfen für Anzeige, Rechnung und Protokoll. */
export const f = {
  z: (x, s = 2) => zahlText(x, s), g: grammText, w: (x) => zahlText(x, 0), e: (j) => EBENEN[j], mms: mmsText,
  tabelle(parent, kopf, zeilen, klasse = '') {
    const tab = html('table', { class: `druck-tabelle ${klasse}` }, '', parent);
    const tr = html('tr', {}, '', html('thead', {}, '', tab));
    kopf.forEach((k) => html('th', {}, k, tr));
    const body = html('tbody', {}, '', tab);
    zeilen.forEach((z) => { const r = html('tr', {}, '', body); z.forEach((x) => html('td', {}, x, r)); });
    return tab;
  },
  gesetzt: (liste) => (liste.length ? liste.map((x) => t('r.teil', { g: grammText(x.masse), l: x.loch })).join(', ') : t('r.keine')),
};

/** Sätze eines Textschlüssels (zwei kurze Sätze sind mit „|“ getrennt). */
export const saetze = (schluessel, werte = {}) => t(schluessel, werte).split('|');

/** Gesamtwert und Bereich eines Laufs, so wie die Anzeige sie zeigt. */
export const gesamtwert = (l) => bewerteAusgang(l.messung);

/** Text „2,10 mm/s, eingeschränkt“ je Lager. */
export const gesamtText = (g, s) => `${mmsText(g.gesamt[s])} mm/s · ${t(`bereich.${g.bereich}`)}`;

/** Lauf-Art als Text. */
export function artText(l) {
  if (l.art === 'ausgang') return t('r.artAusgang');
  if (l.art === 'probelauf') return t('r.artProbe', { e: EBENEN[l.ebene] });
  if (l.art === 'kontrolllauf') return t('r.artKontrolle');
  return t('r.artKorrektur', { k: l.korrektur });
}

/** Bericht-Daten der Sitzung, ergänzt um Gesamtwert und Bereich je Lauf. */
export function protokollDaten(z) {
  const d = berichtDaten(z);
  d.laeufe.forEach((l, i) => { l.gesamt = gesamtwert(z.laeufe[i]); l.artText = artText(l); });
  d.nachProbe = z.nachProbe ? z.nachProbe.urteil : null;
  d.zielkreise = z.nachProbe ? z.nachProbe.zielkreise : null;
  d.grenzen = z.rotor.ziel.UperLager;
  d.z = z;
  return d;
}

/** Zeilen Restunwucht gegen Grenze: nach dem Probelauf (geschätzt) und je Kontroll- oder Korrekturlauf. */
export function restZeilen(d) {
  const zeilen = [];
  if (d.nachProbe) zeilen.push({ name: t('r.nachProbe'), u: { rest: d.nachProbe.restLager.map(betrag), verhaeltnis: d.nachProbe.verhaeltnis, erreicht: d.nachProbe.erreicht } });
  d.laeufe.filter((l) => l.urteil).forEach((l) => zeilen.push({ name: String(l.nummer), u: l.urteil }));
  return zeilen;
}

/** CSV der Messwerte: Kopf, je Lauf drei Messungen und Mittel. Semikolon und Dezimalkomma in DE. */
export function csvText(z, sprache = aktuelleSprache()) {
  const d = berichtDaten(z), de = sprache === 'de', sep = de ? ';' : ',';
  const zahl = (x, s) => (de ? x.toFixed(s).replace('.', ',') : x.toFixed(s));
  const kopf = de ? ['Lauf', 'Art', 'Ebene', 'Messung', 'A Betrag mm/s', 'A Winkel °', 'B Betrag mm/s', 'B Winkel °']
    : ['Run', 'Type', 'Plane', 'Reading', 'A amplitude mm/s', 'A angle °', 'B amplitude mm/s', 'B angle °'];
  const ART = de ? { ausgang: 'Ausgangsmessung', probelauf: 'Probelauf', kontrolllauf: 'Kontrolllauf', korrekturlauf: 'Korrekturlauf' }
    : { ausgang: 'Initial run', probelauf: 'Trial run', kontrolllauf: 'Check run', korrekturlauf: 'Trim run' };
  const zeilen = [kopf];
  for (const l of d.laeufe) {
    const ebene = l.ebene === null ? '' : String(l.ebene + 1);
    [...l.einzel.map((e, i) => [String(i + 1), e]), [de ? 'Mittel' : 'Mean', l.A]].forEach(([name, A]) =>
      zeilen.push([String(l.nummer), ART[l.art], ebene, name, zahl(A[0].betrag, 4), zahl(A[0].winkel, 1), zahl(A[1].betrag, 4), zahl(A[1].winkel, 1)]));
  }
  return zeilen.map((x) => x.join(sep)).join('\r\n') + '\r\n';
}

const MUSTER = new Map();
/** Musterlösung zur Eingabe, einmal gerechnet. */
export function musterFuer(eingabe) {
  const k = JSON.stringify(eingabe);
  if (!MUSTER.has(k)) { if (MUSTER.size > 8) MUSTER.clear(); MUSTER.set(k, musterSitzung(eingabe)); }
  return MUSTER.get(k);
}

/** Restunwucht des letzten Kontroll- oder Korrekturlaufs: {rest g·mm des schlechteren Lagers, p % der Grenze} oder null. */
export function letzteRest(z) {
  const k = z.laeufe.findLast((l) => l.urteil);
  if (!k) return null;
  const s = k.urteil.verhaeltnis[0] >= k.urteil.verhaeltnis[1] ? 0 : 1;
  return { rest: betrag(k.urteil.restLager[s]), p: k.urteil.verhaeltnis[s] * 100 };
}
