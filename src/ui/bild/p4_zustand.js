// Gemeinsame Hilfen der Phasen 4 und 5.
import { berechne } from '../../kern/sitzung.js';
import { betrag, winkel } from '../../kern/komplex.js';
import { zahlText } from '../../texte/texte.js';

/** Zustand unmittelbar vor dem Kontrolllauf Nr. bild.korrektur (0 = erster): Schritt „setzen“ mit letzter Belegung. */
export function setzZustand(ctx) {
  const A = ctx.z.aktionen, k = ctx.bild.korrektur ?? 0;
  let n = 0, idx = A.length;
  for (let i = 0; i < A.length; i++) if (A[i].art === 'kontrolle') { if (n === k) { idx = i; break; } n++; }
  return idx === A.length && ctx.z.schritt === 'setzen' ? ctx.z : berechne(ctx.z.eingabe, A.slice(0, idx));
}

/** Gezählte Probeläufe, je Ebene einer. */
export const proben = (z) => z.laeufe.filter((l) => l.art === 'probelauf' && l.zaehlt);

/** „Betrag bei Winkel°“ als Text. */
export const polarText = (c, stellen = 0) => ({ b: zahlText(betrag(c), stellen), w: zahlText(winkel(c), 0) });

/** Entwurf der Bühne (überlebt das Neuzeichnen, wird bei Navigation null). */
export const entwurf = (ctx) => (ctx.app.entwurf ??= {});
