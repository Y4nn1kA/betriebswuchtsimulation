"""Zulässige Restunwucht, Ziel, Urteil, Zielkreise (numpy)."""
import numpy as np
import rotor as R
from lineares import pseudoinverse

ZIELKREIS_MIN = 0.01


def zul_restunwucht(G, m, n):
    return 1000.0 * G * m / R.omega(n)


def aufteilen_lager(Uper, zS):
    a = Uper * (R.L - zS) / R.L
    b = Uper * zS / R.L
    return [float(np.clip(a, 0.3 * Uper, 0.7 * Uper)), float(np.clip(b, 0.3 * Uper, 0.7 * Uper))]


def hebel_matrix(k):
    z = np.array([s["z"] for s in k["scheiben"]], dtype=float)
    return np.vstack([(R.L - z) / R.L, z / R.L])


def massen_gewichte(k):
    return np.array([R.lochkreisradius(s["D"]) ** 2 for s in k["scheiben"]])


def gamma_matrix(alpha, k):
    return hebel_matrix(k) @ pseudoinverse(alpha, massen_gewichte(k))


def ziel(k, n, G):
    me = R.masseneigenschaften(k)
    Uper = zul_restunwucht(G, me["m"], n)
    UA, UB = aufteilen_lager(Uper, me["zS"])
    P = hebel_matrix(k)
    mz = len(k["scheiben"])
    je = [min(UA / max(P[0, j], 1e-9), UB / max(P[1, j], 1e-9)) / mz for j in range(mz)]
    return {"m": me["m"], "zS": me["zS"], "Uper": Uper, "UperLager": [UA, UB], "UperEbene": je}


def urteil(alpha, A, k, zw):
    b = gamma_matrix(alpha, k) @ np.asarray(A, dtype=complex)
    v = np.abs(b) / np.array(zw["UperLager"])
    return {"restLager": b, "verhaeltnis": v, "erreicht": bool(np.all(v <= 1))}


def zielkreise(k, n, zw, alpha=None):
    """Innerer Zielkreis: Σ_s |Γ_ts|·r_s ≤ U_per,t, Form aus dem Modell-β, Faktor c ≤ 1."""
    beta = R.modell_einfluss(k, n, [0, R.L])
    U = np.array(zw["UperLager"])
    w = np.abs(beta) @ U
    if alpha is None:
        alpha = R.modell_einfluss(k, n)
    G = np.abs(gamma_matrix(np.asarray(alpha, dtype=complex), k))
    c = min(1.0, float(np.min(U / (G @ w))))
    return w * c


def drehzahl_bereich(k, G):
    n_max = R.drehzahl_obergrenze(k)
    for n in range(600, n_max + 1, 100):
        if zielkreise(k, n, ziel(k, n, G)).min() >= ZIELKREIS_MIN:
            return [n, n_max]
    return None
