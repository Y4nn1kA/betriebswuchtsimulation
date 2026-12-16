// „?“ an einem Begriff: kleiner Knopf, der bis zu drei Sätze zeigt. Die Box liegt als eigene Ebene über der Seite
// (Rückmeldung 15.12. Punkt 9): Sie verschiebt nichts, steht unter dem Knopf (oder darüber, wenn unten kein Platz ist),
// bleibt im Fenster und liegt nie über dem Knopf selbst. Maus: 0,6 s Verweilen öffnet, Weggehen schließt nur, was das Verweilen geöffnet hat; Klick oder Tippen
// klappt um und hält fest. Tastatur: Enter oder Leertaste klappt um, Escape schließt.
import { html } from './svg.js';
import { t } from '../texte/texte.js';

let zaehler = 0;
const VERWEILEN_MS = 600;

/** Box am Knopf ausrichten: unter ihm, sonst über ihm; waagerecht im Fenster gehalten. */
function lege(text, knopf) {
  const k = knopf.getBoundingClientRect(), b = text.getBoundingClientRect(), W = document.documentElement.clientWidth, H = innerHeight, rand = 8;
  const imFenster = (x) => Math.max(rand, Math.min(x, W - b.width - rand));
  // Nie über dem Bedienten: Lagen unter und über dem „?“, je links- oder rechtsbündig; gewählt wird die, die am
  // wenigsten Bedienelemente verdeckt (Knöpfe, Felder, Regler, Gewichte, Löcher; Flächen-Knöpfe hinter Inhalten
  // zählen nicht) und ganz im Fenster liegt. Gleichstand: die erste (unter dem „?“, linksbündig).
  const ziele = [...document.querySelectorAll('button, input, [role=slider], .gewicht, .loch')]
    .filter((e) => e !== knopf && !e.dataset.flaeche && !e.closest('.hilfe-text')).map((e) => ({ r: e.getBoundingClientRect(), w: e.classList.contains('knopf-haupt') ? 10 : 1 })).filter(({ r }) => r.width);
  // Der Hauptknopf wiegt zehnfach: ihn verdeckt die Box nur, wenn es gar nicht anders geht
  const deckt = ([x, y]) => ziele.reduce((n, { r, w }) => n + (x < r.right && r.left < x + b.width && y < r.bottom && r.top < y + b.height ? w : 0), 0)
    + (y < rand || y + b.height > H - rand ? 100 : 0);
  const xs = [imFenster(k.left + k.width / 2 - 24), imFenster(k.right - b.width + 24), imFenster(k.left - b.width - 6), imFenster(k.right + 6)];
  const lagen = [k.bottom + 6, k.top - 6 - b.height].flatMap((y) => xs.map((x) => [x, y]));
  const [x, y] = lagen.reduce((a, c) => (deckt(c) < deckt(a) ? c : a));
  text.style.left = `${x}px`; text.style.top = `${y}px`;
}

/** Hängt hinter parent einen „?“-Knopf mit dem Text hilfe.<schluessel> an; der Text erscheint als Box über der Seite. */
export function hilfeFuer(parent, schluessel) {
  const id = `hilfe-${schluessel}-${++zaehler}`;
  const knopf = html('button', { type: 'button', class: 'hilfe-knopf', 'aria-expanded': 'false', 'aria-controls': id,
    'data-hilfe': schluessel, 'aria-label': t('hilfe.knopf', { was: parent.textContent?.trim() || schluessel }) }, '?', parent);
  const text = html('p', { class: 'hilfe-text', id, role: 'note', hidden: '' }, t(`hilfe.${schluessel}`));
  let timer = null, perHover = false, folgen = 0;
  // Offen folgt die Box dem Knopf (Scrollen, Größe); verschwindet der Knopf (neues Bild), verschwindet sie mit.
  const folge = () => {
    if (text.hidden) return;
    if (!knopf.isConnected) { setze(false); return; }
    lege(text, knopf); folgen = requestAnimationFrame(folge);
  };
  // Festgehalten (getippt) schließt jedes Tippen außerhalb des Knopfs. Neben der Box wirkt der Tipp normal weiter.
  // Auf der Box selbst schließt ein Finger nur die Box; nichts darunter wird ausgelöst (Yannik 15.12.). Die Maus
  // klickt durch die Box hindurch (sie nimmt keine Zeigerereignisse).
  const aussen = (e) => {
    if (knopf.contains(e.target)) return;
    const r = text.getBoundingClientRect();
    const aufBox = e.pointerType !== 'mouse' && e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    setze(false);
    if (aufBox) schlucke(e);
  };
  // Der Tipp endet hier: kein Ziehen, kein Fokus, kein Klick darunter. touchstart folgt auf pointerdown und hält Fokus
  // und Klick an; der Klick wird zur Sicherheit noch kurz abgefangen.
  const schlucke = (e) => {
    e.preventDefault(); e.stopImmediatePropagation();
    const halt = (x) => { x.preventDefault(); x.stopImmediatePropagation(); };
    const opt = { capture: true, passive: false };
    const ende = () => { ['touchstart', 'click'].forEach((n) => document.removeEventListener(n, halt, opt)); document.removeEventListener('pointerdown', ende, true); };
    document.addEventListener('touchstart', halt, opt);
    document.addEventListener('click', halt, opt);
    // Gilt nur für diesen einen Tipp: Der nächste beginnt mit pointerdown und hebt die Sperre auf.
    setTimeout(() => document.addEventListener('pointerdown', ende, true), 0);
    setTimeout(ende, 1000);
  };
  const setze = (auf) => {
    if (auf && !text.isConnected) document.body.append(text);
    text.hidden = !auf; knopf.setAttribute('aria-expanded', String(auf));
    cancelAnimationFrame(folgen);
    document.removeEventListener('pointerdown', aussen, true);
    if (auf) { folge(); document.addEventListener('pointerdown', aussen, true); } else { perHover = false; text.remove(); }
  };
  const stopp = () => { clearTimeout(timer); timer = null; };
  knopf.addEventListener('click', (e) => {
    e.stopPropagation(); stopp();
    if (perHover) perHover = false;           // per Verweilen geöffnet: Klick hält fest
    else setze(text.hidden);
  });
  knopf.addEventListener('pointerenter', (e) => {
    if (e.pointerType !== 'mouse' || !text.hidden) return;
    stopp();
    timer = setTimeout(() => { timer = null; if (knopf.isConnected && text.hidden) { setze(true); perHover = true; } }, VERWEILEN_MS);
  });
  // Beim Aufklappen kann die Bühne ihren Inhalt neu zentrieren und den Knopf unter dem Zeiger wegschieben: Knopf und Text
  // gelten zusammen als Verweilfläche; geschlossen wird erst, wenn der Zeiger kurz auf keinem von beiden ist.
  let drin = 0, zu = null;
  const rein = (e) => { if (e.pointerType === 'mouse') { drin++; clearTimeout(zu); } };
  const raus = (e) => {
    if (e.pointerType !== 'mouse') return;
    drin = Math.max(0, drin - 1); stopp();
    if (!perHover) return;
    clearTimeout(zu);
    zu = setTimeout(() => { if (!drin && perHover && knopf.isConnected) setze(false); }, 120);
  };
  knopf.addEventListener('pointerenter', rein); knopf.addEventListener('pointerleave', raus);
  text.addEventListener('pointerenter', rein); text.addEventListener('pointerleave', raus);
  knopf.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !text.hidden) { e.stopPropagation(); stopp(); setze(false); } });
  return knopf;
}
