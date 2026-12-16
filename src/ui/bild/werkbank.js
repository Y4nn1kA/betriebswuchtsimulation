// Werkbank: Scheibe groß plus Gewichtekasten. Gewichte ziehen oder antippen, stapeln (bis 3 je Loch),
// umstecken, herausziehen; für die Tastatur: Gewicht wählen (Enter), Loch wählen (Enter).
// Zustand liegt beim Aufrufer (Entwurf), die Werkbank zeichnet nur und meldet Änderungen.
import { html } from '../svg.js';
import { t, grammText, EBENEN } from '../../texte/texte.js';
import '../../texte/phase3.js';
import { erzeugeVorderansicht } from '../scheibenbild.js';
import { erzeugeMassenkasten } from '../massenkasten.js';
import { starteZiehen } from '../ziehen.js';
import { hilfeFuer } from '../hilfe.js';
import { stapeln, abnehmen } from '../../kern/sitzung.js';
import { STAPEL, leer } from '../../kern/loecher.js';

const masse = (l) => l.reduce((a, b) => a + b, 0);

/** Belegung nach dem Legen von g in Loch h. einLoch: ein Probegewicht, alles sitzt in einem Loch. Null, wenn es nicht passt. */
function legen(bel, g, h, einLoch) {
  if (!einLoch) return stapeln(bel, h, g);
  const neu = leer(), alle = [...bel.flat(), g].sort((a, b) => b - a);
  if (alle.length > STAPEL) return null;
  neu[h - 1] = alle;
  return neu;
}

/** Belegung nach dem Umstecken aus Loch von nach Loch h: ein Gewicht (einLoch: der ganze Stapel). */
function umstecken(bel, von, h, einLoch) {
  if (einLoch) { const neu = leer(); neu[h - 1] = [...bel[von - 1]]; return neu; }
  const ab = abnehmen(bel, von);
  return ab ? stapeln(ab.bel, h, ab.g) : null;
}

const herausnehmen = (bel, von, einLoch) => (einLoch ? leer() : abnehmen(bel, von)?.bel ?? null);

/**
 * o: {scheibe {z, D}, ebene (0 bis 2), bel (12 Listen dieser Scheibe), kasten (g) | null, vorschlag (g), einLoch,
 *   zust {gewaehlt, fokus} (überlebt das Neuzeichnen), leuchten [Loch], soll [{loch, g}] (nur Daten für Tests),
 *   sollPfeil {winkel, teile} (blass auf der Scheibe),
 *   pruefe(bel) → Textschlüssel | null, aenderung(bel), neuzeichnen(), vorschau(bel | null)}.
 * Rückgabe {wurzel, bild, meldung(text)}.
 */
export function erzeugeWerkbank(parent, o) {
  const wurzel = html('div', { class: 'werk', 'data-belegung': JSON.stringify(o.bel), 'data-soll': JSON.stringify(o.soll ?? []) }, '', parent);
  const scheibeOrt = html('div', { class: 'werk-scheibe' }, '', wurzel), seite = html('div', { class: 'werk-seite' }, '', wurzel);
  const meldungP = html('p', { class: 'werk-meldung', role: 'status' }, '', wurzel);
  const meldung = (text) => { meldungP.textContent = text ? t(text) : ''; };
  const ein = !!o.einLoch, zust = o.zust;
  let letzteVorschau = null;

  const hebe = (h) => bild.svg.querySelectorAll('.loch').forEach((l) => {
    const nr = Number(l.dataset.loch);
    l.classList.toggle('ziel', nr === h);
    l.classList.toggle('leuchtet', (o.leuchten ?? []).includes(nr));
  });
  function anwenden(neu) {
    if (!neu) return meldung('werk.voll');
    const f = o.pruefe?.(neu);
    if (f) return meldung(f);
    meldung('');
    o.aenderung(neu);
  }
  function vorschau(h, bel) {
    hebe(h);
    if (!o.vorschau || h === letzteVorschau) return;
    letzteVorschau = h;
    o.vorschau(bel);
  }
  const lochBei = (x, y) => (x === null ? null : bild.lochBei(x, y));
  const waehlen = (g) => { zust.gewaehlt = zust.gewaehlt === g ? null : g; zust.fokus = { kasten: g }; o.neuzeichnen(); };
  const lochWahl = (h) => {
    zust.fokus = { loch: h };
    if (zust.gewaehlt) anwenden(legen(o.bel, zust.gewaehlt, h, ein));
    else if (o.bel[h - 1].length) anwenden(herausnehmen(o.bel, h, ein));
  };

  const bild = erzeugeVorderansicht(scheibeOrt, {
    loch: lochWahl,
    greifen(evt, von) {
      const text = `${grammText(masse(ein ? o.bel[von - 1] : [o.bel[von - 1].at(-1)]))} g`;
      letzteVorschau = undefined;
      starteZiehen(evt, text, {
        ueber(x, y) { const h = lochBei(x, y); vorschau(h, h === von ? null : h === null ? herausnehmen(o.bel, von, ein) : umstecken(o.bel, von, h, ein)); },
        ablegen(x, y) {
          const h = lochBei(x, y);
          vorschau(null, null);
          if (h === von) return;
          anwenden(h === null ? herausnehmen(o.bel, von, ein) : umstecken(o.bel, von, h, ein));
        },
        klick() { zust.gewaehlt ? lochWahl(von) : anwenden(herausnehmen(o.bel, von, ein)); },
      });
    },
  });
  bild.aktualisiere(o.scheibe, EBENEN[o.ebene], { belegung: o.bel, bedienbar: true, soll: o.sollPfeil ?? null });
  hebe(null);
  bild.svg.setAttribute('aria-label', t('werk.scheibe', { e: EBENEN[o.ebene] }));

  if (o.kasten) {
    if (o.vorschlag?.length) {
      const vp = html('p', { class: 'werk-vorschlag', 'data-vorschlag': masse(o.vorschlag) }, t('werk.vorschlag', { g: grammText(masse(o.vorschlag)) }), seite);
      hilfeFuer(vp, 'vorschlag', seite);
    }
    const kasten = erzeugeMassenkasten(seite, {
      ziehen(e, g) {
        letzteVorschau = undefined;
        starteZiehen(e, `${grammText(g)} g`, {
          ueber(x, y) { const h = lochBei(x, y); vorschau(h, h === null ? null : legen(o.bel, g, h, ein)); },
          ablegen(x, y) { const h = lochBei(x, y); vorschau(null, null); if (h !== null) anwenden(legen(o.bel, g, h, ein)); },
          klick: () => waehlen(g),
        });
      },
      waehlen,
    });
    kasten.aktualisiere(o.kasten, o.vorschlag ?? [], zust.gewaehlt, true);
    kasten.box.querySelector('.instrument-titel').textContent = t('werk.kasten');
  }
  if (zust.fokus) {
    const f = zust.fokus;
    wurzel.querySelector(f.kasten !== undefined ? `.gewicht[data-g="${f.kasten}"]` : `.loch[data-loch="${f.loch}"]`)?.focus();
    zust.fokus = null;
  }
  return { wurzel, bild, meldung };
}
