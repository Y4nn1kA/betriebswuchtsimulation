// Rechts „Ablauf“: sechs Phasen mit je einer Frage. Die Phase auf der Bühne klappt ihre Bilder auf.
// Fertig: die Frage wird zur grünen Antwort. Gelb: durch eine Änderung ungültig. Fertige Bilder anklickbar.
import { html } from './svg.js';
import { t, EBENEN } from '../texte/texte.js';
import { antwortText, bildTitel } from '../texte/anzeige.js';
import { miniReihe, laufPhase, fliege } from './miniatur.js';

/** aktion: {zeige(index), lupe(nummer), flugStart() → Element, animation() → bool} */
export function erzeugeAblauf(ort, aktion) {
  ort.replaceChildren();
  const auf = html('button', { type: 'button', class: 'leiste-auf', 'aria-expanded': 'false' }, '', ort);
  auf.addEventListener('click', () => { const o = !ort.classList.contains('offen'); ort.classList.toggle('offen', o); auf.setAttribute('aria-expanded', String(o)); });
  html('h2', { class: 'ablauf-titel' }, t('bereich.ablauf'), ort);
  const liste = html('ol', { class: 'ablauf' }, '', ort);
  let bekannt = null;
  ort.addEventListener('click', (e) => {
    const k = e.target.closest('[data-bild]');
    if (k && !k.disabled) aktion.zeige(Number(k.dataset.bild));
  });

  /** phasen, liste (Bilder), status je Bild, pos; null = Start (alles blass). aufleuchten: Phase, deren Antwort neu ist. */
  function aktualisiere(phasen, bilder, status, pos, aufleuchten = null, laeufe = [], m = 1, lupe = null) {
    liste.replaceChildren();
    ort.classList.toggle('blass', !phasen);
    auf.disabled = !phasen;   // beim Start nicht bedienbar (blass): für Vorlesehilfen ausgeblendet
    ort.inert = !phasen; if (phasen) ort.removeAttribute('aria-hidden'); else ort.setAttribute('aria-hidden', 'true');
    const namen = phasen ?? ['einrichten', 'ausgang', 'probe', 'ausgleich', 'kontrolle', 'abschluss'].map((id) => ({ id, bilder: [], antwort: null }));
    const aktivePhase = pos !== null && bilder ? bilder[pos].phase : null;
    namen.forEach((p, k) => {
      const ids = bilder ? bilder.map((b, i) => ({ b, i })).filter((x) => x.b.phase === p.id) : [];
      const st = ids.map((x) => status[x.i]);
      const fertig = ids.length && st.every((s) => s === 'fertig') && p.antwort;
      const gelb = st.includes('gelb');
      const zustand = p.entfaellt ? 'entfaellt' : p.id === aktivePhase ? 'aktiv' : fertig ? 'fertig' : gelb ? 'gelb' : 'offen';
      const li = html('li', { class: `phase phase-${zustand}${aufleuchten === p.id ? ' leuchtet' : ''}`, 'data-phase': p.id, 'data-status': zustand }, '', liste);
      const kopf = html('div', { class: 'phase-kopf' }, '', li);
      html('span', { class: 'phase-nr', 'aria-hidden': 'true' }, String(k + 1), kopf);
      html('span', { class: 'phase-name' }, t(`phase.${p.id}`), kopf);
      const zeile = p.entfaellt ? t('ablauf.entfaellt') : (fertig || (zustand === 'aktiv' && p.antwort && st.every((s) => s !== 'offen'))) ? antwortText(p.antwort) : t(`frage.${p.id}`);
      html('p', { class: `phase-frage${p.entfaellt ? '' : fertig ? ' antwort' : ''}` }, zeile, li);
      if (gelb) html('p', { class: 'phase-gelb' }, t('ablauf.neuMessen'), li);
      if (zustand === 'aktiv' && aktion && ids.length > 1) {
        const ul = html('ol', { class: 'teilschritte' }, '', li);
        ids.forEach(({ b, i }) => {
          const s = status[i];
          const li2 = html('li', { class: `teil teil-${s}` }, '', ul);
          const knopf = html('button', { type: 'button', class: 'teil-knopf', 'data-bild': i, 'data-status': s,
            'aria-current': s === 'aktiv' ? 'step' : undefined }, bildTitel(b), li2);
          if (s === 'offen' || s === 'gelb') knopf.disabled = true;
        });
      } else if (fertig && ids.length) {
        const b = ids[ids.length - 1];
        const k2 = html('button', { type: 'button', class: 'phase-zeigen', 'data-bild': ids[0].i, 'data-flaeche': 'ja' }, '', li);
        k2.setAttribute('aria-label', `${t(`phase.${p.id}`)}: ${bildTitel(bilder[b.i])}`);
      }
      // Gesicherte Läufe dieser Phase als Miniatur-Zeigerdiagramme (aufgeklappt größer, mit Zahlen)
      const ls = laeufe.filter((l) => laufPhase(l) === p.id);
      if (ls.length && aktion?.lupe) {
        const r = miniReihe(li, ls, m, zustand === 'aktiv', aktion.lupe);
        if (lupe !== null) r.querySelector(`[data-lauf="${lupe}"]`)?.setAttribute('aria-current', 'true');
      }
    });
    // Neuer Lauf: seine Miniatur fliegt von der Bühne in die Leiste
    if (bekannt !== null && laeufe.length > bekannt && aktion?.animation?.()) fliege(liste.querySelector(`[data-lauf="${laeufe.at(-1).nummer}"]`), aktion.flugStart?.());
    bekannt = phasen ? laeufe.length : null;
    const akt = namen.find((p) => p.id === aktivePhase);
    auf.textContent = akt ? `${t('bereich.ablauf')}: ${t(`phase.${akt.id}`)} · ${t(`frage.${akt.id}`)}` : t('ablauf.auf');
  }
  return { aktualisiere };
}

export { EBENEN };
