"""Vergleich der Python-Referenz (numpy) mit den JS-Ergebnissen aus faelle.json.

Maß: |Ist - Soll| <= TOL * Skala. Skala = größter Betrag im verglichenen Vektor oder in der
Matrix (bzw. bei Resten die Größe der Eingangsgröße). Das ist die normweise relative
Abweichung: Einträge nahe null (z. B. 1e-20 neben 1e-4) dürfen durch Auslöschung nur im
Rahmen der Rechengenauigkeit des größten Eintrags abweichen, große Einträge müssen auf
1e-9 relativ stimmen. Ganzzahlen, Bool und Text werden exakt verglichen.
"""
import json
import os
import unittest
import numpy as np
import rotor as R
import toleranz as T
import messkette as M
import wuchten as W
import loecher as Lo

TOL = 1e-9
DATEI = os.path.join(os.path.dirname(os.path.abspath(__file__)), "faelle.json")
MAX = {}   # größte normweise Abweichung je Abschnitt


def kz(x):
    """JSON-Paare [re, im] (beliebig verschachtelt) in komplexes numpy-Feld."""
    a = np.array(x, dtype=float)
    return a[..., 0] + 1j * a[..., 1]


class Basis(unittest.TestCase):
    abschnitt = ""

    @classmethod
    def setUpClass(cls):
        with open(DATEI, encoding="utf-8") as f:
            cls.d = json.load(f)

    def nah(self, ist, soll, skala=None, was=""):
        ist, soll = np.asarray(ist), np.asarray(soll)
        self.assertEqual(ist.shape, soll.shape, was)
        if soll.size == 0:
            return
        sk = float(np.max(np.abs(soll))) if skala is None else float(skala)
        sk = max(sk, 1e-300)
        abw = float(np.max(np.abs(ist - soll))) / sk
        MAX[self.abschnitt] = max(MAX.get(self.abschnitt, 0.0), abw)
        self.assertLessEqual(abw, TOL, "%s: Abweichung %.3g" % (was, abw))


class TestModell(Basis):
    abschnitt = "modell"

    def test_maschine(self):
        m = self.d["maschine"]
        self.assertEqual((m["L"], m["wellenD"], m["wellenUeberstand"], m["scheibenB"], m["rho"], m["E"],
                          m["kLager"], m["dLager"], m["lochzahl"]),
                         (R.L, R.WELLE_D, R.UEBERSTAND, R.SCHEIBE_B, R.RHO, R.E_MODUL, R.K_LAGER, R.D_LAGER, R.LOCHZAHL))

    def test_modell(self):
        for f in self.d["modell"]:
            k = f["konfig"]
            me = R.masseneigenschaften(k)
            for s in ("m", "zS", "jt", "jp"):
                self.nah(me[s], f["masse"][s], was="masse " + s)
            r = R.resonanzen(k)
            self.nah(r["starr"], f["resonanzen"]["starr"], was="starr")
            self.nah(r["biegung"], f["resonanzen"]["biegung"], was="biegung")
            self.nah(r["biegungMitLagern"], f["resonanzen"]["biegungMitLagern"], was="mitLagern")
            self.assertEqual(R.drehzahl_obergrenze(k), f["nMax"])
            for b in f["bereiche"]:
                self.assertEqual(T.drehzahl_bereich(k, b["G"]), b["bereich"], str(b["G"]))
            for e in f["einfluss"]:
                self.nah(R.modell_einfluss(k, e["n"]), kz(e["alpha"]), was="alpha n=%s" % e["n"])
                self.nah(R.modell_einfluss(k, e["n"], [0, R.L]), kz(e["beta"]), was="beta n=%s" % e["n"])


class TestToleranz(Basis):
    abschnitt = "toleranz"

    def test_toleranz(self):
        for f in self.d["toleranz"]:
            k, n, G = f["konfig"], f["n"], f["G"]
            z = T.ziel(k, n, G)
            for s in ("m", "zS", "Uper"):
                self.nah(z[s], f["ziel"][s], was=s)
            self.nah(z["UperLager"], f["ziel"]["UperLager"], was="UperLager")
            self.nah(z["UperEbene"], f["ziel"]["UperEbene"], was="UperEbene")
            self.nah(T.zielkreise(k, n, z), f["zielkreise"], was="zielkreise")
            self.nah(T.zielkreise(k, n, z, kz(f["aMess"])), f["zielkreiseMess"], was="zielkreise gemessen")
            alpha = kz(f["alpha"])
            self.nah(R.modell_einfluss(k, n), alpha, was="alpha")
            self.nah(T.gamma_matrix(alpha, k), kz(f["gamma"]), was="gamma")
            u = T.urteil(alpha, kz(f["A"]), k, z)
            self.nah(u["restLager"], kz(f["urteil"]["restLager"]), was="restLager")
            self.nah(u["verhaeltnis"], f["urteil"]["verhaeltnis"], was="verhaeltnis")
            self.assertEqual(u["erreicht"], f["urteil"]["erreicht"])


class TestMesskette(Basis):
    abschnitt = "messkette"

    def test_messkette(self):
        for f in self.d["messkette"]:
            e = M.auswerten(f["signale"], f["fs"], f["marken"])
            self.nah(e["zeiger"], kz(f["zeiger"]), was="zeiger")
            self.nah(e["anteil"], f["anteil"], was="anteil")
            self.nah(e["gesamt"], np.array(f["gesamt"]), was="gesamt")
            self.nah([e["drehzahl"][x] for x in ("mittel", "min", "max")], [f["drehzahl"][x] for x in ("mittel", "min", "max")], was="drehzahl")
            self.nah(e["spektren"][:, :200], np.array(f["spektrum"]), was="spektrum")


class TestGenauigkeit(Basis):
    abschnitt = "genauigkeit"

    def test_genauigkeit(self):
        for f in self.d["genauigkeit"]:
            g = M.genauigkeit(kz(f["zeiger"]))
            self.assertEqual(g["stabil"], f["stabil"])
            self.nah(g["mittel"], kz(f["mittel"]), was="mittel")
            self.nah(g["betragAbw"], f["betragAbw"], was="betragAbw")
            self.nah(g["winkelAbw"], f["winkelAbw"], was="winkelAbw")


class TestWuchten(Basis):
    abschnitt = "wuchten"

    def test_wuchten(self):
        for f in self.d["wuchten"]:
            k, A0 = f["konfig"], kz(f["A0"])
            sk0 = np.max(np.abs(A0))
            spalten = []
            for p in f["probe"]:
                sp = W.einfluss_spalte(A0, kz(p["A1"]), kz(p["T"]))
                self.nah(sp, kz(p["spalte"]), was="spalte")
                self.assertEqual(W.wirkung_erfuellt(A0, kz(p["A1"])), p["wirkung"])
                spalten.append(sp)
            alpha = np.array(spalten).T
            e = W.ausgleich(alpha, A0, k)
            self.assertEqual(e["methode"], f["methode"])
            self.nah(e["U"], kz(f["U"]), was="U")
            # Rest ist Auslöschung A0 + α·U: Skala = |A0|, nicht der Rest selbst
            self.nah(e["rest"], kz(f["rest"]), skala=sk0, was="rest")
            am = R.modell_einfluss(k, 1700)
            self.nah(am, kz(f["alphaModell"]), was="alphaModell")
            for j in range(len(k["scheiben"])):
                self.nah(W.probemasse_betrag(am, A0, j), f["probemasse"][j], was="probemasse")


class TestLoecher(Basis):
    abschnitt = "loecher"

    def test_loecher(self):
        n = 0
        for f in self.d["loecher"]:
            if f["kastenGrenzen"] is not None:
                g, m = f["kastenGrenzen"]
                self.nah(Lo.kasten(g, m), f["kasten"], was="kasten %s" % f["kastenGrenzen"])
                continue
            U, r = complex(*f["U"]), f["r"]
            z = Lo.zerlegen(U, r)
            self.assertEqual([x["loch"] for x in z], [x["loch"] for x in f["zerlegt"]])
            self.nah([x["masse"] for x in z], [x["masse"] for x in f["zerlegt"]], was="zerlegt")
            # Planung: nur der Betrag des Rests (bei Gleichstand ist die Belegung mehrdeutig)
            rest = Lo.planen_rest(U, r, f["kasten"])
            self.nah(rest, abs(complex(*f["rest"])), skala=abs(U), was="rest")
            n += 1
        self.assertEqual(n, 40)


class TestAblauf(Basis):
    abschnitt = "ablauf"

    def test_ablauf(self):
        for f in self.d["ablauf"]:
            k, lf = f["konfig"], f["laeufe"]
            zw = T.ziel(k, f["n"], f["G"])
            self.nah(zw["UperLager"], f["ziel"]["UperLager"], was="ziel")
            A0 = kz(lf[0]["mittel"])
            spalten = {}
            for l in lf:                       # je Ebene zählt der letzte Probelauf
                if l["art"] == "probelauf":
                    j = l["ebene"]
                    spalten[j] = W.einfluss_spalte(A0, kz(l["mittel"]), complex(*l["summen"][j]))
            alpha = np.array([spalten[j] for j in sorted(spalten)]).T
            self.nah(alpha, kz(f["alpha"]), was="alpha")
            alt, aref = np.zeros(len(k["scheiben"]), dtype=complex), A0
            for l in lf:
                if l["art"] not in ("kontrolllauf", "korrekturlauf"):
                    continue
                neu = kz(l["summen"])
                pred = W.vorhersage(aref, alpha, neu - alt)
                self.nah(pred, kz(l["vorhersage"]), was="vorhersage")
                mess = kz(l["mittel"])
                u = T.urteil(alpha, mess, k, zw)
                self.nah(u["verhaeltnis"], l["urteil"]["verhaeltnis"], was="verhaeltnis")
                self.assertEqual(u["erreicht"], l["urteil"]["erreicht"])
                alt, aref = neu, mess


def tearDownModule():
    print("\nGrößte normweise Abweichung je Abschnitt:")
    for k, v in sorted(MAX.items()):
        print("  %-12s %.2e" % (k, v))


if __name__ == "__main__":
    unittest.main()
