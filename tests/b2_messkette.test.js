// B2: Messkette.
import test from 'node:test';
import assert from 'node:assert/strict';
import { zeiger, betrag, winkel, winkelAbstand } from '../src/kern/komplex.js';
import { zufall } from '../src/kern/zufall.js';
import { erzeugeMessung, auswerten, genauigkeit, MESSUNG } from '../src/kern/messkette.js';
import { ZIELKREIS_MIN } from '../src/kern/toleranz.js';

const drei = (Z, n, rng, opt) => [0, 1, 2].map(() => auswerten(erzeugeMessung(Z, n, rng, opt)));

test('Ohne Rauschen: Betrag < 0,5 %, Winkel < 0,5° trotz Drehzahlschwankung', () => {
  const rng = zufall(7);
  for (const [b, w, n] of [[1.2, 37, 1500], [0.05, 213, 3000], [4, 301.5, 600], [0.3, 89, 4600]]) {
    const Z = [zeiger(b, w), zeiger(b * 0.4, w + 120)];
    const e = auswerten(erzeugeMessung(Z, n, rng, { ideal: true }));
    e.zeiger.forEach((x, s) => {
      assert.ok(Math.abs(betrag(x) / betrag(Z[s]) - 1) < 0.005, `Betrag ${betrag(x)} statt ${betrag(Z[s])}`);
      assert.ok(winkelAbstand(winkel(x), winkel(Z[s])) < 0.5, `Winkel ${winkel(x)} statt ${winkel(Z[s])}`);
    });
  }
});

test('Spektrum: Spitze bei Ordnung 1, Ausrichtfehler bei Ordnung 2', () => {
  const rng = zufall(3), Z = [zeiger(1, 10), zeiger(0.8, 200)];
  const top = (sp) => sp.reduce((a, b) => (b.betrag > a.betrag ? b : a)).ordnung;
  assert.equal(top(auswerten(erzeugeMessung(Z, 1500, rng)).spektren[0]), 1);
  assert.equal(top(auswerten(erzeugeMessung(Z, 1500, rng, { stoerung: 'ausrichtung' })).spektren[0]), 2);
});

test('Ohne Störfall bestehen 80-%- und Genauigkeitsprüfung (200 Startwerte, ab sehr kleinem Pfeil)', () => {
  for (let s = 1; s <= 200; s++) {
    const rng = zufall(s), b = rng.zwischen(MESSUNG.kleinerPfeil, 5);
    const Z = [zeiger(b, rng.zwischen(0, 360)), zeiger(b * rng.zwischen(0.05, 1), rng.zwischen(0, 360))];
    const m = drei(Z, rng.zwischen(600, 4600), rng);
    assert.ok(m.every((x) => x.unwuchtTypisch), `Anteil ${m.map((x) => x.anteil)} bei Saat ${s}`);
    // Ein Kanal unter dem sehr kleinen Pfeil darf wackeln (SPEC: dann entscheidet 30/30)
    const g = genauigkeit(m.map((x) => x.zeiger));
    assert.ok(g.kanaele.every((k) => k.stabil || betrag(k.mittel) < MESSUNG.kleinerPfeil), `instabil bei Saat ${s}`);
  }
});

test('Rauschen sichtbar: Grundwert etwa 0,04 mm/s, kleinster Zielkreis mindestens dreifache Streuung', () => {
  const rng = zufall(11), z = [], g = [];
  for (let i = 0; i < 200; i++) { const a = auswerten(erzeugeMessung([zeiger(0, 0), zeiger(0, 0)], 1500, rng)); z.push(betrag(a.zeiger[0]) ** 2); g.push(a.effektivwert); }
  const grund = g.reduce((a, x) => a + x) / g.length, sigma = Math.sqrt(z.reduce((a, x) => a + x) / z.length);
  assert.ok(grund > 0.03 && grund < 0.05, `Grundwert ${grund}`);
  assert.ok(ZIELKREIS_MIN >= 3 * sigma, `Streuung ${sigma}`);
});

test('Störfälle schlagen an: Ausrichtung am Anteil (80 %), lose Lagerung an der Stabilität', () => {
  let losInstabil = 0;
  for (let s = 1; s <= 100; s++) {
    const rng = zufall(1000 + s), Z = [zeiger(1, 40), zeiger(0.7, 250)];
    assert.ok(drei(Z, 1800, rng, { stoerung: 'ausrichtung' }).every((x) => !x.unwuchtTypisch));
    const l = drei(Z, 1800, rng, { stoerung: 'lose' });
    assert.ok(l.every((x) => x.unwuchtTypisch), `lose: Anteil ${l.map((x) => x.anteil)}`);
    if (!genauigkeit(l.map((x) => x.zeiger)).stabil) losInstabil++;
  }
  assert.ok(losInstabil >= 95, `nur ${losInstabil} von 100 instabil`);
});

test('Genauigkeit: Grenzen 5 % und 5°', () => {
  const g = genauigkeit([[zeiger(1, 0)], [zeiger(1.04, 3)], [zeiger(0.97, 358)]]);
  assert.ok(g.stabil);
  assert.ok(!genauigkeit([[zeiger(1, 0)], [zeiger(1.12, 0)], [zeiger(1, 0)]]).stabil);
  assert.ok(!genauigkeit([[zeiger(1, 0)], [zeiger(1, 12)], [zeiger(1, 0)]]).stabil);
  assert.ok(genauigkeit([[zeiger(0.001, 0)], [zeiger(0.001, 90)], [zeiger(0.001, 180)]]).stabil);
});
