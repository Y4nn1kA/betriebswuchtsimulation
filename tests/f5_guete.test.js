// F5-Befund: Nur die Wuchtgüte lockerer stellen, nachdem Korrekturläufe gelaufen sind. Erreicht ein früherer
// Kontrolllauf mit der neuen Güte das Ziel, gelten die späteren Aktionen nicht; der Zustand darf nicht abbrechen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { neuerVerlauf, aendere, handle, zustand, aktionen } from '../src/kern/verlauf.js';

const e = { konfig: { scheiben: [{ z: 300, D: 200 }] }, n: 2500, G: 1, Gw: 2.5, saat: 31, unwucht: [{ g: 44.5, w: 0 }] };
const A = [{ art: 'messen' }, { art: 'probe', gewichte: [20, 10, 5], loch: 12 }, { art: 'herausnehmen' },
  { art: 'setzen', belegungen: [[[], [], [], [], [], [2, 0.2], [20, 20, 2], [], [], [], [], []]] }, { art: 'kontrolle' },
  { art: 'setzen', belegungen: [[[], [], [], [], [], [2, 0.2], [20, 20, 2], [], [1, 0.2], [], [], []]] }, { art: 'kontrolle' }];

test('lockerere Güte nach Korrekturläufen: gültiger Anfang, kein Abbruch; alte Güte findet alles wieder', () => {
  let v = neuerVerlauf(e);
  for (const a of A) { const r = handle(v, a); assert.ok(!r.fehler, r.fehler); v = r.verlauf; }
  let geprueft = 0;
  for (const G of [1, 1.5, 2.5, 4, 6.3, 10, 16]) {
    const w = aendere(v, { G });
    const z = zustand(w);
    assert.ok(aktionen(w).length <= A.length);
    if (aktionen(w).length < A.length) { geprueft++; assert.equal(z.schritt, 'abschluss'); }
    assert.equal(aktionen(aendere(w, { G: 1 })).length, A.length, `G ${G} → 1`);
  }
  assert.ok(geprueft >= 1, 'mindestens eine Güte kürzt die Spur');
});

test('Güte wechseln auf fertigen Spuren (150 Saaten, 1 und 2 Scheiben): nie Abbruch, gekürzt nur wenn das Ziel früher erreicht ist', async () => {
  const { musterzug } = await import('../src/kern/sitzung.js');
  let gekuerzt = 0;
  for (let saat = 1; saat <= 150; saat++) for (const G0 of [6.3, 2.5, 1]) {
    const k = { scheiben: saat % 2 ? [{ z: 300, D: 250 }] : [{ z: 150, D: 250 }, { z: 450, D: 250 }] };
    let v = neuerVerlauf({ konfig: k, n: 2000, G: G0, saat });
    for (let i = 0; i < 40; i++) { const a = musterzug(zustand(v)); if (!a) break; const r = handle(v, a); if (r.fehler) break; v = r.verlauf; }
    const A = aktionen(v).length;
    for (const G of [6.3, 2.5, 1, 4, 16]) {
      const w = aendere(v, { G }), z = zustand(w); // wirft nicht
      if (aktionen(w).length < A) { gekuerzt++; assert.ok(['ziel erreicht', 'schon im ziel'].includes(z.ergebnis), `Saat ${saat} G ${G0} → ${G}: ${z.ergebnis}`); }
      assert.equal(aktionen(aendere(w, { G: G0 })).length, A);
    }
  }
  assert.ok(gekuerzt >= 1);
});
