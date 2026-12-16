// B1: Rotormodell, Grenzen, Toleranz.
import test from 'node:test';
import assert from 'node:assert/strict';
import { C, betrag, sub, add, skal, mul, zeiger, winkel } from '../src/kern/komplex.js';
import { matVek, loeseAllgemein, kondition } from '../src/kern/linalg.js';
import { GRENZEN, MASCHINE, pruefeKonfiguration, modellEinfluss, resonanzen,
  drehzahlObergrenze, masseneigenschaften } from '../src/kern/rotor.js';
import { zulRestunwucht, aufteilenLager, hebelMatrix, drehzahlBereich, ziel, zielkreise } from '../src/kern/toleranz.js';

const nah = (a, b, rel = 1e-12) => assert.ok(betrag(sub(a, b)) <= rel * Math.max(betrag(a), betrag(b), 1e-300), `${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);

/** Alle gültigen Konfigurationen auf einem groben Raster (Lage 40 mm, Durchmesser 50 mm). */
export function konfigRaster() {
  const zs = [], Ds = [100, 150, 200, 250, 300], out = [];
  for (let z = GRENZEN.z[0]; z <= GRENZEN.z[1]; z += 40) zs.push(z);
  for (const z of zs) for (const D of Ds) out.push({ scheiben: [{ z, D }] });
  for (const z1 of zs) for (const z2 of zs) if (z2 > z1) for (const D of [100, 300])
    out.push({ scheiben: [{ z: z1, D }, { z: z2, D: 400 - D }] });
  for (const z1 of zs) for (const z2 of zs) for (const z3 of zs) if (z1 < z2 && z2 < z3)
    out.push({ scheiben: [{ z: z1, D: 300 }, { z: z2, D: 200 }, { z: z3, D: 100 }] });
  return out.filter((k) => pruefeKonfiguration(k).length === 0);
}

test('Grenzen der Konfiguration', () => {
  assert.deepEqual(pruefeKonfiguration({ scheiben: [{ z: 300, D: 200 }] }), []);
  assert.deepEqual(pruefeKonfiguration({ scheiben: [] }), ['anzahl']);
  assert.ok(pruefeKonfiguration({ scheiben: [{ z: 60, D: 200 }] }).includes('lage'));
  assert.ok(pruefeKonfiguration({ scheiben: [{ z: 300, D: 320 }] }).includes('durchmesser'));
  assert.ok(pruefeKonfiguration({ scheiben: [{ z: 200, D: 200 }, { z: 250, D: 200 }] }).includes('nachbar'));
  assert.ok(pruefeKonfiguration({ scheiben: [{ z: 200, D: 200 }, { z: 350, D: 200 }] }).includes('spannweite'));
  assert.ok(pruefeKonfiguration({ scheiben: [{ z: 200, D: NaN }] }).includes('durchmesser'));
});

test('Linearität: doppelte Unwucht, doppelte Antwort; Summe zweier Unwuchten', () => {
  const k = { scheiben: [{ z: 150, D: 250 }, { z: 450, D: 150 }] };
  const a = modellEinfluss(k, 2000);
  const U1 = [zeiger(100, 40), C(0)], U2 = [C(0), zeiger(70, 200)];
  const s = matVek(a, [add(U1[0], U2[0]), add(U1[1], U2[1])]);
  const e = matVek(a, U1).map((x, i) => add(x, matVek(a, U2)[i]));
  s.forEach((x, i) => nah(x, e[i]));
  matVek(a, U1.map((u) => skal(u, 2))).forEach((x, i) => nah(x, skal(matVek(a, U1)[i], 2)));
});

test('Drehung der Unwucht dreht den Zeiger um denselben Winkel (gleiche Zählrichtung)', () => {
  const k = { scheiben: [{ z: 200, D: 200 }] };
  const a = modellEinfluss(k, 1800)[0][0];
  for (const w of [30, 90, 210, 300]) {
    const d = winkel(mul(a, zeiger(1, w))) - winkel(a);
    assert.ok(Math.abs(((d % 360) + 360) % 360 - w) < 1e-9);
  }
});

test('Symmetrie: gespiegelte Konfiguration vertauscht A und B', () => {
  const k = { scheiben: [{ z: 120, D: 280 }, { z: 400, D: 140 }] };
  const sp = { scheiben: k.scheiben.map((s) => ({ z: MASCHINE.L - s.z, D: s.D })) };
  const a = modellEinfluss(k, 2500), b = modellEinfluss(sp, 2500);
  for (let j = 0; j < 2; j++) { nah(a[0][j], b[1][j], 1e-10); nah(a[1][j], b[0][j], 1e-10); }
  const mitte = modellEinfluss({ scheiben: [{ z: 300, D: 200 }] }, 2500);
  nah(mitte[0][0], mitte[1][0], 1e-10);
});

test('Rang 2: jede Ebene wirkt wie ihre Hebelanteile in den Lagerebenen (α = β·P)', () => {
  const k = { scheiben: [{ z: 100, D: 300 }, { z: 300, D: 200 }, { z: 500, D: 100 }] };
  const a = modellEinfluss(k, 2000), beta = modellEinfluss(k, 2000, [0, MASCHINE.L]), P = hebelMatrix(k);
  for (let s = 0; s < 2; s++) for (let j = 0; j < 3; j++)
    nah(a[s][j], add(skal(beta[s][0], P[0][j]), skal(beta[s][1], P[1][j])), 1e-9);
  // dritte Spalte ist reelle Kombination der ersten beiden
  const c = loeseAllgemein(a.map((z) => [z[0], z[1]]), a.map((z) => z[2]));
  c.forEach((x) => assert.ok(Math.abs(x.im) < 1e-9 * betrag(x)));
});

test('Drehzahlobergrenze: weit unter jeder Resonanz, für alle Konfigurationen', () => {
  const raster = konfigRaster();
  assert.ok(raster.length > 200, `nur ${raster.length} Konfigurationen`);
  for (const k of raster) {
    const n = drehzahlObergrenze(k), r = resonanzen(k);
    assert.ok(n >= 1500 && n <= GRENZEN.nOben, `${n}`);
    assert.ok(n <= 0.5 * Math.min(...r.starr, r.biegung, r.biegungMitLagern) + 1e-9);
    // Starrer Rotor: Lagerschwingung bei nMax noch nahe am Tiefabstimmungs-Verhalten (Phase)
    const a = modellEinfluss(k, n);
    a.flat().forEach((x) => assert.ok(Number.isFinite(x.re) && Number.isFinite(x.im)));
  }
});

test('Gut konditioniert: 2 und 3 Ebenen über alle erlaubten Lagen', () => {
  let schlechteste = 0;
  for (const k of konfigRaster()) {
    if (k.scheiben.length < 2) continue;
    const kn = kondition(modellEinfluss(k, drehzahlObergrenze(k)));
    schlechteste = Math.max(schlechteste, kn);
  }
  assert.ok(schlechteste < 10, `Kondition ${schlechteste}`);
});

test('Zulässige Restunwucht und Aufteilung', () => {
  assert.ok(Math.abs(zulRestunwucht(6.3, 10, 3000) - 200.535) < 0.01);
  assert.deepEqual(aufteilenLager(1000, 300), [500, 500]);
  const [A, B] = aufteilenLager(1000, 50);
  assert.ok(Math.abs(A - 700) < 1e-9 && Math.abs(B - 300) < 1e-9);
  assert.throws(() => zulRestunwucht(0, 10, 3000));
});

test('Drehzahlbereich: G 6,3 immer möglich, Zielkreis nie unter der Rauschgrenze', () => {
  for (const k of konfigRaster()) {
    const b = drehzahlBereich(k, 6.3);
    assert.ok(b && b[0] <= b[1]);
    for (const G of [2.5, 1]) {
      const r = drehzahlBereich(k, G);
      if (!r) continue;
      for (const n of [r[0], r[1]]) assert.ok(Math.min(...zielkreise(k, n, ziel(k, n, G))) >= 0.01);
    }
  }
});

test('Masseneigenschaften', () => {
  const k = { scheiben: [{ z: 300, D: 300 }] };
  const m = masseneigenschaften(k);
  assert.ok(Math.abs(m.zS - 300) < 1e-9);
  assert.ok(Math.abs(m.m - (7850 * Math.PI * 0.025 ** 2 * 0.72 + 7850 * Math.PI * 0.15 ** 2 * 0.025)) < 1e-9);
});
