"""Auswertung der Messkette: Umtastung, FFT, 1×-Anteil, Genauigkeit (numpy)."""
import numpy as np

UMDREHUNGEN = 16
PUNKTE = 64
ANTEIL_MIN = 0.8
BETRAG_STREUUNG = 0.05
WINKEL_STREUUNG = 5.0
UNTERGRENZE = 0.002


def umtasten(sig, fs, marken, R, P):
    """Je Umdrehung r die Zeiten t0 + (t1-t0)·p/P, linear zwischen den Abtastwerten."""
    marken = np.asarray(marken, dtype=float)
    t0, t1 = marken[:R, None], marken[1:R + 1, None]
    t = t0 + (t1 - t0) * np.arange(P)[None, :] / P
    return np.interp((t * fs).ravel(), np.arange(len(sig)), sig)


def auswerten(signale, fs, marken):
    R = min(UMDREHUNGEN, len(marken) - 1)
    zeiger, spektren, gesamt, e1, e_ges = [], [], [], 0.0, 0.0
    for s in signale:
        x = umtasten(np.asarray(s, dtype=float), fs, marken, R, PUNKTE)
        X = np.fft.rfft(x) * 2.0 / len(x)
        e1 += abs(X[R]) ** 2
        e_ges += (np.abs(X[1:]) ** 2).sum()
        zeiger.append(np.conj(X[R]) / np.sqrt(2.0))
        sp = np.abs(X) / np.sqrt(2.0)
        sp[0] = abs(X[0]) / 2.0
        spektren.append(sp)
        gesamt.append(np.sqrt((np.abs(X[1:]) ** 2).sum() / 2.0))
    m = np.asarray(marken[:R + 1], dtype=float)
    n_je = 60.0 / np.diff(m)
    drehzahl = {"mittel": 60.0 * R / (m[-1] - m[0]), "min": float(n_je.min()), "max": float(n_je.max())}
    return {"zeiger": np.array(zeiger), "spektren": np.array(spektren),
            "anteil": e1 / e_ges if e_ges > 0 else 1.0, "gesamt": np.array(gesamt), "drehzahl": drehzahl}


def winkel(z):
    return np.degrees(np.arctan2(z.imag, z.real)) % 360.0


def winkel_abstand(a, b):
    return abs((a - b + 180.0) % 360.0 - 180.0)


def genauigkeit(liste):
    """liste: Messungen × Kanäle (komplex). Mittel, größte Abweichungen, stabil."""
    z = np.asarray(liste, dtype=complex)
    mittel = z.mean(axis=0)
    kan = []
    for s in range(z.shape[1]):
        m, b = mittel[s], abs(mittel[s])
        dB = np.max(np.abs(np.abs(z[:, s]) - b))
        dW = max(winkel_abstand(winkel(x), winkel(m)) for x in z[:, s])
        absolut = np.max(np.abs(z[:, s] - m))
        stabil = bool(absolut <= UNTERGRENZE or (dB <= BETRAG_STREUUNG * b and dW <= WINKEL_STREUUNG))
        kan.append((dB / b if b > 0 else 0.0, dW, stabil))
    return {"mittel": mittel, "betragAbw": [k[0] for k in kan], "winkelAbw": [k[1] for k in kan],
            "stabil": all(k[2] for k in kan)}
