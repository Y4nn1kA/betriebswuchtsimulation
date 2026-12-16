// Bilder der Phase 3 (Probelauf): Setzen, Messen, Wirkung, Herausnehmen (Drehbuch Abschnitt 5; „Was steckt drin?“
// geht nach Rückmeldung 15.12. nachmittags in „Ausgleich berechnen“ auf).
import { melde } from './index.js';
import { t, EBENEN, grammText } from '../../texte/texte.js';
import '../../texte/phase3.js';
import { leer } from '../../kern/loecher.js';
import { probeSicher, probeVorschlagFuer } from '../../kern/fall.js';
import { erzeugeWerkbank } from './werkbank.js';
import { messenBild } from './p3_messen.js';
import { wirkungBild } from './p3_wirkung.js';
import { ebenenKopf } from './ebenen.js';
import '../../texte/leisten.js';

/** Kopf „Ebene I“ im Probelauf: erledigt sind die Ebenen davor; springen zum Setzen einer schon erreichten Ebene. */
function kopf(ctx, flaeche) {
  const j = ctx.bild.ebene, konfig = ctx.zBild.rotor.konfig;
  const ziel = (i) => ctx.liste.findIndex((x) => x.phase === 'probe' && x.id === 'setzen' && x.ebene === i);
  ebenenKopf(flaeche, { konfig, j, erledigt: konfig.scheiben.map((_, i) => i < j), waehle: (i) => ctx.springe(ziel(i)), gesperrt: (i) => i > j });
}

const letzterProbelauf = (z, ebene) => z.laeufe.findLast((l) => l.art === 'probelauf' && l.ebene === ebene);
const alleLeer = (z) => z.rotor.konfig.scheiben.map(() => leer());

/** Entwurf der Ebene: Belegungen aller Scheiben (links gezeigt), Gewicht aus dem letzten Probelauf steckt noch. */
function entwurfFuer(ctx, mitGewicht) {
  const { app, bild, z } = ctx;
  if (app.entwurf?.belegungen) return app.entwurf;
  const bel = alleLeer(z), l = letzterProbelauf(z, bild.ebene);
  if (mitGewicht && l) bel[bild.ebene][l.loch - 1] = [...l.gewichte];
  app.entwurf = { belegungen: bel, gewaehlt: null, fokus: null };
  return app.entwurf;
}

function setzen(ctx, flaeche) {
  const { bild, zBild: z } = ctx, j = bild.ebene, e = entwurfFuer(ctx, true);
  kopf(ctx, flaeche);
  const vorschlag = probeVorschlagFuer(z.rotor, z.A0, j);
  const bel = e.belegungen[j], voll = bel.flat().length > 0;
  const werk = erzeugeWerkbank(flaeche, {
    scheibe: z.rotor.konfig.scheiben[j], ebene: j, bel, kasten: z.rotor.kasten, vorschlag: vorschlag ?? [], einLoch: true, zust: e,
    pruefe: (neu) => (probeSicher(z.rotor, z.A0, j, neu.flat()) ? null : 'p3.zuSchwer'),
    aenderung(neu) { e.belegungen[j] = neu; ctx.zeichne(); },
    neuzeichnen: ctx.zeichne,
  });
  const m = z.rotor.konfig.scheiben.length, klein = [];
  if (vorschlag) klein.push({ id: 'vorschlag', text: t('p3.vorschlagSetzen'), tun() {
    const neu = leer(); neu[Math.floor(Math.random() * 12)] = [...vorschlag]; e.belegungen[j] = neu; ctx.zeichne();
  } });
  return {
    punkte: [...(vorschlag ? [t('p3.punkt.masse', { g: grammText(vorschlag.reduce((a, b) => a + b, 0)) })] : []), t('p3.punkt.loch')], klein,
    knopf: { id: 'anfahren', text: t('p3.anfahren'), aktiv: voll, tun() {
      const h = bel.findIndex((l) => l.length);
      const f = ctx.aktion({ art: 'probe', gewichte: [...bel[h]], loch: h + 1 });
      if (f === 'gefaehrlich') werk.meldung('p3.zuSchwer');
    } },
  };
}

function herausnehmen(ctx, flaeche) {
  const { bild, zBild: z } = ctx, j = bild.ebene;
  const schonRaus = ctx.z.aktionen[bild.braucht]?.art === 'herausnehmen';
  const e = entwurfFuer(ctx, !schonRaus);
  kopf(ctx, flaeche);
  const bel = e.belegungen[j], leerScheibe = !bel.flat().length;
  const werk = erzeugeWerkbank(flaeche, {
    scheibe: z.rotor.konfig.scheiben[j], ebene: j, bel, kasten: null, einLoch: true, zust: e,
    aenderung(neu) { e.belegungen[j] = neu; ctx.zeichne(); }, neuzeichnen: ctx.zeichne,
  });
  const klein = [{ id: 'raus', text: t('p3.raus.klein'), aktiv: !leerScheibe, tun() { e.belegungen[j] = leer(); ctx.zeichne(); } }];
  const gueltig = z.probeGueltig || schonRaus;
  if (!gueltig) {
    const s = ctx.liste.findIndex((x) => x.phase === 'probe' && x.id === 'setzen' && x.ebene === j);
    klein.push({ id: 'schwerer', text: t('p3.knopf.schwerer'), tun: () => ctx.springe(s) });
  }
  return {
    satz: t('p3.raus.satz'), klein,
    knopf: { id: 'weiter', text: j < z.rotor.konfig.scheiben.length - 1 ? t('weiter.ebene', { e: EBENEN[j + 1] }) : t('buehne.weiter'), aktiv: leerScheibe && gueltig, tun() {
      if (schonRaus) return ctx.weiter();
      if (ctx.aktion({ art: 'herausnehmen' })) werk.meldung('p3.zuSchwer');
    } },
  };
}

melde({
  'probe.setzen': setzen,
  'probe.messen': (ctx, flaeche) => messenBild(ctx, flaeche, letzterProbelauf(ctx.zBild, ctx.bild.ebene)),
  'probe.wirkung': wirkungBild,
  'probe.herausnehmen': herausnehmen,
});
