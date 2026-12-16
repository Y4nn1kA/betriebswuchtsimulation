// „Durchlauf ansehen“: Fall „Lüfter“ auf den Bildern des Drehbuchs (ohne DOM). Jeder Takt ist ein
// Bild der Bilderliste mit der Zahl der Aktionen der Musterlösung, die dann gelten, und seiner
// Haltezeit bei Tempo 1× (Drehbuch Abschnitt 7).
import { musterSitzung } from './sitzung.js';
import { bilder } from './bilder.js';

// Laufrad Ø 250 mm in der Mitte, 1500 1/min, G 6,3. Saat 13: Ausgangsmessung 1,94 mm/s (eingeschränkt),
// Probemasse 100 g, Ausgleich 90 g und 45 g in zwei Nachbarlöchern, Ziel nach dem ersten Kontrolllauf.
export const DURCHLAUF_KONFIG = Object.freeze({ scheiben: [{ z: 300, D: 250 }] });
export const DURCHLAUF_G = 6.3, DURCHLAUF_N = 1500, DURCHLAUF_SAAT = 13;

export const durchlaufEingabe = () => ({ konfig: DURCHLAUF_KONFIG, n: DURCHLAUF_N, G: DURCHLAUF_G, saat: DURCHLAUF_SAAT });

/** Haltezeiten (s) je Phase in Bildfolge; das letzte Bild hält bis zum Ende. */
const HALT = {
  einrichten: [8], ausgang: [5, 8, 6, 8, 9, 14, 7], probe: [8, 4, 10, 5], ausgleich: [20, 20],
  kontrolle: [4, 18], abschluss: [Infinity],
};

/** Takte: [{bild (Index in liste), k (Aktionen der Musterlösung), dauer (ms)}] und die Musterlösung. */
export function takte(eingabe = durchlaufEingabe()) {
  const muster = musterSitzung(eingabe), { liste } = bilder(muster, 'durchlauf');
  const zaehler = {};
  const t = liste.map((x, i) => {
    const nr = (zaehler[x.phase] = (zaehler[x.phase] ?? -1) + 1);
    const k = Math.min(x.braucht, muster.aktionen.length);
    return { bild: i, phase: x.phase, id: x.id, k, dauer: (HALT[x.phase][nr] ?? 6) * 1000 };
  });
  return { takte: t, muster };
}

/** Dauer bis zum letzten Bild (ms). */
export const gesamtDauer = (t) => t.filter((x) => Number.isFinite(x.dauer)).reduce((s, x) => s + x.dauer, 0);
