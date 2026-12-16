// Zurück, gelb, grün (Drehbuch Abschnitt 8), ohne DOM. Ein Verlauf merkt sich je Messgrundlage
// (Rotor, Scheiben, Drehzahl, Unwucht) die Aktionen. Die Wuchtgüte gehört nicht zur Messgrundlage:
// Sie ändert nur Grenze und Urteil, alles bleibt grün. Jede andere Änderung macht die späteren
// Schritte gelb; Zurückändern findet die alten Aktionen wieder.
import { berechne, weiter } from './sitzung.js';

/** Schlüssel der Messgrundlage. */
export const grundlage = (e) => JSON.stringify([e.konfig.scheiben.map((s) => [s.z, s.D]), e.n, e.saat, e.Gw ?? e.G, e.unwucht ?? null]);

/** Neuer Verlauf zur Eingabe {konfig, n, G, saat}. */
export const neuerVerlauf = (eingabe) => ({ eingabe: { ...eingabe, Gw: eingabe.Gw ?? eingabe.G }, spuren: {}, gelb: null });

/**
 * Eingabe ändern. Ändert sich nur G, bleibt die Grundlage. Sonst wird mit dem aktuellen G gewürfelt
 * (Gw = G); hat die neue Grundlage keine Aktionen, die alte aber schon, gilt die alte als gelb.
 */
/** Gab es zu dieser Einstellung (ohne Wuchtgüte) schon eine Spur, deren Würfel-Gw? Sonst null.
 *  So kehrt „Drehzahl zurück“ auch nach einem Wechsel der Wuchtgüte zum alten Stand zurück. */
function frueheresGw(v, e) {
  for (const [k, a] of Object.entries(v.spuren)) {
    if (!a.length) continue;
    const gw = JSON.parse(k)[3];
    if (grundlage({ ...e, Gw: gw }) === k) return gw;
  }
  return null;
}

export function aendere(v, teil) {
  const alt = v.eingabe, neu = { ...alt, ...teil };
  const nurG = Object.keys(teil).every((k) => k === 'G');
  if (!nurG) neu.Gw = teil.Gw ?? frueheresGw(v, neu) ?? neu.G;
  const kAlt = grundlage(alt), kNeu = grundlage(neu);
  if (kAlt === kNeu) return { ...v, eingabe: neu };
  const gelb = v.spuren[kNeu]?.length ? null : (v.spuren[kAlt]?.length ? { eingabe: alt, aktionen: v.spuren[kAlt] } : v.gelb);
  return { ...v, eingabe: neu, gelb };
}

/**
 * Aktionen der aktuellen Grundlage, soweit sie mit dieser Wuchtgüte gelten. Die Güte gehört nicht zur Grundlage:
 * Wird sie lockerer, kann schon ein früher Kontrolllauf das Ziel erreichen; die späteren Korrekturläufe gelten dann
 * nicht (die Spur bleibt gespeichert, die alte Güte findet sie wieder; die erste neue Aktion ersetzt sie).
 */
const gilt = new WeakMap(); // Spur -> Map(G -> Anzahl gültiger Aktionen)
function gueltig(v) {
  const A = v.spuren[grundlage(v.eingabe)] ?? [], G = v.eingabe.G;
  if (!gilt.has(A)) gilt.set(A, new Map());
  const m = gilt.get(A);
  if (!m.has(G)) {
    let n = A.length;
    for (;;) {
      try { berechne(v.eingabe, A.slice(0, n)); break; } catch (f) {
        if (String(f?.message) !== 'Aktion nicht erlaubt: fertig' || n === 0) throw f;
        n--;
      }
    }
    if (m.size > 8) m.clear();
    m.set(G, n);
  }
  return { A, n: m.get(G) };
}
export const aktionen = (v) => { const { A, n } = gueltig(v); return n === A.length ? A : A.slice(0, n); };

/** Sitzungszustand der aktuellen Eingabe (eine Kopie: Aufrufer dürfen ihn verändern). */
export const zustand = (v) => berechne(v.eingabe, aktionen(v));

/** Zustand der gelben (ungültigen) Spur oder null. */
export function gelberZustand(v) {
  if (!v.gelb) return null;
  const e = { ...v.gelb.eingabe, G: v.eingabe.G };
  try { return berechne(e, v.gelb.aktionen); } catch { return null; }
}

/** Aktion anhängen: {verlauf, zustand} oder {fehler}. Die erste Aktion einer Grundlage löst die gelbe Spur ab. */
export function handle(v, a, z = zustand(v)) {
  const n = weiter(z, a);
  if (n.fehler) return n;
  const k = grundlage(v.eingabe), g = v.gelb;
  // Zurückändern: dieselbe Aktion wie in der gelben Spur an dieser Stelle stellt die ganze Spur wieder her
  if (g && grundlage(g.eingabe) === k && g.aktionen.length > n.aktionen.length
    && JSON.stringify(g.aktionen.slice(0, n.aktionen.length)) === JSON.stringify(n.aktionen)) {
    const voll = berechne(v.eingabe, g.aktionen);
    return { verlauf: { ...v, spuren: { ...v.spuren, [k]: g.aktionen }, gelb: null }, zustand: voll };
  }
  const bleibtGelb = g && grundlage(g.eingabe) === k && n.aktionen.length < g.aktionen.length
    && JSON.stringify(g.aktionen.slice(0, n.aktionen.length - 1)) === JSON.stringify(n.aktionen.slice(0, -1)) && n.aktionen.at(-1)?.art === 'setzen';
  return { verlauf: { ...v, spuren: { ...v.spuren, [k]: n.aktionen }, gelb: bleibtGelb ? g : null }, zustand: n };
}

/** Auf einen früheren Stand zurücksetzen (die ersten anzahl Aktionen behalten); der Rest wird gelb. */
export function kuerzen(v, anzahl) {
  const k = grundlage(v.eingabe), alle = aktionen(v);
  if (anzahl >= alle.length) return v;
  return { ...v, spuren: { ...v.spuren, [k]: alle.slice(0, anzahl) }, gelb: { eingabe: v.eingabe, aktionen: alle } };
}
