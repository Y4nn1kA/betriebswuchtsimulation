// E10-Kern: Durchlauf „Lüfter“ auf den Bildern des Drehbuchs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { takte, gesamtDauer, durchlaufEingabe } from '../src/kern/durchlauf.js';
import { berechne } from '../src/kern/sitzung.js';
import { treffer } from '../src/kern/bilder.js';

test('Durchlauf Lüfter: drei Läufe, eingeschränkt, Ziel nach dem ersten Kontrolllauf, 2,5 bis 3,2 Minuten', () => {
  const e = durchlaufEingabe(), { takte: t, muster: z } = takte(e);
  assert.equal(z.ergebnis, 'ziel erreicht');
  assert.deepEqual(z.laeufe.map((l) => l.art), ['ausgang', 'probelauf', 'kontrolllauf']);
  assert.equal(z.laeufe[0].bewertung.bereich, 'eingeschraenkt');
  const belegt = z.laeufe[2].belegungen[0].filter((g) => g.length);
  assert.equal(belegt.length, 2);
  const d = gesamtDauer(t) / 1000;
  assert.ok(d >= 150 && d <= 192, `${d} s`);
  assert.equal(t[0].id, 'auftrag');
  assert.equal(t.at(-1).id, 'ergebnis');   // Abschluss ist ein Bild (G6)
  t.forEach((x, i) => { assert.ok(x.k <= z.aktionen.length); if (i) assert.ok(x.k >= t[i - 1].k); assert.doesNotThrow(() => berechne(e, z.aktionen.slice(0, x.k))); });
  const tr = treffer(z);
  assert.ok(tr.prozent > 90 && tr.prozent < 110 && tr.grad < 10, JSON.stringify(tr));
});
