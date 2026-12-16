"""Einflusskoeffizientenverfahren: Spalten, Ausgleich, Vorhersage, Probemasse (numpy)."""
import numpy as np
from lineares import loese_gewichtet
from toleranz import massen_gewichte, ZIELKREIS_MIN
from messkette import winkel, winkel_abstand


def einfluss_spalte(A0, Aj, T):
    return (np.asarray(Aj, dtype=complex) - np.asarray(A0, dtype=complex)) / T


def ausgleich(alpha, A0, k):
    """U aus α·U = −A0; Methode nach Zeilen/Spalten, Rest = A0 + α·U."""
    alpha = np.asarray(alpha, dtype=complex)
    A0 = np.asarray(A0, dtype=complex)
    n, m = alpha.shape
    U = loese_gewichtet(alpha, -A0, massen_gewichte(k))
    methode = "kleinste Quadrate" if n > m else ("exakt" if n == m else "kleinste Quadratsumme der Massen")
    return {"U": U, "methode": methode, "rest": A0 + alpha @ U}


def vorhersage(A, alpha, dU):
    return np.asarray(A, dtype=complex) + np.asarray(alpha) @ np.asarray(dU)


def wirkung_erfuellt(A0, A1):
    """Wirkung: an einer Messstelle mit |A1 − A0| ≥ 0,01 mm/s Betrag ±30 % oder Phase ≥ 30°."""
    for a0, a1 in zip(A0, A1):
        b0 = abs(a0)
        rel = (abs(a1) - b0) / b0 if b0 > 0 else np.inf
        if abs(a1 - a0) >= ZIELKREIS_MIN and (abs(rel) >= 0.3 or winkel_abstand(winkel(a1), winkel(a0)) >= 30.0):
            return True
    return False


def probemasse_betrag(alpha_modell, A0, j):
    """Verschiebung um den größten Urlaufzeiger an der Messstelle mit der stärksten Wirkung."""
    A0 = np.asarray(A0)
    spalte = np.abs(np.asarray(alpha_modell)[:, j])
    return float(np.max(np.abs(A0)) / np.max(spalte))
