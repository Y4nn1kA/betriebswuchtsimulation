// C8: DE und EN haben dieselben Schlüssel und Platzhalter; jedes „?“ hat 1 bis 2 Sätze.
import test from 'node:test';
import assert from 'node:assert/strict';
import { t, setzeSprache } from '../src/texte/texte.js';
import '../src/texte/bericht.js';
import * as T from '../src/texte/texte.js';

const quelle = await import('node:fs').then((fs) => fs.readFileSync(new URL('../src/texte/texte.js', import.meta.url), 'utf8'));

test('DE und EN vollständig, gleiche Platzhalter', async () => {
  const bericht = await import('node:fs').then((fs) => fs.readFileSync(new URL('../src/texte/bericht.js', import.meta.url), 'utf8'));
  const schluessel = [...new Set([...(quelle + bericht).matchAll(/'([\w.]+)':/g)].map((m) => m[1]))];
  assert.ok(schluessel.length > 150, String(schluessel.length));
  for (const k of schluessel) {
    setzeSprache('de'); const de = t(k); setzeSprache('en'); const en = t(k);
    assert.notEqual(de, k, `DE fehlt: ${k}`); assert.notEqual(en, k, `EN fehlt: ${k}`);
    const ph = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join();
    assert.equal(ph(en), ph(de), `Platzhalter ${k}`);
  }
  // EN darf nicht still auf DE zurückfallen: jeder DE-Schlüssel steht auch im EN-Block (zweimal in der Quelle)
  for (const k of schluessel) {
    const n = [...(quelle + bericht).matchAll(new RegExp(`'${k.replace(/\./g, '\\.')}':`, 'g'))].length;
    assert.ok(n >= 2, `nur einmal definiert: ${k}`);
  }
  setzeSprache('de');
});

test('„?“-Texte: 1 bis 2 Sätze', () => {
  for (const s of ['de', 'en']) {
    setzeSprache(s);
    for (const id of ['zeitsignal', 'spektrum', 'genauigkeit', 'zeiger', 'balken', 'kasten']) {
      const n = t(`hilfe.${id}`).split(/[.!?](\s|$)/).filter((x) => x && x.trim().length > 2).length;
      assert.ok(n >= 1 && n <= 2, `${s} hilfe.${id}: ${n} Sätze`);
    }
  }
  setzeSprache('de');
  assert.ok(T.mmsText(0.002) === '0,002' && T.mmsText(0.638) === '0,64');
});
