// Phase 3: Wirkung (Pfeil verschiebt sich), je Lager ein Haken mit der Änderung.
import { t, grammText } from '../../texte/texte.js';
import '../../texte/phase3.js';
import { erzeugePfeilbild } from '../pfeilbild.js';

const LAGER = ['A', 'B'];
const masse = (l) => l.reduce((a, b) => a + b, 0);
const lagerText = (s) => t('pfeil.lager', { s: LAGER[s] });

export function wirkungBild(ctx, flaeche) {
  const { bild, zBild: z } = ctx, j = bild.ebene;
  const lauf = z.laeufe.findLast((l) => l.art === 'probelauf' && l.ebene === j), A0 = z.A0, A1 = lauf.messung.mittel;
  const g = grammText(masse(lauf.gewichte)), werte = { g, loch: lauf.loch };
  const pfeil = erzeugePfeilbild(flaeche);
  const pfeile = [0, 1].flatMap((s) => [
    { lager: s, z: A0[s], art: 'grau', text: t('p3.leg.ausgang', { s: lagerText(s) }) },
    { lager: s, z: A1[s], art: 'neu', text: t('p3.leg.neu', { s: lagerText(s), ...werte }) },
    { lager: s, von: A0[s], z: A1[s], art: 'wirkung', text: t('p3.leg.wirkung', werte) },
  ]);
  // Je Lager ein Haken (Regel 4): Änderung in % und Grad; das „?“ erklärt „deutlich genug“
  const ms = lauf.wirkung.messstellen, ok = lauf.wirkung.erfuellt;
  const werteVon = (x) => ({ p: Math.min(999, Math.round(Math.abs(x.relBetrag) * 100)), w: Math.round(x.dPhase) });
  pfeil.setze({ pfeile, hilfe: { wirkung: 'wirkung' },
    haken: ms.map((x, i) => ({ ok: x.ok, text: t('p3.haken', werteVon(x)), hilfe: i === 0 ? 'deutlich' : null })) });
  pfeil.box.dataset.ok = String(ok);
  const k = ms.reduce((b, x, i) => (Math.abs(x.relBetrag) > Math.abs(ms[b].relBetrag) ? i : b), 0);
  const setzenIdx = ctx.liste.findIndex((x) => x.phase === 'probe' && x.id === 'setzen' && x.ebene === j);
  return {
    satz: ok ? t('p3.wirkung') : t('p3.pruef.schwach', werteVon(ms[k])),
    knopf: ok ? { id: 'raus', text: t('p3.knopf.raus'), tun: ctx.weiter } : { id: 'schwerer', text: t('p3.knopf.schwerer'), tun: () => ctx.springe(setzenIdx) },
  };
}
