// Einstieg: Kopf, Maschine, Bühne, Ablauf. Hält den Arbeitsstand (Weg, Verlauf, Bild-Position) und
// verteilt ihn. Jedes Bild zeichnet ein Baustein aus src/ui/bild/.
import '../texte/seite.js';
import '../texte/hilfe.js';
import '../texte/stufe2.js';
import { t } from '../texte/texte.js';
import { html } from './svg.js';
import { spracheBeimLaden, erzeugeSprachschalter, gesicherterZustand } from './sprache.js';
import { setzeAnimation, animationAn } from './animation.js';
import { erzeugeSchalter } from './schalter.js';
import { erzeugeBeenden } from './beenden.js';
import { erzeugeMaschine } from './maschine.js';
import { erzeugeBuehne } from './buehne.js';
import { erzeugeAblauf } from './ablauf.js';
import { hilfeFuer } from './hilfe.js';
import { zeichneBild } from './bild/index.js';
import { lupeBild } from './bild/lupe.js';
import './bild/phase1.js';
import './bild/phase2.js';
import './bild/phase3.js';
import './bild/phase4.js';
import './bild/phase6.js';
import { maschinenAnsicht, LAEUFT } from './maschinenansicht.js';
import { erzeugeDurchlauf } from './durchlauf.js';
import { berechne } from '../kern/sitzung.js';
import { neuerVerlauf, aendere, handle, zustand, gelberZustand, kuerzen, aktionen } from '../kern/verlauf.js';
import { bilder, grenze, status } from '../kern/bilder.js';
import { START } from '../kern/einrichten.js';
import { waehlbareDrehzahlen, grundNichtWaehlbar } from '../kern/wuerfel.js';
import { pruefeKonfiguration, drehzahlObergrenze } from '../kern/rotor.js';
import { grundUnwucht } from '../kern/eigene.js';
import { rasteUnwucht, vergissHinweis } from './bild/p1_unwucht.js';
import { musterzug } from '../kern/sitzung.js';
import { durchlaufEingabe } from '../kern/durchlauf.js';

const adresse = new URLSearchParams(location.search);
spracheBeimLaden(adresse);

const app = { weg: null, verlauf: null, gueltig: null, pos: 0, gesehen: 0, entwurf: null, leuchtet: null };
window.__app = app;   // für Tests

/** Startwerte für „Selbst wuchten“: Konfiguration aus START, mittlere wählbare Drehzahl, G 2,5, zufällige Saat. */
function selbstEingabe() {
  const konfig = START, G = 2.5, b = waehlbareDrehzahlen(konfig, G);
  const saat = Number(adresse.get('saat')) || 1 + Math.floor(Math.random() * 1e6);
  return { konfig, n: b[Math.floor(b.length / 2)], G, saat };
}

const kopf = document.querySelector('.kopf');
const animOrt = html('span', { class: 'kopf-animation' }, '', kopf);
kopf.insertBefore(animOrt, document.querySelector('.kopf-sprache'));
setzeAnimation(adresse.get('animation') !== 'aus' && !matchMedia('(prefers-reduced-motion: reduce)').matches);
erzeugeSchalter(animOrt, t('kopf.animation'), animationAn(), (an) => { setzeAnimation(an); zeichne(); });
const simEnde = erzeugeBeenden(kopf, () => simulationBeenden());
kopf.insertBefore(kopf.querySelector('.kopf-beenden'), animOrt);

const maschine = erzeugeMaschine(document.querySelector('.bereich-maschine'));
const buehne = erzeugeBuehne(document.querySelector('.bereich-buehne'));
const ablauf = erzeugeAblauf(document.querySelector('.bereich-ablauf'), { zeige: (i) => springe(i), lupe: (n) => { if (dl.aktiv()) dl.eingriff(app.pos); app.lupe = n; zeichne(); },
  flugStart: () => buehne.flaeche, animation: () => animationAn() });
const dl = erzeugeDurchlauf(buehne.leiste, app, { zeichne: () => zeichne(), selbst: (takt) => selbstWeiter(takt) });

/** „Selbst weitermachen“ aus dem Durchlauf: gleicher Stand, gleiches Bild in der Bilderfolge von „Selbst wuchten“. */
function selbstWeiter(takt) {
  app.weg = 'selbst';
  const { liste } = aktuell(), alt = takt ? bilder(zustand(app.verlauf), 'durchlauf').liste[takt.bild] : null;
  let i = alt ? liste.findIndex((x) => x.phase === alt.phase && x.id === alt.id && x.ebene === alt.ebene && x.korrektur === alt.korrektur) : -1;
  if (i < 0) i = liste.findIndex((x) => x.id === 'unwucht');
  app.pos = Math.max(0, i); app.gesehen = app.pos; app.entwurf = null;
  zeichne();
}

/** Grund, warum die Eingabe nicht wählbar ist ('rot' | 'grau' | 'konfig'), oder null. */
function ungueltigGrund(e) {
  if (pruefeKonfiguration(e.konfig).length) return 'konfig';
  if (e.n > drehzahlObergrenze(e.konfig)) return 'rot';
  if (grundNichtWaehlbar(e.konfig, e.n, e.G)) return 'grau';
  return e.unwucht && grundUnwucht(e.konfig, e.n, e.Gw ?? e.G, e.unwucht) ? 'unwucht' : null;
}

/** Selbst festgelegte Unwucht an Scheibenzahl, Drehzahl und Güte anpassen (nur Erlaubtes rastet ein). */
function passeUnwuchtAn(e) {
  if (!e.unwucht) return e;
  let u = e.unwucht.slice(0, e.konfig.scheiben.length);
  while (u.length < e.konfig.scheiben.length) u.push({ g: 0, w: 0 });
  try { if (!ungueltigGrund({ ...e, unwucht: null })) u = rasteUnwucht(e.konfig, e.n, e.Gw ?? e.G, u); } catch { /* bleibt */ }
  return JSON.stringify(u) === JSON.stringify(e.unwucht) ? e : { ...e, unwucht: u };
}

/** Zustand, Bilder, Grenzen. Ist die Eingabe beim Einrichten gerade nicht wählbar, rechnet alles mit der letzten gültigen. */
function aktuell() {
  const ungueltig = ungueltigGrund(app.verlauf.eingabe);
  if (!ungueltig) app.gueltig = app.verlauf.eingabe;
  const v = ungueltig ? { ...app.verlauf, eingabe: app.gueltig, spuren: {} } : app.verlauf;
  const z = zustand(v), gz = ungueltig ? null : gelberZustand(v);
  const b = bilder(z, app.weg);
  const g = ungueltig ? b.liste.filter((x) => x.phase === 'einrichten').length - 1 : grenze(b.liste, z.aktionen.length);
  const gelbGrenze = gz ? grenze(bilder(gz, app.weg).liste, gz.aktionen.length) : -1;
  return { z, gz, ...b, grenze: g, gelbGrenze, ungueltig };
}

function springe(i) {
  if (dl.aktiv()) { dl.eingriff(i); return; }
  const { grenze: g } = aktuell();
  app.pos = Math.max(0, Math.min(i, g));
  app.entwurf = null; app.lupe = null; app.meineOffen = false; vergissHinweis();
  zeichne();
}

function weiter() {
  // Im laufenden Durchlauf bestimmt der Spieler den Takt (Bilder, die selbst weiterschalten, warten auf ihn).
  if (dl.aktiv()) { if (!dl.laeuft()) dl.schritt(); return; }
  const { grenze: g } = aktuell();
  app.lupe = null; vergissHinweis();
  if (app.pos < g) { app.pos++; app.gesehen = Math.max(app.gesehen, app.pos); app.entwurf = null; }
  zeichne();
}

/** Aktion des Bildes ausführen; bei früherem Bild wird der Rest erst gelb (kürzen). Liefert Fehlerschlüssel oder null. */
function aktion(a, { bleiben = false } = {}) {
  // Eigene Aktion im (angehaltenen) Durchlauf: wie „Selbst weitermachen“, dann die Aktion.
  if (dl.aktiv()) { const takt = app.durchlauf?.takt; dl.stoppe(); selbstWeiter(takt); }
  const { liste } = aktuell(), bild = liste[app.pos];
  const A = aktionen(app.verlauf);
  let behalten = Math.min(bild.braucht, A.length);
  // Gleichartige Folgeaktionen bleiben; vor einem Kontrolllauf auch die gerade gesetzte Belegung.
  while (behalten < A.length && (a.art === 'kontrolle' ? A[behalten].art === 'setzen' : A[behalten].art === a.art)) behalten++;
  let v = behalten < A.length ? kuerzen(app.verlauf, behalten) : app.verlauf;
  const r = handle(v, a);
  if (r.fehler) return r.fehler;
  app.verlauf = r.verlauf;
  if (!bleiben) {
    const neu = aktuell();
    app.pos = Math.min(app.pos + 1, neu.grenze);
    app.gesehen = app.pos;
    app.entwurf = null;
    const fertig = neu.phasen.find((p) => p.id === bild.phase);
    app.leuchtet = neu.liste[app.pos]?.phase !== bild.phase && fertig?.antwort ? bild.phase : null;
  }
  zeichne();
  return null;
}

/**
 * „Lauf beenden“ (Rückmeldung 15.12. Punkt 8): Maschine hält an. Steht das Messbild noch auf der Bühne, ist die
 * Messung nicht vollständig: Lauf verwerfen, zurück vor „Messen“. Sonst bleibt der Lauf gesichert, weiter zum
 * ersten Bild nach dem Lauf.
 */
function laufBeenden() {
  const { liste, grenze: g } = aktuell(), bild = liste[app.pos];
  const laeuft = (x) => LAEUFT.has(`${x.phase}.${x.id}`) && x.braucht === bild.braucht;
  let erst = app.pos; while (erst > 0 && laeuft(liste[erst - 1])) erst--;
  app.entwurf = null; app.lupe = null;
  if (app.pos === erst || !Number.isFinite(bild.braucht) || bild.braucht === 0) {
    // unvollständig: die Aktion, die den Lauf gestartet hat, zurücknehmen
    const vor = Math.max(0, erst - 1), anzahl = Math.max(0, bild.braucht - 1);
    if (Number.isFinite(bild.braucht) && bild.braucht > 0) app.verlauf = { ...kuerzen(app.verlauf, anzahl), gelb: null };
    app.pos = vor; app.gesehen = Math.min(app.gesehen, vor);
  } else {
    let i = app.pos; while (i + 1 < liste.length && laeuft(liste[i + 1])) i++;
    app.pos = Math.min(i + 1, g); app.gesehen = Math.max(app.gesehen, app.pos);
  }
  zeichne();
}

/** Eingabe beim Einrichten ändern (Rotor, Drehzahl, Wuchtgüte, Saat). */
function aendereEingabe(teil) {
  let v = aendere(app.verlauf, teil);
  const angepasst = passeUnwuchtAn(v.eingabe);
  if (angepasst !== v.eingabe) v = aendere(v, { unwucht: angepasst.unwucht });
  app.verlauf = v; app.gemerkt = null; app.lupe = null; zeichne();
}
/** Gemerkten Rotor laden (Stufe 2). */
function laden(e) {
  app.eigeneGuete = ![6.3, 2.5, 1].includes(e.G); vergissHinweis();
  aendereEingabe({ konfig: e.konfig, n: e.n, G: e.G, Gw: e.Gw ?? e.G, saat: e.saat, unwucht: e.unwucht ?? null });
}

function waehleWeg(weg) {
  app.weg = weg;
  app.verlauf = neuerVerlauf(weg === 'durchlauf' ? durchlaufEingabe() : selbstEingabe());
  app.pos = 0; app.gesehen = 0; app.entwurf = null;
  if (weg === 'durchlauf') dl.start(); else zeichne();
}

/** „Simulation beenden“ im Kopf: alles zurück auf den Start (der Weg in der Adresse fällt weg, sonst startete Neuladen ihn wieder). */
function simulationBeenden() {
  if (dl.aktiv()) dl.stoppe();
  Object.assign(app, { weg: null, verlauf: null, gueltig: null, pos: 0, gesehen: 0, entwurf: null, leuchtet: null, lupe: null, durchlauf: null, gemerkt: null });
  if (adresse.has('weg')) { adresse.delete('weg'); const q = adresse.toString(); history.replaceState(null, '', `${location.pathname}${q ? `?${q}` : ''}${location.hash}`); }
  zeichne();
}

function zeichne() {
  if (app.weg !== 'durchlauf' && dl.aktiv()) dl.stoppe();
  simEnde.zeige(!!app.weg);
  if (!app.weg) {
    buehne.start(waehleWeg);
    ablauf.aktualisiere(null, null, null, null);
    maschine.aktualisiere({ konfig: START, n: 0, zustand: 'steht', felder: 0, gesamt: null, laeufe: 0 });
    document.body.dataset.modus = 'start';
    return;
  }
  document.body.dataset.modus = app.weg;
  document.body.dataset.spielt = dl.laeuft() ? 'ja' : 'nein';
  const k = aktuell(), { z, liste, phasen } = k;
  app.pos = Math.min(app.pos, k.grenze);
  app.gesehen = Math.max(app.gesehen, app.pos);
  const bild = liste[app.pos];
  const st = status(liste, app.pos, app.gesehen, k.gelbGrenze, z.aktionen.length);
  // Miniatur „Lauf 0“ erst, wenn die Ausgangsmessung verlassen ist (Rückmeldung 15.12. nachmittags, Ausgangsmessung 7)
  const letzteAusgang = liste.findLastIndex((x) => x.phase === 'ausgang');
  const laeufe = app.gesehen > letzteAusgang ? z.laeufe : z.laeufe.slice(1);
  ablauf.aktualisiere(phasen, liste, st, app.pos, app.leuchtet, laeufe, z.rotor.konfig.scheiben.length, app.lupe ?? null);
  app.leuchtet = null;
  const zBild = bild.braucht < z.aktionen.length ? berechne(z.eingabe, z.aktionen.slice(0, bild.braucht)) : z;
  const imPhase = liste.filter((x) => x.phase === bild.phase);
  const ctx = { app, z, zBild, bild, liste, phasen, weiter, aktion, aendereEingabe, laden, zeichne, animation: animationAn(),
    eingabe: app.verlauf.eingabe, ungueltig: k.ungueltig, springe, durchlauf: app.durchlauf ?? null,
    hilfe: hilfeFuer, aktuellerSchritt: app.pos < app.gesehen ? () => springe(app.gesehen) : null };
  const lupe = app.lupe != null ? z.laeufe.find((l) => l.nummer === app.lupe) : null;
  if (lupe) {
    buehne.zeige({ id: 'lupe', phase: bild.phase, problem: t(`phase.${bild.phase}`), i: 0, n: 0, zurueck: null },
      lupeBild(lupe, z.rotor.konfig.scheiben.length, () => { app.lupe = null; zeichne(); }));
    maschine.aktualisiere(maschinenAnsicht(ctx));
    return;
  }
  app.lupe = null;
  buehne.zeige({ id: `${bild.phase}.${bild.id}`, phase: bild.phase, problem: t(`phase.${bild.phase}`),
    // Abschluss ist ein Bild; Rechenweg und Musterlösung sind Ansichten davon: kein Zähler, „Zurück“ führt zum Ergebnis
    i: imPhase.indexOf(bild) + 1, n: bild.phase === 'abschluss' ? 1 : imPhase.length,
    zurueck: bild.phase === 'abschluss' && bild.id !== 'ergebnis' ? () => springe(liste.indexOf(imPhase[0])) : app.pos > 0 ? () => springe(app.pos - 1) : null,
    beenden: LAEUFT.has(`${bild.phase}.${bild.id}`) && bild.braucht === z.aktionen.length && !dl.aktiv() ? laufBeenden : null },
  (flaeche, kopfRechts) => zeichneBild({ ...ctx, kopfRechts }, flaeche));
  maschine.aktualisiere(maschinenAnsicht(ctx));
}

/** Testzugang: Musterzüge ausführen, bis das Bild (phase, id, ebene, korrektur) erreichbar ist, und dorthin springen. */
window.__test = {
  bisBild(phase, id, { ebene, korrektur } = {}) {
    const passt = (x) => x.phase === phase && x.id === id && (ebene === undefined || x.ebene === ebene) && (korrektur === undefined || x.korrektur === korrektur);
    for (let i = 0; i < 60; i++) {
      const k = aktuell(), idx = k.liste.findIndex(passt);
      if (k.ungueltig && !(idx >= 0 && idx <= k.grenze)) return false; // ungültige Einstellung: wie beim Nutzer kein Weiter
      if (idx >= 0 && idx <= k.grenze) { app.pos = idx; app.gesehen = Math.max(app.gesehen, idx); app.entwurf = null; app.lupe = null; zeichne(); return true; }
      const a = musterzug(k.z);
      if (!a) return false;
      app.verlauf = handle(app.verlauf, a).verlauf;
    }
    return false;
  },
  zustand: () => aktuell().z,
  roh: () => app.verlauf.eingabe,
  /** Von vorn (Extremprobe F5): Selbst wuchten mit dieser Eingabe, die Aktionen einzeln über handle nachgespielt. */
  spiele(eingabe, aktionenListe) {
    app.weg = 'selbst'; app.verlauf = neuerVerlauf(eingabe);
    for (const a of aktionenListe) app.verlauf = handle(app.verlauf, a).verlauf;
    app.pos = 0; app.gesehen = 0; app.entwurf = null; app.lupe = null; zeichne();
  },
  /** Lage: Bildnummer, Schlüssel, ob die Eingabe gerade nicht wählbar ist. */
  info() { if (!app.weg) return { pos: 0, bild: null, ungueltig: false, grenze: 0 }; const k = aktuell(), b = k.liste[app.pos]; return { pos: app.pos, bild: b ? `${b.phase}.${b.id}` : null, ungueltig: !!k.ungueltig, grenze: k.grenze }; },
  geh(i) { springe(i); return app.pos; },
  /** Musterzug zum aktuellen Stand und eine beliebige Aktion ausführen (Texttest F6: absichtlich daneben setzen). */
  muster: () => musterzug(aktuell().z),
  tue(a) { app.verlauf = handle(app.verlauf, a).verlauf; app.entwurf = null; zeichne(); },
};

erzeugeSprachschalter(() => ({ weg: app.weg, verlauf: app.verlauf, gueltig: app.gueltig, pos: app.pos, gesehen: app.gesehen }));
const gesichert = gesicherterZustand();
if (gesichert?.weg) {
  Object.assign(app, gesichert);
  // Sprachwechsel mitten im Durchlauf: angehalten am selben Bild weiter.
  if (app.weg === 'durchlauf') { const pos = app.pos; dl.start(); dl.eingriff(pos); }
}
else if (adresse.get('weg') === 'selbst' || adresse.get('weg') === 'durchlauf') waehleWeg(adresse.get('weg'));
zeichne();

export { app };
document.documentElement.dataset.bereit = 'ja';
