// Reproduzierbarer Zufall: mulberry32 mit Startwert, Normalverteilung nach Box-Muller.
export function zufall(saat) {
  let a = saat >>> 0;
  const gleich = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  let rest = null;
  const normal = () => {
    if (rest !== null) { const r = rest; rest = null; return r; }
    let u = 0;
    while (u === 0) u = gleich();
    const v = gleich(), r = Math.sqrt(-2 * Math.log(u));
    rest = r * Math.sin(2 * Math.PI * v);
    return r * Math.cos(2 * Math.PI * v);
  };
  return { gleich, normal, zwischen: (lo, hi) => lo + (hi - lo) * gleich() };
}
