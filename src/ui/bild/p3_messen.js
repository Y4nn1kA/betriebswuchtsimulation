// „Messen (kurz)“ für Probelauf und Kontrolllauf: Signal baut sich auf, dann Haken, dann geht es weiter.
import { html } from '../svg.js';
import { t } from '../../texte/texte.js';
import '../../texte/phase3.js';
import { erzeugeZeitsignal } from '../zeitsignal.js';
import { animiere, stoppe } from '../animation.js';
import { laufHaken } from '../../kern/bereich.js';

/** Zeichnet das Messbild des Laufs; bei Animation geht es nach 1 s von selbst weiter (nur auf dem neuesten Schritt). */
export function messenBild(ctx, flaeche, lauf) {
  const sig = erzeugeZeitsignal(flaeche);
  sig.setze(lauf.messung.roh);
  // Haken nur im Probelauf; Kontroll- und Korrekturlauf zeigen keine (SPEC „Festlegungen aus Phase B“)
  const h = laufHaken(lauf);
  const teile = h ? [[h.imTakt, 'p3.imTakt'], [h.wiederholbar, 'p3.wiederholbar']].filter(([ok]) => ok !== null) : [];
  const haken = html('p', { class: 'p3-haken', 'aria-live': 'polite' }, '', flaeche);
  haken.textContent = teile.map(([ok, text]) => `${ok ? '✓' : '✗'} ${t(text)}`).join(' · ');
  haken.dataset.ok = String(teile.every(([ok]) => ok));
  if (!teile.length) haken.hidden = true;
  let timer = null;
  const fertig = () => { if (!ctx.aktuellerSchritt) timer = setTimeout(() => ctx.weiter(), 400); };
  if (ctx.animation) {
    haken.style.visibility = 'hidden';
    animiere(600, (f) => { sig.zeichne(f); if (f >= 1) haken.style.visibility = 'visible'; }, fertig);
  }
  return {
    satz: '', knopf: { id: 'weiter', text: t('buehne.weiter'), tun: ctx.weiter },
    aufraeumen() { clearTimeout(timer); stoppe(); },
  };
}
