// F3: Abbruchregel in beide Richtungen. Schlecht gesetzte Gewichte (Messung = Erwartung) brechen nie ab; löst sich
// nach dem ersten Kontrolllauf ein Teil (Messung weicht ab und wird schlechter), heißt es „Ursache prüfen“.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { neuerRotor, ablauf, weichtAb } from '../src/kern/fall.js';
import { add, skal } from '../src/kern/komplex.js';

const k = { scheiben: [{ z: 150, D: 250 }, { z: 450, D: 250 }] };

test('Abweichung und Verschlechterung: Ursache prüfen', () => {
  let abbrueche = 0;
  for (let saat = 1; saat <= 20; saat++) {
    const rot = neuerRotor({ konfig: k, n: 1500, G: 1, saat });
    // Vor jedem Lauf wandert ein loses Teil weiter: die wahre Unwucht wächst jedes Mal um die Ausgangsunwucht
    const U0 = rot.wahr;
    const strategie = { verstellen(bel) { rot.wahr = rot.wahr.map((u, j) => add(u, skal(U0[j], 1))); return bel; } };
    const m = ablauf(rot, saat + 1, strategie);
    if (m.ergebnis === 'ursache pruefen') abbrueche++;
    else assert.notEqual(m.ergebnis, 'ziel erreicht', `Saat ${saat}: trotz wanderndem Teil „Ziel erreicht“`);
  }
  assert.ok(abbrueche >= 18, `nur ${abbrueche} von 20 Abbrüchen`);
});

test('weichtAb: Messung gleich Erwartung weicht nicht ab', () => {
  const A = [{ re: 1, im: 0.5 }, { re: -0.3, im: 0.2 }], Aref = [{ re: 3, im: 1 }, { re: 1, im: 1 }];
  assert.equal(weichtAb({ messung: { mittel: A }, vorhersage: A }, Aref), false);
  assert.equal(weichtAb({ messung: { mittel: A.map((z) => skal(z, 3)) }, vorhersage: A }, Aref), true);
});
