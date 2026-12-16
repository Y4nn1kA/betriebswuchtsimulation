// Kleine komplexe lineare Algebra für 1 bis 4 Messstellen und 1 bis 3 Ebenen.
// Matrizen sind Arrays von Zeilen, Einträge {re, im}.
import { C, add, sub, mul, div, konj, betrag, NULL } from './komplex.js';

export const zeilen = (A) => A.length;
export const spalten = (A) => A[0].length;

export function matVek(A, x) {
  return A.map((z) => z.reduce((s, a, j) => add(s, mul(a, x[j])), NULL));
}

export function matMat(A, B) {
  return A.map((z) => B[0].map((_, j) => z.reduce((s, a, k) => add(s, mul(a, B[k][j])), NULL)));
}

export const adjungiert = (A) => A[0].map((_, j) => A.map((z) => konj(z[j])));

/** Löst A·x = b (quadratisch) per Gauß mit Spaltenpivot. */
export function loese(A, b) {
  const n = A.length;
  const M = A.map((z, i) => [...z, b[i]]);
  for (let k = 0; k < n; k++) {
    let p = k;
    for (let i = k + 1; i < n; i++) if (betrag(M[i][k]) > betrag(M[p][k])) p = i;
    if (betrag(M[p][k]) === 0) throw new Error('Matrix singulär');
    [M[k], M[p]] = [M[p], M[k]];
    for (let i = k + 1; i < n; i++) {
      const f = div(M[i][k], M[k][k]);
      for (let j = k; j <= n; j++) M[i][j] = sub(M[i][j], mul(f, M[k][j]));
    }
  }
  const x = new Array(n);
  for (let i = n - 1; i >= 0; i--) {
    let s = M[i][n];
    for (let j = i + 1; j < n; j++) s = sub(s, mul(M[i][j], x[j]));
    x[i] = div(s, M[i][i]);
  }
  return x;
}

/**
 * Lösung von A·x ≈ b mit Gewichten w (Länge Spalten, positiv):
 * n ≥ m: kleinste Quadrate (Normalgleichungen AᴴA·x = Aᴴb; die Gewichte spielen keine Rolle).
 * n < m: unter allen exakten Lösungen die mit kleinstem Σ|x_j|²/w_j
 *        (x = W·Aᴴ·(A·W·Aᴴ)⁻¹·b, W = diag(w)).
 */
export function loeseAllgemein(A, b, w = null) {
  const n = A.length, m = A[0].length;
  if (b.length !== n) throw new Error('Länge von b passt nicht');
  if (n >= m) {
    if (n === m) return loese(A, b);
    const Ah = adjungiert(A);
    return loese(matMat(Ah, A), matVek(Ah, b));
  }
  const gew = w ?? new Array(m).fill(1);
  const AW = A.map((z) => z.map((a, j) => C(a.re * gew[j], a.im * gew[j])));
  const y = loese(matMat(AW, adjungiert(A)), b);
  return matVek(adjungiert(AW), y);
}

/** Pseudoinverse im Sinn von loeseAllgemein: Matrix m×n, Spalte i = Lösung für b = e_i. */
export function pseudoInverse(A, w = null) {
  const n = A.length;
  const sp = [];
  for (let i = 0; i < n; i++) sp.push(loeseAllgemein(A, A.map((_, k) => C(k === i ? 1 : 0)), w));
  return sp[0].map((_, r) => sp.map((s) => s[r]));
}

/** Konditionszahl (2-Norm) für n×m mit min(n, m) ≤ 2 über die Eigenwerte der 2×2-Gram-Matrix. */
export function kondition(A) {
  const n = A.length, m = A[0].length;
  const G = n <= m ? matMat(A, adjungiert(A)) : matMat(adjungiert(A), A);
  if (G.length === 1) return 1;
  if (G.length !== 2) throw new Error('kondition: nur bis Rang 2');
  const a = G[0][0].re, d = G[1][1].re, b = betrag(G[0][1]);
  const sp = (a + d) / 2, r = Math.hypot((a - d) / 2, b);
  const lmin = sp - r, lmax = sp + r;
  return lmin <= 0 ? Infinity : Math.sqrt(lmax / lmin);
}
