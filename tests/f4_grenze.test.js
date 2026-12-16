// F4: Grenze „Unwucht selbst festlegen“. Eigenschaftstest über 2000 zufällige Kombinationen (Konfiguration, Drehzahl,
// Wuchtgüte, Winkel, übrige Scheiben): die angezeigte Grenze wird angenommen, jeder Wert im Bereich auch, Grenze + 0,1 g nicht.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GRENZEN, pruefeKonfiguration } from '../src/kern/rotor.js';
import { drehzahlSkala } from '../src/kern/wuerfel.js';
import { zufall } from '../src/kern/zufall.js';
import { grammBereich, grammGrenzen, grundUnwucht } from '../src/kern/eigene.js';

const raster = (lo, hi, s, r) => lo + s * Math.floor(r.gleich() * ((hi - lo) / s + 1));
function konfig(r) {
  const c = 1 + Math.floor(r.gleich() * 3);
  for (;;) {
    const k = { scheiben: Array.from({ length: c }, () => ({ z: raster(...GRENZEN.z, GRENZEN.zSchritt, r), D: raster(...GRENZEN.D, GRENZEN.DSchritt, r) })) };
    k.scheiben.sort((a, b) => a.z - b.z);
    if (!pruefeKonfiguration(k).length) return k;
  }
}

test('F4: Grenze je Kombination erreichbar und eingehalten (2000 Kombinationen)', () => {
  const r = zufall(4242);
  let n0 = 0, geprueft = 0, ab0 = 0;
  const gruende = {};
  while (geprueft < 2000) {
    n0++;
    const G = [6.3, 2.5, 1, Math.round(r.zwischen(10, 160)) / 10][Math.floor(r.gleich() * 4)];
    const k = konfig(r), ok = drehzahlSkala(k, G).filter((x) => x.art === 'ok').map((x) => x.n);
    if (!ok.length) continue;
    const n = ok[Math.floor(r.gleich() * ok.length)], gmax = grammGrenzen(k, n, G);
    // Ausgangslage wie in der Oberfläche: immer erlaubt (sonst kleiner, wie beim Einrasten)
    let liste = k.scheiben.map((_, i) => ({ g: Math.round(gmax[i] * r.gleich() ** 3 * 10) / 10, w: Math.floor(r.zwischen(0, 360)) }));
    for (let i = 0; i < 40 && grundUnwucht(k, n, G, liste); i++) liste = liste.map((u) => ({ ...u, g: Math.floor(u.g * 7) / 10 }));
    const j = Math.floor(r.gleich() * k.scheiben.length);
    const b = grammBereich(k, n, G, liste, j);
    const mit = (x) => liste.map((u, i) => (i === j ? { ...u, g: x } : u)), r1 = (x) => Math.round(x * 10) / 10;
    assert.ok(b && Number.isFinite(b.bis) && b.von <= liste[j].g && liste[j].g <= b.bis, `aktueller Wert im Bereich: ${JSON.stringify({ b, liste, j })}`);
    assert.equal(grundUnwucht(k, n, G, mit(b.bis)), null, `Grenze ${b.bis} g abgewiesen: ${JSON.stringify({ k, n, G, liste, j })}`);
    assert.equal(grundUnwucht(k, n, G, mit(b.von)), null, `Untergrenze ${b.von} g abgewiesen`);
    for (let i = 0; i < 5; i++) {
      const x = r1(b.von + Math.floor(r.gleich() * (b.bis - b.von) * 10) / 10);
      assert.equal(grundUnwucht(k, n, G, mit(x)), null, `${x} g im Bereich ${b.von} bis ${b.bis} g abgewiesen`);
    }
    assert.notEqual(grundUnwucht(k, n, G, mit(r1(b.bis + 0.1))), null, `Grenze + 0,1 g angenommen (${b.bis} g)`);
    if (b.von > 0) { ab0++; assert.notEqual(grundUnwucht(k, n, G, mit(r1(b.von - 0.1))), null, `Untergrenze − 0,1 g angenommen`); }
    const grund = b.oben;
    gruende[grund] = (gruende[grund] ?? 0) + 1;
    geprueft++;
  }
  console.log(`F4 Grenze: ${geprueft} Kombinationen, Gründe ${JSON.stringify(gruende)}, Bereich beginnt über 0 g: ${ab0}`);
});
