"""Lineare Gleichungen für die Referenz: nur numpy, keine Handarbeit."""
import numpy as np


def loese(A, b):
    """Löst A·x ≈ b: n>m kleinste Quadrate, n=m exakt, n<m wie loese_gewichtet (w=1)."""
    return loese_gewichtet(A, b, None)


def loese_gewichtet(A, b, w):
    """n>m: lstsq (Gewichte ohne Wirkung); n=m: solve; n<m: x = W·Aᴴ·(A·W·Aᴴ)⁻¹·b."""
    A = np.asarray(A, dtype=complex)
    b = np.asarray(b, dtype=complex)
    n, m = A.shape
    if n > m:
        return np.linalg.lstsq(A, b, rcond=None)[0]
    if n == m:
        return np.linalg.solve(A, b)
    W = np.diag(np.ones(m) if w is None else np.asarray(w, dtype=float))
    Ah = A.conj().T
    y = np.linalg.solve(A @ W @ Ah, b)
    return W @ Ah @ y


def pseudoinverse(A, w):
    """Pseudoinverse (m×n) im Sinn von loese_gewichtet: Lösung für b = Einheitsvektoren."""
    n = np.asarray(A).shape[0]
    return loese_gewichtet(A, np.eye(n, dtype=complex), w)
