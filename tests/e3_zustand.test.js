// E3: Zustandsmodell (verlauf.js, sitzung.js) und Bilderliste (bilder.js) nach Drehbuch.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { neuerVerlauf, aendere, handle, aktionen, zustand, gelberZustand, kuerzen } from '../src/kern/verlauf.js';
import { musterzug, pruefeAktion } from '../src/kern/sitzung.js';
import { bilder, grenze } from '../src/kern/bilder.js';
import { waehlbareDrehzahlen } from '../src/kern/wuerfel.js';

const KONFIG = [
  { scheiben: [{ z: 300, D: 200 }] },
  { scheiben: [{ z: 200, D: 200 }, { z: 400, D: 200 }] },
  { scheiben: [{ z: 150, D: 200 }, { z: 300, D: 200 }, { z: 450, D: 200 }] },
];

function start(konfig = KONFIG[0], G = 2.5, saat = 7) {
  const ns = waehlbareDrehzahlen(konfig, G);
  return neuerVerlauf({ konfig, n: ns[Math.floor(ns.length / 2)], G, saat });
}

/** Musterzüge, bis die Bedingung gilt (höchstens 60). */
function bis(v, fertig) {
  for (let i = 0; i < 60 && !fertig(zustand(v)); i++) {
    const a = musterzug(zustand(v));
    if (!a) break;
    v = handle(v, a).verlauf;
  }
  return v;
}
const nachKontrolle = (v) => bis(v, (z) => z.laeufe.some((l) => l.art === 'kontrolllauf'));
const andereDrehzahl = (v) => waehlbareDrehzahlen(v.eingabe.konfig, v.eingabe.G).find((n) => n !== v.eingabe.n);

test('(a) Wuchtgüte nach dem Kontrolllauf ändern: Messungen gleich, Ziel anders, keine gelbe Spur', () => {
  const v = nachKontrolle(start(KONFIG[0], 2.5));
  const z1 = zustand(v), v2 = aendere(v, { G: 6.3 }), z2 = zustand(v2);
  assert.equal(v2.gelb, null);
  assert.equal(z2.laeufe.length, z1.laeufe.length);
  assert.deepEqual(z2.laeufe.map((l) => l.messung.mittel), z1.laeufe.map((l) => l.messung.mittel));
  const r = z2.rotor.ziel.Uper / z1.rotor.ziel.Uper;
  assert.ok(Math.abs(r - 6.3 / 2.5) < 1e-9, `Verhältnis ${r}`);
});

test('(b) Drehzahl ändern macht gelb, zurück stellt alles wieder her', () => {
  const v = nachKontrolle(start());
  const n0 = v.eingabe.n, k = aktionen(v).length, z1 = zustand(v);
  const v2 = aendere(v, { n: andereDrehzahl(v) });
  assert.equal(aktionen(v2).length, 0);
  assert.ok(gelberZustand(v2), 'gelbe Spur');
  const v3 = aendere(v2, { n: n0 });
  assert.equal(aktionen(v3).length, k);
  assert.deepEqual(zustand(v3).laeufe.map((l) => l.messung.mittel), z1.laeufe.map((l) => l.messung.mittel));
});

test('(b2) Wuchtgüte ändern, dann Drehzahl hin und zurück: alter Stand wieder grün', () => {
  const v = nachKontrolle(start());
  const n0 = v.eingabe.n, k = aktionen(v).length;
  let w = aendere(v, { G: 6.3 });
  w = aendere(w, { n: andereDrehzahl(w) });
  assert.equal(aktionen(w).length, 0);
  w = aendere(w, { n: n0 });
  assert.equal(aktionen(w).length, k);
  assert.equal(w.eingabe.G, 6.3);
});

test('(c) zweimal Probelauf in derselben Ebene: zwei Läufe, gezählt wird der letzte', () => {
  let v = bis(start(), (z) => z.schritt === 'probe');
  const a = musterzug(zustand(v));
  assert.equal(a.art, 'probe');
  v = handle(v, a).verlauf;
  const zweit = { ...a, loch: (a.loch % 12) + 1 };
  v = handle(v, zweit).verlauf;
  const probe = zustand(v).laeufe.filter((l) => l.art === 'probelauf');
  assert.equal(probe.length, 2);
  v = handle(v, { art: 'herausnehmen' }).verlauf;
  const nach = zustand(v).laeufe.filter((l) => l.art === 'probelauf');
  assert.deepEqual(nach.map((l) => !!l.zaehlt), [false, true], 'gezählt wird der letzte');
});

test('(d) Bilderliste nach Drehbuch für 1, 2, 3 Ebenen, durchgängig erreichbar', () => {
  KONFIG.forEach((konfig, m) => {
    const v = bis(start(konfig), (z) => !!z.ergebnis);
    const z = zustand(v), { phasen, liste } = bilder(z, 'selbst');
    assert.deepEqual(phasen.map((p) => p.id), ['einrichten', 'ausgang', 'probe', 'ausgleich', 'kontrolle', 'abschluss']);
    assert.equal(liste.filter((b) => b.phase === 'einrichten').length, 3);
    assert.equal(liste.filter((b) => b.phase === 'ausgang').length, 7);
    assert.equal(liste.filter((b) => b.phase === 'probe').length, 4 * (m + 1));   // ohne „Was steckt drin?“ (G4)
    assert.equal(liste.filter((b) => b.phase === 'ausgleich').length, 2);   // Berechnen, Setzen (Verteilen im Setzen, F3)
    assert.ok(liste.filter((b) => b.phase === 'kontrolle').length >= 2);   // Messen, Ergebnis (G5)
    assert.equal(liste.filter((b) => b.phase === 'abschluss').length, 3);   // Ergebnis, Rechenweg, Musterlösung (G6)
    assert.equal(grenze(liste, z.aktionen.length), liste.length - 1, 'alles erreichbar');
    assert.equal(z.ergebnis, 'ziel erreicht');
    const d = bilder(z, 'durchlauf').liste;
    assert.equal(d[0].id, 'auftrag');
    assert.ok(!d.some((b) => b.id === 'musterloesung'));
  });
});

test('Zurück in einen früheren Schritt: kürzen macht gelb, dieselbe Aktion stellt alles wieder her', () => {
  const v = nachKontrolle(start());
  const A = aktionen(v), z1 = zustand(v);
  const v2 = kuerzen(v, 1);
  assert.equal(aktionen(v2).length, 1);
  assert.ok(gelberZustand(v2));
  const v3 = handle(v2, A[1]).verlauf;
  assert.equal(aktionen(v3).length, A.length);
  assert.equal(zustand(v3).laeufe.length, z1.laeufe.length);
});

test('Regeln: Herausnehmen erst nach deutlichem Probelauf, zu schwere Probemasse abgelehnt', () => {
  const v = bis(start(), (z) => z.schritt === 'probe');
  const z = zustand(v);
  assert.ok(pruefeAktion(z, { art: 'herausnehmen' }));
  const schwer = Math.max(...z.rotor.kasten);
  assert.equal(pruefeAktion(z, { art: 'probe', gewichte: [schwer, schwer, schwer], loch: 1 }), 'gefaehrlich');
});
