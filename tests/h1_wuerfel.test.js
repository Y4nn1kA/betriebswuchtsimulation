// Rückmeldung 16.12.: Bei G 1 wirkte der Rotor schon fast fertig. Ursache: Die Obergrenze 30-fach galt für jede
// Güte, also startete G 1 mit 6,3-mal weniger Unwucht als G 6,3; und „nie gut“ galt nur für das stärkere Lager.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { betrag, add, NULL, C } from '../src/kern/komplex.js';
import { waehlbareDrehzahlen, obergrenze, WUERFEL } from '../src/kern/wuerfel.js';
import { neuerRotor } from '../src/kern/fall.js';
import { hebelMatrix } from '../src/kern/toleranz.js';

const mul2 = (a, b) => C(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
const ausgang = (r) => r.alphaModell.map((z) => z.reduce((a, x, j) => add(a, mul2(x, r.wahr[j])), NULL)).map(betrag);
const verhaeltnisse = (r) => { const P = hebelMatrix(r.konfig); return [0, 1].map((s) => betrag(r.wahr.reduce((a, u, j) => add(a, { re: u.re * P[s][j], im: u.im * P[s][j] }), NULL)) / r.ziel.UperLager[s]); };

test('Obergrenze wächst bei strengerer Güte, G 6,3 und lockerer bleiben bei 30-fach', () => {
  assert.equal(obergrenze(6.3), 30); assert.equal(obergrenze(16), 30);
  assert.ok(Math.abs(obergrenze(1) - 189) < 1e-9);
});

test('G 1 startet nicht ruhiger als G 6,3: stärkstes Lager im Bereich eingeschränkt, wo G 6,3 das schafft', () => {
  const k = { scheiben: [{ z: 300, D: 200 }] };
  const n1 = new Set(waehlbareDrehzahlen(k, 1));
  let geprueft = 0;
  for (const n of waehlbareDrehzahlen(k, 6.3)) {
    if (!n1.has(n)) continue;
    const a6 = Math.max(...ausgang(neuerRotor({ konfig: k, n, G: 6.3, saat: 5 })));
    const a1 = Math.max(...ausgang(neuerRotor({ konfig: k, n, G: 1, saat: 5 })));
    if (a6 >= WUERFEL.pfeil[1]) { assert.ok(a1 >= WUERFEL.pfeil[1], `n ${n}: G 1 ${a1.toFixed(2)} mm/s`); geprueft++; }
    assert.ok(a1 >= a6 - 0.3, `n ${n}: G 1 ${a1.toFixed(2)} viel ruhiger als G 6,3 ${a6.toFixed(2)}`);
  }
  assert.ok(geprueft >= 10, `nur ${geprueft} Drehzahlen geprüft`);
});

test('Zwei und drei Scheiben: beide Lager starten außerhalb „gut“ und mindestens 3-fach zulässig', () => {
  const konfigs = [
    { scheiben: [{ z: 150, D: 200 }, { z: 450, D: 200 }] },
    { scheiben: [{ z: 100, D: 300 }, { z: 300, D: 150 }, { z: 500, D: 250 }] },
    { scheiben: [{ z: 200, D: 200 }, { z: 420, D: 260 }] },
  ];
  let faelle = 0, schwach = 0;
  for (const k of konfigs) for (const G of [1, 2.5, 6.3]) {
    const ns = waehlbareDrehzahlen(k, G);
    for (const n of ns.filter((_, i) => i % 4 === 0)) for (const saat of [1, 2, 3]) {
      const r = neuerRotor({ konfig: k, n, G, saat });
      faelle++;
      if (Math.min(...ausgang(r)) < WUERFEL.pfeil[0] || Math.min(...verhaeltnisse(r)) < WUERFEL.verhaeltnis[0]) schwach++;
    }
  }
  assert.ok(faelle > 100, `nur ${faelle} Fälle`);
  assert.ok(schwach / faelle <= 0.05, `${schwach} von ${faelle} mit einem schwachen Lager`);
});
