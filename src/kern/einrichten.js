// Einrichten des Rotors: nur erlaubte Lagen und Durchmesser rasten ein (ohne DOM).
// Die Scheiben bleiben nach der Lage sortiert (Ebene I links an Lager A, dann II, III).
import { GRENZEN, MASCHINE, pruefeKonfiguration } from './rotor.js';

export const START = Object.freeze({ scheiben: [{ z: 300, D: 200 }] });
const NEU_D = 200;

const kopie = (k) => ({ scheiben: k.scheiben.map((s) => ({ ...s })) });
const gueltig = (k) => pruefeKonfiguration(k).length === 0;

/** Durchmesser auf das 10-mm-Raster und in die Grenzen. */
export function rasteDurchmesser(D) {
  const [a, b] = GRENZEN.D, s = GRENZEN.DSchritt;
  return Math.min(b, Math.max(a, Math.round(D / s) * s));
}

/** Alle erlaubten Lagen für Scheibe i, die anderen bleiben, Reihenfolge bleibt erhalten. */
export function erlaubteLagen(k, i) {
  const s = k.scheiben, ab = GRENZEN.abstandNachbar;
  const lo = i > 0 ? s[i - 1].z + ab : GRENZEN.z[0];
  const hi = i < s.length - 1 ? s[i + 1].z - ab : GRENZEN.z[1];
  const out = [];
  for (let z = GRENZEN.z[0]; z <= GRENZEN.z[1]; z += GRENZEN.zSchritt) {
    if (z < lo || z > hi) continue;
    const t = kopie(k); t.scheiben[i].z = z;
    if (gueltig(t)) out.push(z);
  }
  return out;
}

/** Scheibe i an die erlaubte Lage, die dem Wunsch am nächsten liegt (bei Gleichstand die kleinere). */
export function rasteLage(k, i, zWunsch) {
  const lagen = erlaubteLagen(k, i);
  if (!lagen.length) return k;
  let best = lagen[0];
  for (const z of lagen) if (Math.abs(z - zWunsch) < Math.abs(best - zWunsch)) best = z;
  const t = kopie(k); t.scheiben[i].z = best;
  return t;
}

export function setzeDurchmesser(k, i, D) {
  const t = kopie(k); t.scheiben[i].D = rasteDurchmesser(D);
  return t;
}

/** Neue Scheibe an der freiesten erlaubten Stelle. Liefert {konfig, index} oder null bei 3 Scheiben. */
export function hinzufuegen(k) {
  if (k.scheiben.length >= GRENZEN.anzahl[1]) return null;
  let best = null;
  for (let z = GRENZEN.z[0]; z <= GRENZEN.z[1]; z += GRENZEN.zSchritt) {
    const t = kopie(k); t.scheiben.push({ z, D: NEU_D }); t.scheiben.sort((a, b) => a.z - b.z);
    if (!gueltig(t)) continue;
    const abstand = Math.min(z, MASCHINE.L - z, ...k.scheiben.map((s) => Math.abs(s.z - z)));
    if (!best || abstand > best.abstand) best = { konfig: t, index: t.scheiben.findIndex((s) => s.z === z), abstand };
  }
  return best && { konfig: best.konfig, index: best.index };
}

/** Scheibe i entfernen; ist der Rest ungültig, rückt die äußere Scheibe an die nächste erlaubte Lage. */
export function entfernen(k, i) {
  if (k.scheiben.length <= GRENZEN.anzahl[0]) return null;
  let t = kopie(k); t.scheiben.splice(i, 1);
  for (const j of [t.scheiben.length - 1, 0]) if (!gueltig(t)) t = rasteLage(t, j, t.scheiben[j].z);
  return gueltig(t) ? t : null;
}
