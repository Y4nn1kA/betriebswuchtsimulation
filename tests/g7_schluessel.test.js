// G7: Jeder im Code fest genannte Textschlüssel t('…') und jede Erklärung hilfe: '…' existiert in DE und EN.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

globalThis.localStorage = { getItem: () => null, setItem() {} }; globalThis.document = { documentElement: {} };
const wurzel = new URL('..', import.meta.url).pathname;
const dateien = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? dateien(path.join(d, e.name)) : e.name.endsWith('.js') ? [path.join(d, e.name)] : []);

test('alle festen Textschlüssel vorhanden (DE und EN)', async () => {
  const T = await import(`${wurzel}src/texte/texte.js`);
  for (const f of fs.readdirSync(`${wurzel}src/texte`)) if (f.endsWith('.js')) await import(`${wurzel}src/texte/${f}`);
  const code = dateien(`${wurzel}src`).filter((f) => !f.includes(`${path.sep}texte${path.sep}`)).map((f) => fs.readFileSync(f, 'utf8')).join('\n');
  const schluessel = new Set([...code.matchAll(/\bt\(\s*'([a-zA-Z0-9_.]+)'/g)].map((m) => m[1]));
  for (const m of code.matchAll(/\bhilfe:\s*'([a-zA-Z0-9_]+)'/g)) schluessel.add(`hilfe.${m[1]}`);
  const fehlt = [];
  for (const sp of ['de', 'en']) {
    T.setzeSprache(sp);
    for (const k of schluessel) if (T.t(k) === k) fehlt.push(`${sp}:${k}`);
  }
  T.setzeSprache('de');
  assert.ok(schluessel.size > 200, `nur ${schluessel.size} Schlüssel gefunden`);
  assert.deepEqual(fehlt, []);
});
