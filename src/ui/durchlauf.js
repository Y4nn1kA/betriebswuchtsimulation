// „Durchlauf ansehen“: spielt den Fall Lüfter auf den Bildern selbst ab (Drehbuch Abschnitt 7).
// Steuerleiste oben rechts: Pause, 1× / 2× / 4×, „Zum Ergebnis“, „Selbst weitermachen“.
import { html } from './svg.js';
import { t } from '../texte/texte.js';
import { takte } from '../kern/durchlauf.js';
import { grundlage } from '../kern/verlauf.js';

/** app: Arbeitsstand; rueck: {zeichne(), selbst()} */
export function erzeugeDurchlauf(leiste, app, rueck) {
  let plan = null, i = 0, tempo = 1, pause = false, uhr = null, aktiv = false;

  function stand(k) {
    const e = app.verlauf.eingabe;
    app.verlauf = { ...app.verlauf, spuren: { [grundlage(e)]: plan.muster.aktionen.slice(0, k) }, gelb: null };
  }

  function zeige() {
    const x = plan.takte[i];
    stand(x.k);
    app.pos = x.bild; app.gesehen = Math.max(app.gesehen, x.bild); app.entwurf = null; app.lupe = null;
    app.durchlauf = { takt: x, muster: plan.muster };
    rueck.zeichne();
    planen();
  }

  function planen() {
    clearTimeout(uhr); uhr = null;
    const x = plan.takte[i];
    if (pause || !aktiv || !Number.isFinite(x.dauer) || i >= plan.takte.length - 1) { knoepfe(); return; }
    uhr = setTimeout(() => { i++; zeige(); }, x.dauer / tempo);
    knoepfe();
  }

  function knoepfe() {
    document.body.dataset.spielt = aktiv && !pause ? 'ja' : 'nein';
    leiste.replaceChildren();
    leiste.hidden = !aktiv;
    if (!aktiv) return;
    const k = (text, id, tun, gedrueckt) => {
      const b = html('button', { type: 'button', class: 'knopf knopf-klein', 'data-dl': id, 'aria-pressed': gedrueckt === undefined ? undefined : String(gedrueckt) }, text, leiste);
      b.addEventListener('click', tun);
    };
    k(pause ? t('dl.weiter') : t('dl.pause'), 'pause', () => { pause = !pause; planen(); });
    for (const v of [1, 2, 4]) k(`${v}×`, `tempo${v}`, () => { tempo = v; planen(); }, tempo === v);
    k(t('dl.ergebnis'), 'ergebnis', () => { i = plan.takte.findIndex((x) => x.phase === 'abschluss'); zeige(); });
    k(t('dl.selbst'), 'selbst', selbst);
  }

  function start() {
    plan = takte(app.verlauf.eingabe); i = 0; pause = false; tempo = 1; aktiv = true;
    zeige();
  }

  function stoppe() { clearTimeout(uhr); uhr = null; aktiv = false; app.durchlauf = null; knoepfe(); }

  /** „Selbst weitermachen“: Stand übernehmen, ab dann wie „Selbst wuchten“. */
  function selbst() {
    const x = plan.takte[i];
    stoppe();
    rueck.selbst(x);
  }

  /** Nutzer greift ein (Zurück, Klick im Ablauf): anhalten, auf das gewählte Bild. */
  function eingriff(pos) {
    if (!aktiv) return;
    const j = plan.takte.findIndex((x) => x.bild === pos);
    if (j >= 0) i = j;
    pause = true;
    zeige();
  }

  /** „Weiter“ auf der Bühne während des Durchlaufs: angehalten zum nächsten Bild. */
  function schritt() {
    if (!aktiv) return;
    const j = plan.takte.findIndex((x) => x.bild > app.pos);
    if (j >= 0) i = j;
    pause = true;
    zeige();
  }

  return { start, stoppe, eingriff, schritt, laeuft: () => aktiv && !pause, aktiv: () => aktiv };
}
