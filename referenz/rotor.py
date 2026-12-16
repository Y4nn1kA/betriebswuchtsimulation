"""Starrer Rotor auf zwei Lagern: Masse, Einfluss, Resonanzen (numpy, unabhängig vom JS-Kern)."""
import numpy as np

L = 600.0          # Lagerabstand (mm)
WELLE_D = 50.0
UEBERSTAND = 60.0
SCHEIBE_B = 25.0
RHO = 7850.0
E_MODUL = 2.1e11
K_LAGER = 1.0e7
D_LAGER = 2000.0
LOCHZAHL = 12
N_OBEN = 6000
N_SCHRITT = 100


def omega(n):
    return 2.0 * np.pi * n / 60.0


def lochkreisradius(D):
    return D / 2.0 - 20.0


def loch_winkel(h):
    """Winkel von Loch h (1 bis 12) in Grad."""
    return (h - 1) * 360.0 / LOCHZAHL


def _teil(d_mm, laenge_mm, z):
    """Vollzylinder: Masse, Lage, Trägheitsmomente (kg, mm, kg·m²)."""
    r, l = d_mm / 2e3, laenge_mm * 1e-3
    m = RHO * np.pi * r * r * l
    return m, z, m * (3 * r * r + l * l) / 12.0, m * r * r / 2.0


def masseneigenschaften(k):
    teile = [_teil(WELLE_D, L + 2 * UEBERSTAND, L / 2.0)]
    teile += [_teil(s["D"], SCHEIBE_B, s["z"]) for s in k["scheiben"]]
    m_, z_, jt_, jp_ = (np.array(x) for x in zip(*teile))
    m = m_.sum()
    zS = (m_ * z_).sum() / m
    jt = (jt_ + m_ * ((z_ - zS) * 1e-3) ** 2).sum()
    return {"m": m, "zS": zS, "jt": jt, "jp": jp_.sum()}


def _lager(zS):
    """Lagerabstände zum Schwerpunkt (m) und Matrizen K, D in (Verschiebung, Kippung)."""
    a = np.array([(0 - zS) * 1e-3, (L - zS) * 1e-3])
    def mat(c):
        return sum(c * np.outer([1, ai], [1, ai]) for ai in a)
    return a, mat(K_LAGER), mat(D_LAGER)


def modell_einfluss(k, n, ebenen_z=None):
    """Einflussmatrix 2×m (mm/s eff je g·mm), Phase nacheilend (A = conj(H)·U)."""
    ebenen_z = np.array([s["z"] for s in k["scheiben"]] if ebenen_z is None else ebenen_z, dtype=float)
    me = masseneigenschaften(k)
    a, K, D = _lager(me["zS"])
    W = omega(n)
    S = K - W * W * np.diag([me["m"], me["jt"] - me["jp"]]) + 1j * W * D
    hebel = (ebenen_z - me["zS"]) * 1e-3
    F = W * W * 1e-6 * np.vstack([np.ones_like(hebel), hebel])
    x = np.linalg.solve(S, F.astype(complex))           # 2×m
    weg = np.vstack([x[0] + x[1] * ai for ai in a])      # m
    return np.conj(1j * W * weg) * 1e3 / np.sqrt(2.0)


def resonanzen(k):
    me = masseneigenschaften(k)
    _, K, _ = _lager(me["zS"])
    M = np.diag([me["m"], me["jt"] - me["jp"]])
    lam = np.linalg.eigvals(np.linalg.solve(M, K))       # K·x = λ·M·x
    lam = np.sort(lam.real[lam.real > 0])
    zu_n = lambda l: np.sqrt(l) * 60.0 / (2 * np.pi)
    starr = zu_n(lam)
    EI = E_MODUL * np.pi * (WELLE_D * 1e-3) ** 4 / 64.0
    Lm = L * 1e-3
    mu = RHO * np.pi * (WELLE_D / 2e3) ** 2
    flex = 1.0 / ((np.pi / Lm) ** 4 * EI / mu)           # = 1/ω² der Welle allein
    for s in k["scheiben"]:
        x = s["z"] * 1e-3
        ms = RHO * np.pi * (s["D"] / 2e3) ** 2 * SCHEIBE_B * 1e-3
        flex += ms * x * x * (Lm - x) ** 2 / (3 * EI * Lm)
    w_starr = starr[0] * 2 * np.pi / 60.0
    w_bieg = 1.0 / np.sqrt(flex + 1.0 / w_starr ** 2)    # Dunkerley in Reihe mit den Lagern
    return {"starr": starr, "biegung": zu_n(1.0 / flex), "biegungMitLagern": w_bieg * 60 / (2 * np.pi)}


def drehzahl_obergrenze(k):
    r = resonanzen(k)
    tief = min(r["starr"].min(), r["biegungMitLagern"])
    return int(min(N_OBEN, np.floor(0.5 * tief / N_SCHRITT) * N_SCHRITT))
