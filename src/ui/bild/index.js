// Verteilt ein Bild an seinen Baustein. Bilder ohne eigenen Baustein zeigen ihren Titel (nur während des Umbaus).
import { html } from '../svg.js';
import { t } from '../../texte/texte.js';
import { bildTitel } from '../../texte/anzeige.js';

const BAUSTEINE = {};

/** Bausteine anmelden: {'phase.id': (ctx, flaeche) => {satz, knopf, klein, aufraeumen}}. */
export const melde = (liste) => Object.assign(BAUSTEINE, liste);

function platzhalter(ctx, flaeche) {
  html('p', { class: 'platzhalter' }, bildTitel(ctx.bild), flaeche);
  const naechstes = ctx.app.pos < ctx.liste.length - 1;
  return { satz: '', knopf: naechstes ? { id: 'weiter', text: t('buehne.weiter'), tun: ctx.weiter } : null };
}

/** Beim ersten Besuch eines Bildes mit Ziehen (Animation an) gleitet eine Scheibe bzw. ein Gewicht einmal kurz vor und zurück. */
function anstupsen(ctx, flaeche) {
  const id = `${ctx.bild.phase}.${ctx.bild.id}.${ctx.bild.ebene ?? ''}.${ctx.bild.korrektur ?? ''}`;
  const gesehen = (ctx.app.angestupst ??= new Set());
  if (!ctx.animation || gesehen.has(id) || ctx.durchlauf) return;
  requestAnimationFrame(() => {
    const ziel = flaeche.querySelector('.p1-rotor:not(.p1-rotor-fest) .scheibe') ?? document.querySelector('.instrument-kasten:not([hidden]) .gewicht:not(:disabled)');
    if (!ziel) return;
    gesehen.add(id);
    ziel.classList.add('anstupsen');
    ziel.addEventListener('animationend', () => ziel.classList.remove('anstupsen'), { once: true });
  });
}

export function zeichneBild(ctx, flaeche) {
  const r = (BAUSTEINE[`${ctx.bild.phase}.${ctx.bild.id}`] ?? platzhalter)(ctx, flaeche) ?? {};
  anstupsen(ctx, flaeche);
  if (ctx.aktuellerSchritt) r.klein = [...(r.klein ?? []), { id: 'aktuell', text: t('buehne.aktuell'), tun: ctx.aktuellerSchritt }];
  return r;
}
