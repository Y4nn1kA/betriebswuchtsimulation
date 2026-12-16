"""Ausgleichsart Löcher: Zerlegung, Massenkasten 1-2-5, Brute-Force-Planung (numpy)."""
import itertools
import numpy as np
import rotor as R

STAPEL = 3
TEIL = 360.0 / R.LOCHZAHL


def _einheit(loch0):
    """Einheitszeiger von Loch (0-basiert)."""
    return np.exp(1j * np.radians(loch0 * TEIL))


def zerlegen(U, r):
    """Auf die zwei Nachbarlöcher h, h+1 zerlegt: reelles 2×2-System, Massen in g."""
    U = complex(U)
    if abs(U) == 0:
        return []
    w = np.degrees(np.arctan2(U.imag, U.real)) % 360.0
    h = int(np.floor(w / TEIL + 1e-12)) % R.LOCHZAHL
    e0, e1 = _einheit(h), _einheit(h + 1)
    M = np.array([[e0.real, e1.real], [e0.imag, e1.imag]])
    a, b = np.linalg.solve(M, [U.real, U.imag])
    return [{"loch": h + 1, "masse": a / r}, {"loch": (h + 1) % R.LOCHZAHL + 1, "masse": b / r}]


def kasten(w_min_grenze, m_max):
    """Reihe 1-2-5: größtes Glied ≤ Grenze als Start, aufwärts bis 3 Stück ≥ m_max."""
    e0 = int(np.floor(np.log10(w_min_grenze) + 1e-12))
    reihe = [float("%.3g" % (f * 10.0 ** e)) for e in range(e0 - 1, e0 + 60) for f in (1, 2, 5)]
    start = max(i for i, v in enumerate(reihe) if v <= w_min_grenze * (1 + 1e-9))
    aus = [reihe[start]]
    for v in reihe[start + 1:]:
        aus.append(v)
        if STAPEL * v >= m_max:
            break
    return aus


def _summen(kast):
    """Alle Summen von 0 bis 3 Gewichten (Mehrfachmenge) aus dem Kasten."""
    s = [sum(c) for k in range(STAPEL + 1) for c in itertools.combinations_with_replacement(kast, k)]
    return np.unique(np.array(s))


def planen_rest(U, r, kast):
    """Kleinster Betrag des Rests über alle Kandidaten (leere Scheibe, Paare nach Spezifikation)."""
    U = complex(U)
    w = np.degrees(np.arctan2(U.imag, U.real)) % 360.0
    h = int(np.floor(w / TEIL + 1e-12)) % R.LOCHZAHL
    s = _summen(kast)
    besten = np.inf
    for p, q in [(h, h + 1), (h - 1, h), (h + 1, h + 2)]:
        ep, eq = r * _einheit(p % R.LOCHZAHL), r * _einheit(q % R.LOCHZAHL)
        rest = U - s[:, None] * ep - s[None, :] * eq
        besten = min(besten, np.abs(rest).min())
    return besten
