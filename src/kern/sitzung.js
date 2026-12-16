// Eine Wuchtsitzung als Folge von Aktionen (ohne DOM). Der Zustand entsteht immer neu aus
// Eingabe + Aktionen; gleiche Saat, gleiche Messwerte. Aktionen nach dem Drehbuch:
// messen (Ausgangsmessung) · probe {gewichte, loch} (setzen und messen, beliebig oft je Ebene) ·
// herausnehmen · setzen {belegungen} · kontrolle. Gerechnet wird je Ebene mit dem letzten Probelauf.
import { sub } from './komplex.js';
import { zufall } from './zufall.js';
import { neuerRotor, ausgangsmessung, nachProbe, probelauf, probeSicher, probeVorschlagFuer, setzen, kontrolllauf,
  korrekturSoll, ABLAUF, ursachePruefen } from './fall.js';
import { einflussMatrix, ausgleich, vorhersage } from './wuchten.js';
import { ziel, urteil, zielkreise } from './toleranz.js';
import { kastenFuer, grundNichtWaehlbar, obergrenze } from './wuerfel.js';
import { eigenerRotor } from './eigene.js';
import * as loecher from './loecher.js';

const leerAlle = (rotor) => rotor.konfig.scheiben.map(() => loecher.leer());
const kopieBel = (bel) => bel.map((b) => b.map((g) => [...g]));
const gleicheBel = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const masse = (g) => g.reduce((s, x) => s + x, 0);

/**
 * Rotor zur Eingabe. Die verdeckte Unwucht hängt nicht von der Wuchtgüte ab: gewürfelt wird mit Gw
 * (Wuchtgüte beim Würfeln); G ändert nur Ziel und Kasten. So bleibt nach einem Wechsel der Wuchtgüte
 * jede Messung gleich, nur Grenze und Urteil werden neu gerechnet. Mit e.unwucht ([{g, w}] je Scheibe)
 * ist die Unwucht selbst festgelegt statt gewürfelt.
 */
export function rotorFuer(e) {
  // Würfel-Güte bei dieser Drehzahl nicht wählbar (nur über ungewöhnliche Wege möglich): mit G würfeln statt abbrechen
  const Gw = e.Gw != null && e.Gw !== e.G && grundNichtWaehlbar(e.konfig, e.n, e.Gw) ? e.G : (e.Gw ?? e.G);
  e = { ...e, Gw };
  const basis = { konfig: e.konfig, n: e.n, G: Gw, saat: e.saat };
  const r = e.unwucht ? eigenerRotor({ ...basis, unwucht: e.unwucht }) : neuerRotor(basis);
  if ((e.Gw ?? e.G) === e.G) return r;
  const zw = ziel(e.konfig, e.n, e.G);
  // Kasten passend zur neuen Güte, aber alle Gewichte des alten bleiben drin: Ein schon gestecktes Probe- oder
  // Ausgleichsgewicht muss nach einem Wechsel nur der Wuchtgüte gültig bleiben (beides sind 1-2-5-Reihen).
  const kasten = [...new Set([...r.kasten, ...kastenFuer(e.konfig, zw, r.alphaModell, obergrenze(e.G))])].sort((a, b) => a - b);
  return { ...r, G: e.G, ziel: zw, kasten };
}

/** Fehlertext (Schlüssel) oder null, wenn die Aktion im aktuellen Zustand erlaubt ist. */
export function pruefeAktion(z, a) {
  if (z.schritt === 'abschluss') return 'fertig';
  const art = a?.art;
  switch (z.schritt) {
    case 'messen': return art === 'messen' ? null : 'falscher schritt';
    case 'probe': {
      if (art === 'herausnehmen') return z.probeGueltig ? null : 'zu schwach';
      if (art !== 'probe') return 'falscher schritt';
      if (!Number.isInteger(a.loch) || a.loch < 1 || a.loch > 12) return 'loch';
      if (!Array.isArray(a.gewichte) || !a.gewichte.length || a.gewichte.length > loecher.STAPEL) return 'gewichte';
      if (!a.gewichte.every((g) => z.rotor.kasten.includes(g))) return 'gewichte';
      if (!probeSicher(z.rotor, z.A0, z.ebene, a.gewichte)) return 'gefaehrlich';
      return null;
    }
    case 'setzen': {
      if (art === 'setzen') {
        const ok = Array.isArray(a.belegungen) && a.belegungen.length === z.rotor.konfig.scheiben.length
          && a.belegungen.every((b) => b.length === 12 && b.every((g) => g.length <= loecher.STAPEL && g.every((x) => x > 0)));
        return ok ? null : 'gewichte';
      }
      if (art === 'kontrolle') return gleicheBel(z.belegungNeu, z.belegung) ? 'keine aenderung' : null;
      return 'falscher schritt';
    }
    default: return 'falscher schritt';
  }
}

function anwenden(z, a) {
  const f = pruefeAktion(z, a);
  if (f) throw new Error(`Aktion nicht erlaubt: ${f}`);
  const r = z.rotor;
  switch (a.art) {
    case 'messen': {
      const l = ausgangsmessung(r, z.rng); l.nummer = 0;
      z.laeufe.push(l); z.A0 = l.messung.mittel;
      if (l.ausgang === 'wuchten') { z.schritt = 'probe'; z.ebene = 0; } else { z.schritt = 'abschluss'; z.ergebnis = l.ausgang === 'ruhig' ? 'laeuft ruhig' : 'nicht wuchten'; }
      break;
    }
    case 'probe': {
      const l = probelauf(r, z.A0, z.ebene, a.gewichte, a.loch, z.rng);
      Object.assign(l, { nummer: z.laeufe.length, gewichte: [...a.gewichte], loch: a.loch });
      z.laeufe.push(l); z.probeGueltig = l.wirkung.erfuellt;
      break;
    }
    case 'herausnehmen': {
      const l = z.laeufe.findLast((x) => x.art === 'probelauf' && x.ebene === z.ebene);
      l.entfernt = true; l.zaehlt = true;
      z.spalten.push(l.spalte); z.ebene++; z.probeGueltig = false;
      if (z.ebene < r.konfig.scheiben.length) break;
      z.alpha = einflussMatrix(z.spalten);
      z.nachProbe = nachProbe(r, z.alpha, z.A0);
      if (z.nachProbe.schonImZiel) { z.schritt = 'abschluss'; z.ergebnis = 'schon im ziel'; break; }
      z.loesung = ausgleich(z.alpha, z.A0, r.konfig);
      z.soll = z.loesung.U; z.aref = z.A0;
      z.belegung = leerAlle(r); z.belegungNeu = leerAlle(r); z.schritt = 'setzen';
      break;
    }
    case 'setzen': z.belegungNeu = kopieBel(a.belegungen); break;
    case 'kontrolle': {
      const art = z.korrekturen === 0 ? 'kontrolllauf' : 'korrekturlauf';
      const l = kontrolllauf(r, z.alpha, z.aref, z.belegung, z.belegungNeu, z.rng, art);
      Object.assign(l, { nummer: z.laeufe.length, soll: z.soll, korrektur: z.korrekturen, aref: z.aref });
      z.laeufe.push(l);
      if (l.urteil.erreicht) { z.schritt = 'abschluss'; z.ergebnis = 'ziel erreicht'; break; }
      const v = Math.max(...l.urteil.verhaeltnis);
      if (ursachePruefen(l, z.aref, v, z.vorher)) { z.schritt = 'abschluss'; z.ergebnis = 'ursache pruefen'; break; }
      if (z.korrekturen >= ABLAUF.korrekturMax) { z.schritt = 'abschluss'; z.ergebnis = 'zu viele laeufe'; break; }
      z.vorher = v; z.belegung = kopieBel(z.belegungNeu); z.aref = l.messung.mittel;
      z.soll = korrekturSoll(r, z.alpha, z.aref, z.belegung); z.korrekturen++;
      break;
    }
    default: break;
  }
  z.aktionen.push(a);
}

/** Zustand aus Eingabe {konfig, n, G, Gw?, saat} und Aktionen. Wirft bei unerlaubter Aktion. */
export function berechne(eingabe, aktionen = []) {
  const rotor = rotorFuer(eingabe);
  const z = { eingabe, rotor, rng: zufall(eingabe.saat + 1), laeufe: [], schritt: 'messen', ebene: 0, A0: null,
    spalten: [], probeGueltig: false, alpha: null, nachProbe: null, loesung: null, soll: null, aref: null,
    belegung: leerAlle(rotor), belegungNeu: leerAlle(rotor), vorher: Infinity, korrekturen: 0, ergebnis: null, aktionen: [] };
  for (const a of aktionen) anwenden(z, a);
  return z;
}

/** Eine Aktion anhängen: neuer Zustand oder {fehler}. Aufeinanderfolgendes Setzen zählt als ein Schritt. */
export function weiter(z, a) {
  const f = pruefeAktion(z, a);
  if (f) return { fehler: f };
  const vorher = a.art === 'setzen' && z.aktionen.at(-1)?.art === 'setzen' ? z.aktionen.slice(0, -1) : z.aktionen;
  return berechne(z.eingabe, [...vorher, a]);
}

/** Was die Musterlösung als Nächstes tun würde. */
export function musterzug(z) {
  switch (z.schritt) {
    case 'messen': return { art: 'messen' };
    case 'probe': {
      if (z.probeGueltig) return { art: 'herausnehmen' };
      const v = probeVorschlagFuer(z.rotor, z.A0, z.ebene);
      if (!v) return null;
      const rng = zufall(z.eingabe.saat * 7919 + z.aktionen.length);
      const versuche = z.laeufe.filter((l) => l.art === 'probelauf' && l.ebene === z.ebene).length;
      const stapel = loecher.alleStapel(z.rotor.kasten).filter((s) => masse(s) >= masse(v) * 1.6 ** versuche - 1e-12);
      const g = stapel.find((s) => probeSicher(z.rotor, z.A0, z.ebene, s));
      return g ? { art: 'probe', gewichte: [...g], loch: 1 + Math.floor(rng.gleich() * 12) } : null;
    }
    case 'setzen': {
      if (!gleicheBel(z.belegungNeu, z.belegung)) return { art: 'kontrolle' };
      return { art: 'setzen', belegungen: setzen(z.rotor, z.soll, z.belegung).belegungen };
    }
    default: return null;
  }
}

/** Geplante Belegung für den aktuellen Ausgleich oder Korrekturlauf (Vorschlag setzen). */
export const geplanteBelegung = (z) => (z.schritt === 'setzen' ? setzen(z.rotor, z.soll, z.belegung).belegungen : null);

/** Vorhersage und vorhergesagtes Urteil für eine Belegung (Standard: die gesteckte), live beim Setzen. */
export function vorhersageFuer(z, bel = z.belegungNeu) {
  if (z.schritt !== 'setzen') return null;
  const d = bel.map((b, j) => sub(loecher.summe(b, z.rotor.radien[j]), loecher.summe(z.belegung[j], z.rotor.radien[j])));
  const A = vorhersage(z.aref, z.alpha, d);
  return { zeiger: A, urteil: urteil(z.alpha, A, z.rotor.konfig, z.rotor.ziel), zielkreise: zielkreise(z.rotor.konfig, z.rotor.n, z.rotor.ziel, z.alpha) };
}

/** Gewicht g in Loch (1 bis 12) der Belegung einer Scheibe stapeln; null, wenn schon 3 Gewichte dort. */
export function stapeln(bel, loch, g) {
  if (bel[loch - 1].length >= loecher.STAPEL) return null;
  const neu = bel.map((x) => [...x]); neu[loch - 1] = [...neu[loch - 1], g].sort((a, b) => b - a);
  return neu;
}

/** Oberstes (leichtestes) Gewicht aus einem Loch nehmen: {bel, g} oder null. */
export function abnehmen(bel, loch) {
  const stapel = bel[loch - 1];
  if (!stapel.length) return null;
  const neu = bel.map((x) => [...x]), g = neu[loch - 1].pop();
  return { bel: neu, g };
}

/** Musterlösung zur selben Eingabe: alle Musterzüge bis zum Abschluss. */
export function musterSitzung(eingabe) {
  let z = berechne(eingabe);
  for (let i = 0; i < 80 && z.schritt !== 'abschluss'; i++) {
    const a = musterzug(z);
    if (!a) break;
    z = weiter(z, a);
  }
  return z;
}
