// Animation: eine Bewegung über dauer ms, abschaltbar. Ohne Animation sofort der Endzustand.
let an = !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
let laufend = null;

export const animationAn = () => an;
export function setzeAnimation(wert) { an = !!wert; if (!an) stoppe(); }

export function stoppe() { if (laufend) { laufend.abbrechen(); laufend = null; } }

/** Ruft schritt(f) mit f von 0 bis 1 (sanft auslaufend) und am Ende fertig(). */
export function animiere(dauer, schritt, fertig = () => {}) {
  stoppe();
  if (!an) { schritt(1); fertig(); return; }
  const t0 = performance.now();
  let id = 0, aktiv = true;
  const tick = (jetzt) => {
    if (!aktiv) return;
    const x = Math.max(0, Math.min(1, (jetzt - t0) / dauer));
    schritt(1 - (1 - x) ** 3);
    if (x < 1) id = requestAnimationFrame(tick);
    else { laufend = null; document.documentElement.dataset.animation = 'ruhe'; fertig(); }
  };
  laufend = { abbrechen: () => { aktiv = false; cancelAnimationFrame(id); schritt(1); document.documentElement.dataset.animation = 'ruhe'; } };
  document.documentElement.dataset.animation = 'laeuft';
  id = requestAnimationFrame(tick);
}
