// Bilder der Phase 4 (Ausgleich) und Phase 5 (Kontrolllauf): Berechnen, Setzen; Messen und ein Bild „Ergebnis“
// (Rückmeldung 15.12. nachmittags: statt Vergleichen und Urteil).
import { melde } from './index.js';
import { berechnenBild } from './p4_berechnen.js';
import { setzenBild } from './p4_setzen.js';
import { messenBild } from './p3_messen.js';
import { ergebnisKontrolle } from './p5_ergebnis.js';

melde({
  'ausgleich.berechnen': berechnenBild,
  'ausgleich.setzen': setzenBild,
  'kontrolle.messen': (ctx, flaeche) => messenBild(ctx, flaeche, ctx.zBild.laeufe.at(-1)),
  'kontrolle.ergebnis': ergebnisKontrolle,
  'kontrolle.korrektur': setzenBild,
});
