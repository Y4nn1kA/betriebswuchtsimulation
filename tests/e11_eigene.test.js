import test from 'node:test';
import assert from 'node:assert/strict';
import { grundUnwucht, grammGrenzen, eigenerRotor, pruefeGemerkt, alsGemerkt, rasteGuete, gueteGueltig } from '../src/kern/eigene.js';
import { musterSitzung } from '../src/kern/sitzung.js';

const k = { scheiben: [{ z: 200, D: 200 }, { z: 420, D: 260 }] };

test('Unwucht selbst: null erlaubt, zu groß abgewiesen, Form geprüft', () => {
  const gm = grammGrenzen(k, 1500, 2.5);
  assert.equal(grundUnwucht(k, 1500, 2.5, [{ g: 0, w: 0 }, { g: 0, w: 0 }]), null);
  assert.equal(grundUnwucht(k, 1500, 2.5, [{ g: gm[0] * 1.01, w: 0 }, { g: 0, w: 0 }]), 'gross');
  assert.equal(grundUnwucht(k, 1500, 2.5, [{ g: 1, w: 0 }]), 'form');
  assert.equal(grundUnwucht(k, 1500, 2.5, [{ g: -1, w: 0 }, { g: 0, w: 0 }]), 'form');
  assert.equal(grundUnwucht(k, 1500, 2.5, [{ g: NaN, w: 0 }, { g: 0, w: 0 }]), 'form');
});

test('Unwucht selbst: Sitzung endet mit regulärem Ausgang, null-Unwucht läuft ruhig', () => {
  assert.equal(musterSitzung({ konfig: k, n: 1500, G: 2.5, saat: 5, unwucht: [{ g: 0, w: 0 }, { g: 0, w: 0 }] }).ergebnis, 'laeuft ruhig');
  const r = eigenerRotor({ konfig: k, n: 1500, G: 2.5, saat: 5, unwucht: [{ g: 3, w: 30 }, { g: 2, w: 200 }] });
  assert.ok(r.eigen && r.wahr.length === 2);
});

test('Gemerkter Rotor: hin und zurück gleich, Ungültiges abgelehnt', () => {
  const e = { konfig: k, n: 1500, G: 4.2, saat: 77, unwucht: [{ g: 3, w: 30 }, { g: 2, w: 200 }] };
  const r = pruefeGemerkt(JSON.parse(JSON.stringify(alsGemerkt('A', e))));
  assert.deepEqual(r.eingabe, e); assert.equal(r.name, 'A');
  assert.equal(pruefeGemerkt(null).fehler, 'datei.format');
  assert.equal(pruefeGemerkt({ ...alsGemerkt('A', e), version: 2 }).fehler, 'datei.format');
  assert.equal(pruefeGemerkt(alsGemerkt('A', { ...e, n: 1501 })).fehler, 'datei.drehzahl');
  assert.equal(pruefeGemerkt(alsGemerkt('A', { ...e, G: 17 })).fehler, 'datei.guete');
  assert.equal(pruefeGemerkt(alsGemerkt('A', { ...e, G: 4.25 })).fehler, 'datei.guete');
  assert.equal(pruefeGemerkt(alsGemerkt('A', { ...e, konfig: { scheiben: [{ z: 1, D: 200 }] }, unwucht: undefined })).fehler, 'datei.rotor');
  assert.equal(pruefeGemerkt(alsGemerkt('A', { ...e, unwucht: [{ g: 1e6, w: 0 }, { g: 0, w: 0 }] })).fehler, 'datei.unwucht');
});

test('Eigene Güte: Raster 1 bis 16, Schritt 0,1', () => {
  assert.equal(rasteGuete(0.3), 1); assert.equal(rasteGuete(99), 16); assert.equal(rasteGuete(4.24), 4.2);
  assert.ok(gueteGueltig(6.3) && gueteGueltig(1) && gueteGueltig(16) && !gueteGueltig(16.1) && !gueteGueltig(2.55));
});

test('Gemerkter Rotor behält die Würfel-Güte Gw (gleiche verdeckte Unwucht nach Wechsel der Wuchtgüte)', async () => {
  const { rotorFuer } = await import('../src/kern/sitzung.js');
  const e = { konfig: k, n: 1500, G: 6.3, Gw: 2.5, saat: 77 };
  const r = pruefeGemerkt(JSON.parse(JSON.stringify(alsGemerkt('B', e))));
  assert.equal(r.eingabe.Gw, 2.5);
  assert.deepEqual(rotorFuer(r.eingabe).wahr, rotorFuer(e).wahr);
  // Seit 16.12. hängt die Unwucht bis G 6,3 kaum noch von der Güte ab (gleiches Schwingungsfenster); G 16 würfelt anders
  assert.notDeepEqual(rotorFuer({ ...e, Gw: 16 }).wahr, rotorFuer(e).wahr);
  assert.equal(pruefeGemerkt(alsGemerkt('B', { ...e, Gw: 99 })).fehler, 'datei.guete');
});

test('Würfel-Güte bei der Drehzahl nicht wählbar: kein Abbruch, gewürfelt wird mit G', async () => {
  const { berechne } = await import('../src/kern/sitzung.js');
  const { waehlbareDrehzahlen, grundNichtWaehlbar } = await import('../src/kern/wuerfel.js');
  const k1 = { scheiben: [{ z: 300, D: 200 }] };
  const n = waehlbareDrehzahlen(k1, 1).find((x) => grundNichtWaehlbar(k1, x, 16));
  assert.ok(n, 'Testfall gefunden');
  assert.doesNotThrow(() => berechne({ konfig: k1, n, G: 1, Gw: 16, saat: 3 }));
});
