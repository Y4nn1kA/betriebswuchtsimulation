// Komplexe Zahlen als {re, im}. Winkel in Grad, Bereich [0, 360).
export const C = (re, im = 0) => ({ re, im });
export const add = (a, b) => C(a.re + b.re, a.im + b.im);
export const sub = (a, b) => C(a.re - b.re, a.im - b.im);
export const mul = (a, b) => C(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
export const skal = (a, s) => C(a.re * s, a.im * s);
export const neg = (a) => C(-a.re, -a.im);
export const konj = (a) => C(a.re, -a.im);
export const betrag = (a) => Math.hypot(a.re, a.im);
export const NULL = C(0, 0);

export function div(a, b) {
  // Division nach Smith, robust gegen Über- und Unterlauf.
  if (b.re === 0 && b.im === 0) throw new Error('Division durch null');
  if (Math.abs(b.re) >= Math.abs(b.im)) {
    const r = b.im / b.re, d = b.re + b.im * r;
    return C((a.re + a.im * r) / d, (a.im - a.re * r) / d);
  }
  const r = b.re / b.im, d = b.im + b.re * r;
  return C((a.re * r + a.im) / d, (a.im * r - a.re) / d);
}

export function zeiger(bet, winkelGrad) {
  const w = (winkelGrad * Math.PI) / 180;
  return C(bet * Math.cos(w), bet * Math.sin(w));
}

export function winkel(a) {
  let w = (Math.atan2(a.im, a.re) * 180) / Math.PI;
  if (w < 0) w += 360;
  return w >= 360 ? w - 360 : w;
}

export const polar = (a) => [betrag(a), winkel(a)];

/** Kleinster Abstand zweier Winkel in Grad, Bereich [0, 180]. */
export function winkelAbstand(a, b) {
  const d = (((a - b) % 360) + 540) % 360 - 180;
  return Math.abs(d);
}

export const summe = (liste) => liste.reduce(add, NULL);
