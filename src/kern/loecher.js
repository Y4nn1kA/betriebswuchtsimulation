// Ausgleichsart „Löcher“: 12 Löcher je Scheibe, Gewichte aus dem Massenkasten, bis zu 3 je Loch.
// Austauschbarer Baustein: Eine andere Ausgleichsart (Anschweißen, Bohren) liefert dieselben
// Funktionen zerlegen, planen, summe.
import { add, sub, skal, betrag, winkel, zeiger, NULL } from './komplex.js';
import { MASCHINE, lochWinkel } from './rotor.js';

export const NAME = 'loecher';
export const STAPEL = 3;
const LZ = MASCHINE.lochzahl, TEIL = 360 / LZ;

/** Leere Belegung: 12 Löcher, je eine Liste von Gewichten (g). */
export const leer = () => Array.from({ length: LZ }, () => []);

/** Summe einer Belegung als Unwucht (g·mm) bei Lochkreisradius r. */
export const summe = (bel, r) => bel.reduce((s, g, i) => add(s, zeiger(r * g.reduce((a, b) => a + b, 0), lochWinkel(i + 1))), NULL);

/**
 * Exakte Zerlegung einer Sollunwucht (g·mm) auf die zwei Nachbarlöcher, zwischen denen ihr Winkel
 * liegt: a·e^{iθh} + b·e^{iθh+1} = U, a, b ≥ 0. Rückgabe in Gramm.
 */
export function zerlegen(U, r) {
  const B = betrag(U);
  if (B === 0) return [];
  const w = winkel(U), h = Math.floor(w / TEIL + 1e-12) % LZ, rest = w - h * TEIL;
  const phi = (TEIL * Math.PI) / 180, x = (rest * Math.PI) / 180;
  const a = (B * Math.sin(phi - x)) / Math.sin(phi), b = (B * Math.sin(x)) / Math.sin(phi);
  return [{ loch: h + 1, masse: a / r }, { loch: ((h + 1) % LZ) + 1, masse: b / r }];
}

/** Massenkasten: Reihe 1-2-5 ab wMin, bis 3 Stück des größten Gewichts mMax (g) erreichen. */
export function kasten(wMinGrenze, mMax) {
  if (!(wMinGrenze > 0 && mMax > 0)) throw new Error('Kasten: Grenzen müssen positiv sein');
  const glatt = (v) => +v.toPrecision(3);
  const e0 = Math.floor(Math.log10(wMinGrenze) + 1e-12);
  const reihe = [];
  for (let e = e0 - 1; ; e++) {
    for (const f of [1, 2, 5]) {
      const v = glatt(f * 10 ** e);
      if (v <= wMinGrenze * (1 + 1e-9)) { reihe.length = 0; reihe.push(v); continue; }
      reihe.push(v);
      if (STAPEL * v >= mMax && reihe.length > 1) return reihe;
    }
  }
}

/** Alle Mehrfachmengen von 0 bis k Gewichten aus dem Kasten, mit Summe. */
function kombinationen(kast, k) {
  const out = [[]];
  const rek = (start, akt) => {
    if (akt.length === k) return;
    for (let i = start; i < kast.length; i++) { const n = [...akt, kast[i]]; out.push(n); rek(i, n); }
  };
  rek(0, []);
  return out.map((g) => ({ g, s: g.reduce((a, b) => a + b, 0) }));
}

/** Alle Stapel aus 1 bis 3 Gewichten, aufsteigend nach Summe (absteigend sortierte Gewichte). */
// Je Kasten einmal gebildet (die Grenzsuche „Unwucht selbst festlegen“ fragt sie tausendfach); eingefroren, damit
// niemand die gemeinsame Liste verändert.
const stapelSpeicher = new Map();
export function alleStapel(kast) {
  const key = kast.join(',');
  if (!stapelSpeicher.has(key)) {
    if (stapelSpeicher.size > 64) stapelSpeicher.clear();
    stapelSpeicher.set(key, Object.freeze(kombinationen(kast, STAPEL).filter((c) => c.g.length)
      .sort((a, b) => a.s - b.s || a.g.length - b.g.length).map((c) => Object.freeze([...c.g].sort((x, y) => y - x)))));
  }
  return stapelSpeicher.get(key);
}

/** Kleinste Kombination aus ≤ 3 Gewichten mit Summe ≥ m (g), sonst die größte mögliche. */
export function stapelMindestens(m, kast) {
  const alle = kombinationen(kast, STAPEL).filter((c) => c.g.length);
  const ok = alle.filter((c) => c.s >= m - 1e-12).sort((a, b) => a.s - b.s || a.g.length - b.g.length);
  const g = ok.length ? ok[0].g : alle.sort((a, b) => b.s - a.s)[0].g;
  return [...g].sort((x, y) => y - x);
}

/**
 * Plant die Belegung einer Scheibe so, dass ihre Summe der Sollunwucht U (g·mm) möglichst nahe
 * kommt. Zuerst nur Ergänzen in den Nachbarlöchern um den fehlenden Rest; reicht das nicht
 * (Rest > erlaubt), wird die Scheibe neu belegt (umbau). Rückgabe: neue Belegung, Rest (g·mm).
 */
export function planen(U, r, kast, bestand, erlaubt) {
  const erg = suche(U, r, kast, bestand);
  if (betrag(erg.rest) <= erlaubt) return { ...erg, umbau: false };
  const neu = suche(U, r, kast, leer());
  return betrag(neu.rest) < betrag(erg.rest) ? { ...neu, umbau: true } : { ...erg, umbau: false };
}

function suche(U, r, kast, bestand) {
  const basis = summe(bestand, r), ziel = sub(U, basis);
  // Kandidaten: Nachbarpaare um den Winkel des noch fehlenden Rests (Ergänzen) und um den
  // Winkel der Sollsumme (bei leerer Scheibe dasselbe).
  const paare = [];
  for (const w of [winkel(ziel), winkel(U)]) {
    const h = Math.floor(w / TEIL + 1e-12) % LZ;
    for (const pq of [[h, (h + 1) % LZ], [(h + LZ - 1) % LZ, h], [(h + 1) % LZ, (h + 2) % LZ]])
      if (!paare.some((x) => x[0] === pq[0] && x[1] === pq[1])) paare.push(pq);
  }
  const cache = new Map();
  const komb = (frei) => { if (!cache.has(frei)) cache.set(frei, kombinationen(kast, frei)); return cache.get(frei); };
  let best = { fehler: betrag(ziel), anzahl: 0, p: null, a: [], b: [] };
  for (const [p, q] of paare) {
    const ep = zeiger(r, lochWinkel(p + 1)), eq = zeiger(r, lochWinkel(q + 1));
    const kp = komb(STAPEL - bestand[p].length), kq = komb(STAPEL - bestand[q].length);
    for (const a of kp) {
      const ra = sub(ziel, skal(ep, a.s));
      for (const b of kq) {
        const f = Math.hypot(ra.re - eq.re * b.s, ra.im - eq.im * b.s), n = a.g.length + b.g.length;
        if (f < best.fehler - 1e-12 || (Math.abs(f - best.fehler) <= 1e-12 && n < best.anzahl))
          best = { fehler: f, anzahl: n, p: [p, q], a: a.g, b: b.g };
      }
    }
  }
  const bel = bestand.map((g) => [...g]);
  if (best.p) { bel[best.p[0]].push(...best.a); bel[best.p[1]].push(...best.b); }
  bel.forEach((g) => g.sort((x, y) => y - x));
  return { belegung: bel, rest: sub(U, summe(bel, r)) };
}

