// B3: Wuchten, Ausgleichsart Löcher, Urteil, Ablauf.
import test from 'node:test';
import assert from 'node:assert/strict';
import { C, add, sub, mul, betrag, winkel, zeiger, neg, winkelAbstand, NULL } from '../src/kern/komplex.js';
import { matVek } from '../src/kern/linalg.js';
import { modellEinfluss, lochkreisRadius, lochWinkel } from '../src/kern/rotor.js';
import { ziel, urteil, hebelMatrix, zielkreise } from '../src/kern/toleranz.js';
import { einflussSpalte, einflussMatrix, ausgleich, vorhersage, wirkungProbemasse, probemasseBetrag,
  probemasseSicher, V_GEFAHR } from '../src/kern/wuchten.js';
import * as L from '../src/kern/loecher.js';
import { neuerRotor, musterloesung, messlauf, wahreSchwingung, extrafall, EXTRAFAELLE } from '../src/kern/fall.js';
import { zufall } from '../src/kern/zufall.js';

const nah = (a, b, tol = 1e-9) => assert.ok(betrag(sub(a, b)) <= tol * Math.max(1, betrag(b)), `${JSON.stringify(a)} ≠ ${JSON.stringify(b)}`);
const K1 = { scheiben: [{ z: 250, D: 200 }] };
const K2 = { scheiben: [{ z: 120, D: 250 }, { z: 470, D: 150 }] };
const K3 = { scheiben: [{ z: 100, D: 300 }, { z: 300, D: 200 }, { z: 500, D: 100 }] };

test('Einflusskoeffizient und Ausgleich: 1, 2 Ebenen exakt wiedergefunden', () => {
  for (const k of [K1, K2]) {
    const a = modellEinfluss(k, 2000), Uw = k.scheiben.map((_, j) => zeiger(300 + 100 * j, 40 + 77 * j));
    const A0 = matVek(a, Uw);
    const sp = k.scheiben.map((_, j) => {
      const T = zeiger(200, 130 + 50 * j), dU = k.scheiben.map((__, i) => (i === j ? T : NULL));
      return einflussSpalte(A0, vorhersage(A0, a, dU), T);
    });
    const alpha = einflussMatrix(sp);
    alpha.forEach((z, s) => z.forEach((x, j) => nah(x, a[s][j])));
    const e = ausgleich(alpha, A0, k);
    e.U.forEach((u, j) => nah(u, neg(Uw[j]), 1e-9));
    e.rest.forEach((r) => assert.ok(betrag(r) < 1e-12));
    assert.equal(e.methode, k.scheiben.length === 1 ? 'kleinste Quadrate' : 'exakt');
  }
});

test('3 Ebenen: gleiche Wirkung an A und B, kleinere Gesamtmasse als die wahre Unwucht', () => {
  const a = modellEinfluss(K3, 1800), Uw = [zeiger(900, 10), zeiger(500, 200), zeiger(700, 300)];
  const e = ausgleich(a, matVek(a, Uw), K3);
  assert.equal(e.methode, 'kleinste Quadratsumme der Massen');
  e.rest.forEach((r) => assert.ok(betrag(r) < 1e-12 * betrag(matVek(a, Uw)[0])));
  const r = K3.scheiben.map((s) => lochkreisRadius(s.D));
  const qs = (U) => U.reduce((s, u, j) => s + (betrag(u) / r[j]) ** 2, 0);
  assert.ok(qs(e.U) < qs(Uw));
  // Lagerersatz gleich: Hebelgesetz der Lösung = − Hebelgesetz der wahren Unwucht
  const P = hebelMatrix(K3);
  for (let s = 0; s < 2; s++) {
    const l = e.U.reduce((acc, u, j) => add(acc, C(u.re * P[s][j], u.im * P[s][j])), NULL);
    const w = Uw.reduce((acc, u, j) => add(acc, C(u.re * P[s][j], u.im * P[s][j])), NULL);
    nah(l, neg(w), 1e-9);
  }
});

test('Wirkung der Probemasse: 30 % oder 30° an einer tragfähigen Messstelle', () => {
  const A0 = [zeiger(1, 0), zeiger(0.5, 90)];
  assert.ok(wirkungProbemasse(A0, [zeiger(1.31, 0), zeiger(0.5, 90)]).erfuellt);
  assert.ok(wirkungProbemasse(A0, [zeiger(1, 31), zeiger(0.5, 90)]).erfuellt);
  assert.ok(!wirkungProbemasse(A0, [zeiger(1.2, 20), zeiger(0.6, 110)]).erfuellt);
  // Änderung im Rauschen zählt nicht, auch wenn sie relativ groß ist
  assert.ok(!wirkungProbemasse([zeiger(1, 0), zeiger(0.001, 0)], [zeiger(1.1, 5), zeiger(0.005, 180)]).erfuellt);
  // fast null großer Urlaufzeiger mit deutlicher Änderung zählt
  assert.ok(wirkungProbemasse([zeiger(1, 0), zeiger(0.005, 0)], [zeiger(1.1, 5), zeiger(0.05, 180)]).erfuellt);
});

test('Probemassenvorschlag: Regel in jeder Lochlage erfüllt, Grenze V_GEFAHR', () => {
  for (const k of [K1, K2, K3]) {
    const a = modellEinfluss(k, 2000), A0 = matVek(a, k.scheiben.map((_, j) => zeiger(400, 60 * j + 11)));
    k.scheiben.forEach((_, j) => {
      const T = probemasseBetrag(a, A0, j);
      for (let h = 1; h <= 12; h++) {
        const dU = k.scheiben.map((__, i) => (i === j ? zeiger(T, lochWinkel(h)) : NULL));
        assert.ok(wirkungProbemasse(A0, vorhersage(A0, a, dU)).erfuellt, `Ebene ${j}, Loch ${h}`);
      }
    });
    assert.ok(!probemasseSicher(a, A0, 0, zeiger((V_GEFAHR * 2) / betrag(a[0][0]), 0)));
  }
});

test('Zerlegen auf Nachbarlöcher: exakt, nicht negativ, auf dem Loch nur ein Loch', () => {
  const rng = zufall(9);
  for (let i = 0; i < 500; i++) {
    const U = zeiger(rng.zwischen(1, 5000), rng.zwischen(0, 360)), r = rng.zwischen(30, 130);
    const t = L.zerlegen(U, r);
    t.forEach((x) => assert.ok(x.masse >= -1e-12));
    nah(t.reduce((s, x) => add(s, zeiger(x.masse * r, lochWinkel(x.loch))), NULL), U, 1e-12);
  }
  const t = L.zerlegen(zeiger(600, 90), 60);
  assert.equal(t[0].loch, 4); assert.ok(Math.abs(t[0].masse - 10) < 1e-12 && Math.abs(t[1].masse) < 1e-12);
});

test('Massenkasten: Reihe 1-2-5, kleinstes ≤ Grenze, 3 größte decken mMax', () => {
  for (const [g, m] of [[0.37, 40], [0.05, 2], [1.3, 300], [0.009, 0.5]]) {
    const k = L.kasten(g, m);
    assert.ok(k[0] <= g && k[0] * 2.5 > g, `${k}`);
    assert.ok(3 * k[k.length - 1] >= m);
    k.forEach((v) => assert.ok([1, 2, 5].includes(+(v / 10 ** Math.floor(Math.log10(v) + 1e-12)).toPrecision(2))));
  }
  assert.deepEqual(L.stapelMindestens(7.3, [0.5, 1, 2, 5]), [5, 2, 0.5]);
  assert.deepEqual(L.stapelMindestens(100, [1, 2, 5]), [5, 5, 5]);
});

test('Planen: höchstens 3 je Loch, Ergänzen vor Umbau, Rest nie größer als ohne Gewicht', () => {
  const kast = L.kasten(0.2, 40), r = 60, rng = zufall(4);
  for (let i = 0; i < 200; i++) {
    const U = zeiger(rng.zwischen(10, 6000), rng.zwischen(0, 360));
    const p = L.planen(U, r, kast, L.leer(), 10);
    p.belegung.forEach((g) => assert.ok(g.length <= 3));
    assert.ok(betrag(p.rest) <= betrag(U) + 1e-9);
    nah(sub(U, L.summe(p.belegung, r)), p.rest, 1e-12);
  }
  const voll = L.leer(); voll[0] = [20, 20, 20]; voll[1] = [20, 20, 20];
  const p = L.planen(zeiger(600, 200), r, kast, voll, 10);
  assert.ok(p.umbau);
  // Ergänzen in Gegenrichtung: gesetzt 7 g in Loch 1 (0°), Korrektur 2 g Richtung 200°
  const best = L.leer(); best[0] = [5, 2];
  const delta = zeiger(2 * r, 200), q = L.planen(add(L.summe(best, r), delta), r, kast, best, 0.3 * r);
  assert.ok(!q.umbau, 'Ergänzen hätte gereicht');
  assert.deepEqual(q.belegung[0], [5, 2]);
  assert.ok(betrag(q.rest) <= 0.3 * r, `Rest ${betrag(q.rest)}`);
});

test('Urteil: Restunwucht in den Lagerebenen gegen U_per', () => {
  const n = 2000, zw = ziel(K2, n, 2.5), a = modellEinfluss(K2, n);
  assert.ok(urteil(a, [C(0), C(0)], K2, zw).erreicht);
  const knapp = matVek(a, [zeiger(zw.UperEbene[0] * 0.5, 30), C(0)]);
  assert.ok(urteil(a, knapp, K2, zw).erreicht);
  const gross = matVek(a, [zeiger(zw.UperLager[0] * 5, 30), C(0)]);
  assert.ok(!urteil(a, gross, K2, zw).erreicht);
});

test('Vorzeichen Ende zu Ende: Zeitsignal, FFT, Probemasse in Loch 4, Lösung = Gegenunwucht', () => {
  const rot = neuerRotor({ konfig: K1, n: 3000, G: 2.5, saat: 11 });
  const rng = zufall(5), r = rot.radien[0];
  const A0 = messlauf(rot, [L.leer()], rng).mittel;
  const bel = L.leer(); bel[3] = [5, 2]; // Loch 4 = 90°
  const A1 = messlauf(rot, [bel], rng).mittel;
  const alpha = einflussMatrix([einflussSpalte(A0, A1, zeiger(7 * r, 90))]);
  const U = ausgleich(alpha, A0, K1).U[0];
  assert.ok(Math.abs(betrag(U) / betrag(rot.wahr[0]) - 1) < 0.02, `${betrag(U)} statt ${betrag(rot.wahr[0])}`);
  assert.ok(winkelAbstand(winkel(U), winkel(rot.wahr[0]) + 180) < 2, `${winkel(U)} gegen ${winkel(rot.wahr[0])}`);
});

test('Ablauf: Musterlösung erreicht das Ziel; Störfall führt zu „nicht wuchten“', () => {
  for (const [k, n, G] of [[K1, 3000, 1], [K2, 2000, 2.5], [K3, 1500, 6.3]]) {
    for (let s = 1; s <= 5; s++) {
      const m = musterloesung(neuerRotor({ konfig: k, n, G, saat: s }));
      assert.equal(m.ergebnis, 'ziel erreicht');
      assert.equal(m.laeufe.filter((l) => l.art === 'probelauf').length >= k.scheiben.length, true);
    }
    const rot = neuerRotor({ konfig: k, n, G, saat: 3 });
    for (const [st, punkt] of [['ausrichtung', 'drehtakt'], ['lose', 'wiederholbar']]) {
      const e = extrafall(rot, st);
      assert.equal(e.lauf.ausgang, 'ursache');
      assert.deepEqual(e.lauf.bewertung.punkte.filter((p) => !p.ok).map((p) => p.id), [punkt]);
    }
  }
  // gleiche Saat, gleicher Rotor
  const a = neuerRotor({ konfig: K2, n: 2000, G: 2.5, saat: 42 }), b = neuerRotor({ konfig: K2, n: 2000, G: 2.5, saat: 42 });
  a.wahr.forEach((u, j) => nah(u, b.wahr[j], 0));
  assert.throws(() => neuerRotor({ konfig: K2, n: 9000, G: 2.5, saat: 1 }));
});

test('Zielkreis: jeder Zeiger im Kreis bedeutet „erreicht“, auch mit gestörten Koeffizienten', () => {
  const rng = zufall(7);
  for (const [k, n, G] of [[K1, 3000, 1], [K2, 2000, 2.5], [K3, 1500, 6.3]]) {
    const zw = ziel(k, n, G);
    for (let i = 0; i < 300; i++) {
      const a = modellEinfluss(k, n).map((z) => z.map((x) => mul(x, zeiger(rng.zwischen(0.9, 1.1), rng.zwischen(-5, 5)))));
      const r = zielkreise(k, n, zw, a);
      // Zeiger auf dem Rand, beliebige Winkel: schlimmster Fall der Dreiecksungleichung
      const A = r.map((x) => zeiger(x, rng.zwischen(0, 360)));
      assert.ok(urteil(a, A, k, zw).erreicht, `${k.scheiben.length} Ebenen, Versuch ${i}`);
    }
    // und der Kreis ist nicht beliebig klein: mindestens 70 % der größten zulässigen Schwingung
    const w = zielkreise(k, n, zw), wMax = modellEinfluss(k, n, [0, 600]).map((z) => betrag(z[0]) * zw.UperLager[0] + betrag(z[1]) * zw.UperLager[1]);
    w.forEach((x, s) => assert.ok(x >= 0.7 * wMax[s] && x <= wMax[s] * (1 + 1e-12)));
  }
});

test('Extrafall „ruhig“: Ausgangsmessung im Bereich gut, Restunwucht 0,2- bis 0,5-fach; Hauptweg nie ruhig', () => {
  assert.deepEqual([...EXTRAFAELLE], ['ausrichtung', 'lose', 'ruhig']);
  for (const [k, n, G] of [[K1, 3000, 1], [K2, 2000, 2.5], [K3, 1500, 6.3]]) {
    for (let s = 1; s <= 10; s++) {
      const rot = neuerRotor({ konfig: k, n, G, saat: s }), e = extrafall(rot, 'ruhig');
      assert.equal(e.lauf.ausgang, 'ruhig');
      assert.equal(e.lauf.bewertung.bereich, 'gut');
      assert.equal(musterloesung(e.rotor).ergebnis, 'laeuft ruhig');
      assert.notEqual(musterloesung(rot).ergebnis, 'laeuft ruhig');
    }
  }
  assert.throws(() => extrafall(neuerRotor({ konfig: K1, n: 3000, G: 1, saat: 1 }), 'unbekannt'));
});
