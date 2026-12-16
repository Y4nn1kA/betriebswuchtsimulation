// C1: Einrichten rastet nur an erlaubten Stellen ein.
import test from 'node:test';
import assert from 'node:assert/strict';
import { pruefeKonfiguration, GRENZEN } from '../src/kern/rotor.js';
import { START, rasteLage, rasteDurchmesser, erlaubteLagen, hinzufuegen, entfernen, setzeDurchmesser } from '../src/kern/einrichten.js';
import { zufall } from '../src/kern/zufall.js';

const ok = (k) => assert.deepEqual(pruefeKonfiguration(k), []);

test('Start gültig, Durchmesser rastet in 100 bis 300 mm ein', () => {
  ok(START);
  assert.equal(rasteDurchmesser(5), 100);
  assert.equal(rasteDurchmesser(999), 300);
  assert.equal(rasteDurchmesser(214), 210);
  ok(setzeDurchmesser(START, 0, 1000));
});

test('Lage: verbotene Wünsche rasten an der nächsten erlaubten Stelle ein', () => {
  assert.equal(rasteLage(START, 0, -50).scheiben[0].z, 80);
  assert.equal(rasteLage(START, 0, 900).scheiben[0].z, 520);
  const zwei = { scheiben: [{ z: 80, D: 200 }, { z: 400, D: 200 }] };
  assert.equal(rasteLage(zwei, 1, 100).scheiben[1].z, 280);   // Spannweite 200
  const drei = { scheiben: [{ z: 100, D: 200 }, { z: 300, D: 200 }, { z: 500, D: 200 }] };
  assert.equal(rasteLage(drei, 1, 110).scheiben[1].z, 170);   // Nachbar 70
  assert.equal(rasteLage(drei, 1, 480).scheiben[1].z, 430);
});

test('Zufällige Wünsche ergeben immer eine gültige Konfiguration', () => {
  const rng = zufall(11);
  let k = START;
  for (let i = 0; i < 3000; i++) {
    const r = rng.gleich();
    if (r < 0.1) { const h = hinzufuegen(k); if (h) k = h.konfig; }
    else if (r < 0.2) { const e = entfernen(k, Math.floor(rng.gleich() * k.scheiben.length)); if (e) k = e; }
    else if (r < 0.6) k = rasteLage(k, Math.floor(rng.gleich() * k.scheiben.length), rng.zwischen(-200, 800));
    else k = setzeDurchmesser(k, Math.floor(rng.gleich() * k.scheiben.length), rng.zwischen(0, 500));
    ok(k);
    const z = k.scheiben.map((s) => s.z);
    assert.deepEqual(z, [...z].sort((a, b) => a - b));
    k.scheiben.forEach((_, j) => assert.ok(erlaubteLagen(k, j).length > 0));
  }
});

test('Hinzufügen bis 3, Entfernen bis 1', () => {
  let k = START;
  for (let n = 2; n <= GRENZEN.anzahl[1]; n++) { k = hinzufuegen(k).konfig; ok(k); assert.equal(k.scheiben.length, n); }
  assert.equal(hinzufuegen(k), null);
  const eng = { scheiben: [{ z: 80, D: 200 }, { z: 150, D: 200 }, { z: 290, D: 200 }] };
  ok(eng); const r = entfernen(eng, 2); ok(r); assert.equal(r.scheiben.length, 2);
  assert.equal(entfernen(START, 0), null);
});
