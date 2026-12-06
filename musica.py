#!/usr/bin/env python3
"""Música de fondo (pianito alegre generado por código, 100% propio) + efectos
de sonido sincronizados + voz, todo mezclado en un solo audio.

Uso: python3 musica.py panqueques-platano [--bpm 116] [--vol 0.22] [--semilla 3]
Lee salida/<receta>-guion.json y salida/<receta>-voz.wav (si existe)
Escribe salida/<receta>-mezcla.wav
"""
import argparse, json, os
import numpy as np, soundfile as sf

SR = 44100
RAIZ = os.path.dirname(os.path.abspath(__file__))


def nota(midi):
    return 440.0 * 2 ** ((midi - 69) / 12)


def piano(f, dur, vel=1.0):
    """Piano sencillo: armónicos con caída exponencial + ataque suave."""
    n = int(dur * SR); t = np.arange(n) / SR
    s = np.zeros(n)
    for h, a in [(1, 1.0), (2, 0.45), (3, 0.22), (4, 0.12), (5, 0.06)]:
        s += a * np.sin(2 * np.pi * f * h * t * (1 + 0.0004 * h)) * np.exp(-t * (2.2 + h * 1.3))
    ataque = np.minimum(1, t / 0.004)
    salida = np.minimum(1, (dur - t) / 0.03).clip(0, 1)
    return s * ataque * salida * vel * 0.25


def pluck(f, dur, vel=1.0):
    """Bajo redondo tipo pizzicato."""
    n = int(dur * SR); t = np.arange(n) / SR
    s = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(4 * np.pi * f * t)
    return s * np.exp(-t * 5) * np.minimum(1, t / 0.006) * vel * 0.32


def ruido(dur, decay, seed):
    r = np.random.default_rng(seed)
    n = int(dur * SR); t = np.arange(n) / SR
    return r.standard_normal(n) * np.exp(-t * decay)


def pasa_altos(x, k=0.85):
    y = np.copy(x); y[1:] = x[1:] - k * x[:-1]
    return y


def suave(x, k=0.2):
    y = np.copy(x)
    for i in range(1, len(x)):
        y[i] = y[i - 1] + k * (x[i] - y[i - 1])
    return y


def poner(buf, clip, t):
    i = int(t * SR)
    if i >= len(buf) or i < 0: return
    j = min(len(buf), i + len(clip))
    buf[i:j] += clip[: j - i]


def xilofono(f, dur, vel=1.0):
    """Xilófono/glockenspiel: brillante, ataque rápido, caída corta."""
    n = int(dur * SR); t = np.arange(n) / SR
    s = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * f * 3.93 * t) * np.exp(-t * 18) + 0.12 * np.sin(2 * np.pi * f * 9.2 * t) * np.exp(-t * 40)
    return s * np.exp(-t * 7) * np.minimum(1, t / 0.002) * vel * 0.3


def palmada(seed):
    r = ruido(0.12, 30, seed)
    r = pasa_altos(r, 0.7)
    return (r + 0.6 * np.roll(r, int(0.008 * SR)) + 0.4 * np.roll(r, int(0.016 * SR))) * 0.12


def bombo():
    n = int(0.25 * SR); t = np.arange(n) / SR
    f = 50 + 90 * np.exp(-t * 30)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 14) * 0.5


# melodía fija y pegajosa en Do mayor: (compás, tiempo, nota MIDI, duración en tiempos)
MELODIA = []
for c, fr in enumerate([
    [(0, 76), (.5, 79), (1, 84), (1.5, 79), (2, 81), (2.5, 79), (3, 76)],
    [(0, 77), (.5, 81), (1, 84), (1.5, 81), (2, 79), (3, 76)],
    [(0, 74), (.5, 79), (1, 83), (1.5, 79), (2, 81), (2.5, 79), (3, 77), (3.5, 74)],
    [(0, 76), (1, 72), (2, 79), (2.5, 81), (3, 79)],
    [(0, 81), (.5, 84), (1, 88), (1.5, 84), (2, 83), (2.5, 81), (3, 79)],
    [(0, 77), (.5, 81), (1, 84), (1.5, 86), (2, 84), (3, 81)],
    [(0, 83), (.5, 86), (1, 79), (1.5, 83), (2, 86), (2.5, 84), (3, 83), (3.5, 79)],
    [(0, 84), (1, 79), (1.5, 81), (2, 84)],
]):
    MELODIA += [(c, b, m) for b, m in fr]
ACORDES = [[60, 64, 67], [65, 69, 72], [67, 71, 74], [60, 64, 67], [57, 60, 64], [65, 69, 72], [67, 71, 74], [60, 64, 67]]
RAICES = [36, 41, 43, 36, 45, 41, 43, 36]


def componer(dur, bpm, semilla):
    """Tema alegre: xilófono + piano, bajo saltarín, palmas en 2 y 4."""
    beat = 60 / bpm
    buf = np.zeros(int((dur + 2) * SR))
    compas = 0; t = 0.0
    while t < dur + 1:
        c = compas % 8
        intro = compas == 0  # primer compás más ligero
        # bajo saltarín: tónica-octava
        for b, m in [(0, RAICES[c]), (1, RAICES[c] + 12), (2, RAICES[c] + 7), (3, RAICES[c] + 12)]:
            poner(buf, pluck(nota(m), beat * 0.7, 0.9), t + b * beat)
        # acordes de "ukulele" en contratiempos
        for b in (0.5, 1.5, 2.5, 3.5):
            for j, m in enumerate(ACORDES[c]):
                poner(buf, piano(nota(m), beat * 0.35, 0.28), t + b * beat + j * 0.008)
        # melodía (xilófono + piano doblado)
        if not intro:
            for cc, b, m in MELODIA:
                if cc == c:
                    poner(buf, xilofono(nota(m), beat * 1.2, 0.9), t + b * beat)
                    poner(buf, piano(nota(m - 12), beat * 0.9, 0.35), t + b * beat)
        # batería suave
        for b in (0, 2):
            poner(buf, bombo(), t + b * beat)
        if not intro:
            for b in (1, 3):
                poner(buf, palmada(compas * 4 + b), t + b * beat)
        for b in np.arange(0, 4, 0.5):
            poner(buf, pasa_altos(ruido(0.04, 90, int(b * 10 + compas))) * (0.05 if b % 1 else 0.03), t + b * beat)
        t += 4 * beat; compas += 1
    return buf[: int(dur * SR)]


# ---------- efectos de sonido ----------
def sfx_ding():
    return piano(nota(88), 0.6, 0.9) + piano(nota(93), 0.6, 0.5)

def sfx_pop():
    n = int(0.18 * SR); t = np.arange(n) / SR
    f = 380 * np.exp(-t * 18) + 120
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 22) * 0.7

def sfx_whoosh(dur=0.45):
    r = suave(ruido(dur, 0, 7), 0.08)
    n = len(r); env = np.sin(np.linspace(0, np.pi, n)) ** 2
    return r * env * 2.2

def sfx_rebobinar(dur):
    n = int(dur * SR); t = np.arange(n) / SR
    f = 900 + 1400 * t / dur
    tono = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.08
    return (tono + suave(ruido(dur, 0, 3), 0.3) * 0.25) * np.minimum(1, (dur - t) / 0.05)

def sfx_chisporroteo(dur):
    r = pasa_altos(ruido(dur, 0, 11), 0.95)
    rng = np.random.default_rng(5)
    crep = np.zeros(len(r)); idx = rng.integers(0, len(r), int(dur * 60)); crep[idx] = rng.uniform(0.3, 1, len(idx))
    env = np.minimum(1, np.arange(len(r)) / (0.3 * SR)) * np.minimum(1, (len(r) - np.arange(len(r))) / (0.3 * SR))
    return (r * 0.05 + pasa_altos(crep, 0.5) * 0.35) * env

def sfx_corte(seed):
    """Golpe de cuchillo sobre la tabla."""
    n = int(0.09 * SR); t = np.arange(n) / SR
    golpe = np.sin(2 * np.pi * 180 * t) * np.exp(-t * 60) * 0.5
    return golpe + pasa_altos(ruido(0.09, 80, 200 + seed), 0.6) * 0.25

def sfx_brillo():
    s = np.zeros(int(0.9 * SR))
    for i, m in enumerate([84, 88, 91, 96]):
        poner(s, piano(nota(m), 0.5, 0.5), i * 0.07)
    return s

def sfx_mezcla(dur):
    n = int(dur * SR); t = np.arange(n) / SR
    return suave(ruido(dur, 0, 13), 0.05) * (0.6 + 0.4 * np.sin(2 * np.pi * 2 * t)) * 0.5


def efectos(guion, dur):
    buf = np.zeros(int(dur * SR))
    for g in guion:
        a, t0, d = g["accion"], g["ini"], g["fin"] - g["ini"]
        if a == "hook":
            poner(buf, sfx_brillo(), t0 + 0.1)
            if "truenan" in g["texto"]:
                for n in range(6): poner(buf, pasa_altos(ruido(0.07, 45, 900 + n), 0.9) * 0.3, t0 + 0.9 + n * 0.28)
        elif a == "rewind": poner(buf, sfx_rebobinar(d), t0)
        elif a == "intro":
            poner(buf, sfx_whoosh(), t0)
            if "Cobija" in g["texto"]:
                for d0 in (0.3, 1.7, 3.7): poner(buf, sfx_ding(), t0 + d0 + 0.5)
        elif a == "galletas":
            for n in range(8): poner(buf, pasa_altos(ruido(0.06, 45, 2600 + n), 0.9) * 0.25, t0 + 0.4 + n * 0.45)
            poner(buf, sfx_mezcla(d - 4.5) * 0.5, t0 + 4)
        elif a == "crema": poner(buf, sfx_mezcla(d - 1.6) * 0.6, t0 + 0.3); poner(buf, sfx_brillo(), t0 + d - 1.2)
        elif a == "licuacr": poner(buf, sfx_pop() * 0.5, t0 + 0.5); poner(buf, suave(ruido(4.5, 0.3, 2300 + int(t0)), 0.6) * 0.25, t0 + 1.5); poner(buf, sfx_ding(), t0 + 6.0)
        elif a == "reposacr": poner(buf, sfx_whoosh(0.4) * 0.5, t0 + 0.6); poner(buf, sfx_ding() * 0.6, t0 + d - 1.0)
        elif a == "viertecr": poner(buf, sfx_chisporroteo(d - 3.2) * 0.6, t0 + 3.2)
        elif a == "voltecr": poner(buf, sfx_chisporroteo(d) * 0.5, t0); poner(buf, sfx_whoosh(0.5) * 0.8, t0 + 4.6); poner(buf, sfx_pop() * 0.8, t0 + 5.4)
        elif a == "rellenacr": poner(buf, sfx_mezcla(2.0) * 0.4, t0 + 0.4); poner(buf, sfx_whoosh(0.4) * 0.5, t0 + 3.4); poner(buf, sfx_pop() * 0.7, t0 + 5.2)
        elif a in ("cortacv", "picacv"):
            for k in range(int((d - 1.0) / 0.35)): poner(buf, sfx_corte(int(t0 * 10) + k) * 0.5, t0 + 0.5 + k * 0.35)
        elif a == "limoncv": poner(buf, sfx_mezcla(d - 1.5) * 0.35, t0 + 1.3)
        elif a == "reposacv": poner(buf, sfx_whoosh(0.5) * 0.6, t0 + 0.3); poner(buf, sfx_pop() * 0.9, t0 + 1.8); poner(buf, sfx_whoosh(0.5) * 0.6, t0 + d - 2.6); poner(buf, sfx_brillo(), t0 + d - 1.8)
        elif a == "mezclacv": poner(buf, sfx_mezcla(d - 3) * 0.5, t0 + 2.6); poner(buf, sfx_brillo(), t0 + d - 1.2)
        elif a == "caramelo": poner(buf, sfx_chisporroteo(d - 1) * 0.35, t0 + 0.5); poner(buf, sfx_brillo(), t0 + d - 2)
        elif a == "moldecar": poner(buf, sfx_mezcla(2.0) * 0.4, t0 + 0.9); poner(buf, sfx_whoosh(0.5) * 0.5, t0 + 3.5)
        elif a == "licuaflan": poner(buf, sfx_pop() * 0.5, t0 + 0.5); poner(buf, suave(ruido(4.5, 0.3, 2300 + int(t0)), 0.6) * 0.25, t0 + 1.5); poner(buf, sfx_ding(), t0 + 6.2)
        elif a == "viertefl": poner(buf, sfx_mezcla(2.4) * 0.4, t0 + 0.6); poner(buf, sfx_pop() * 0.5, t0 + 3.6)
        elif a == "horneafl": poner(buf, sfx_pop() * 0.6, t0 + 0.7); poner(buf, sfx_ding() * 0.6, t0 + d - 1.5)
        elif a == "enfriafl": poner(buf, sfx_whoosh(0.5) * 0.6, t0 + 1.1); poner(buf, sfx_pop() * 0.9, t0 + 3.3); poner(buf, sfx_brillo(), t0 + 3.5)
        elif a == "desmolda": poner(buf, sfx_whoosh(0.5) * 0.7, t0 + 2.7); poner(buf, sfx_pop() * 0.9, t0 + 4.2); poner(buf, sfx_brillo(), t0 + 4.4)
        elif a == "doracurry": poner(buf, sfx_chisporroteo(d - 0.4) * 0.8, t0 + 0.4)
        elif a == "sofricurry": poner(buf, sfx_chisporroteo(d - 1) * 0.6, t0 + 1.0)
        elif a == "tuestacurry": poner(buf, sfx_chisporroteo(d - 2.2) * 0.6, t0 + 2.2); poner(buf, sfx_brillo() * 0.5, t0 + 5.2)
        elif a == "cococurry": poner(buf, sfx_mezcla(d - 2) * 0.5, t0 + 2.0)
        elif a == "desgrana": poner(buf, sfx_corte(9) * 0.5, t0 + 1.5)
        elif a == "doraesq": poner(buf, sfx_chisporroteo(d - 4) * 0.8, t0 + 4.2)
        elif a == "hierveesq": poner(buf, sfx_mezcla(1.0) * 0.4, t0 + 0.3)
        elif a == "vasoesq":
            for k in range(4): poner(buf, sfx_pop() * 0.35, t0 + 3.6 + k * 0.95)
        elif a == "tiras": poner(buf, sfx_chisporroteo(d - 2.2) * 0.8, t0 + 2.2)
        elif a == "licuasopa": poner(buf, sfx_mezcla(4.0) * 0.8, t0 + 1.4)
        elif a == "friesopa": poner(buf, sfx_chisporroteo(d - 2.2) * 0.7, t0 + 2.2)
        elif a == "caldosopa": poner(buf, sfx_mezcla(1.2) * 0.4, t0 + 0.5)
        elif a == "sirvesopa": poner(buf, sfx_mezcla(1.4) * 0.4, t0 + 3.3)
        elif a == "mezclapf": poner(buf, sfx_mezcla(d - 1) * 0.6, t0 + 0.6)
        elif a == "remojapf": poner(buf, sfx_pop() * 0.4, t0 + 2.0); poner(buf, sfx_whoosh() * 0.4, t0 + 3.2)
        elif a == "dorapf": poner(buf, sfx_chisporroteo(d - 3.3) * 0.8, t0 + 3.3)
        elif a == "lavaarroz": poner(buf, sfx_mezcla(d - 0.5) * 0.4, t0 + 0.3)
        elif a == "aguarroz": poner(buf, sfx_pop() * 0.4, t0 + 0.4); poner(buf, sfx_pop() * 0.4, t0 + 2.0)
        elif a == "lecharroz": poner(buf, sfx_mezcla(d - 4.5) * 0.5, t0 + 4.5)
        elif a == "condensada": poner(buf, sfx_mezcla(d - 3) * 0.5, t0 + 3.0)
        elif a == "rebanapapa": poner(buf, sfx_corte(7) * 0.5, t0 + 1.2)
        elif a == "confita": poner(buf, sfx_chisporroteo(d - 0.5) * 0.4, t0 + 0.4)
        elif a == "batehuevo": poner(buf, sfx_mezcla(2.2) * 0.6, t0 + 0.5)
        elif a == "cuaja": poner(buf, sfx_chisporroteo(d - 3) * 0.5, t0 + 3.0)
        elif a == "volteat": poner(buf, sfx_whoosh() * 0.6, t0 + 1.9); poner(buf, sfx_pop() * 0.5, t0 + 2.9)
        elif a == "cuecepapa": poner(buf, sfx_pop() * 0.5, t0 + 0.8)
        elif a == "machapapa": poner(buf, sfx_mezcla(d - 1.5) * 0.5, t0 + 0.8)
        elif a == "calientatort": poner(buf, sfx_chisporroteo(d - 1) * 0.3, t0 + 0.8)
        elif a == "enrollat":
            for k in range(4): poner(buf, sfx_whoosh() * 0.25, t0 + 2.6 + k * 0.25)
        elif a == "friet": poner(buf, sfx_chisporroteo(d - 1.2) * 0.9, t0 + 1.2)
        elif a == "pico": poner(buf, sfx_corte(3) * 0.5, t0 + 2.5); poner(buf, sfx_mezcla(2.0) * 0.4, t0 + 6.8)
        elif a == "abreml": poner(buf, sfx_corte(5) * 0.5, t0 + 1.0)
        elif a == "tuestaml": poner(buf, sfx_chisporroteo(d - 1) * 0.6, t0 + 0.4)
        elif a == "gratina": poner(buf, sfx_ding() * 0.6, t0 + 5.5)
        elif a == "masachurro": poner(buf, sfx_mezcla(4.0) * 0.6, t0 + 4.2)
        elif a == "friechurro": poner(buf, sfx_chisporroteo(d - 3.5) * 0.9, t0 + 3.8)
        elif a == "revuelca": poner(buf, sfx_mezcla(d - 2) * 0.4, t0 + 1.9)
        elif a == "chocolate": poner(buf, sfx_mezcla(d - 6.6) * 0.6, t0 + 6.6)
        elif a == "cuecepas": poner(buf, sfx_pop() * 0.5, t0 + 1.6)
        elif a == "tocino": poner(buf, sfx_chisporroteo(d - 2) * 0.8, t0 + 1.0)
        elif a == "mezclahuevo": poner(buf, sfx_mezcla(d - 1.5) * 0.6, t0 + 1.0)
        elif a == "juntacarbo": poner(buf, sfx_mezcla(d - 10) * 0.6, t0 + 9.4); poner(buf, sfx_brillo() * 0.5, t0 + 13.0)
        elif a == "salsajit": poner(buf, sfx_mezcla(5.0) * 0.8, t0 + 3.8)
        elif a == "salsaarbol": poner(buf, sfx_mezcla(4.5) * 0.8, t0 + 1.4)
        elif a == "cebollac":
            for k in range(4): poner(buf, sfx_pop() * 0.3, t0 + 0.5 + k * 0.25)
        elif a == "rellenatorta": poner(buf, sfx_pop() * 0.4, t0 + 2.6)
        elif a == "ahoga": poner(buf, sfx_mezcla(2.4) * 0.5, t0 + 3.0); poner(buf, sfx_mezcla(1.2) * 0.4, t0 + 7.4)
        elif a == "acrema": poner(buf, sfx_mezcla(d - 1) * 0.6, t0 + 0.8)
        elif a == "secos": poner(buf, sfx_mezcla(d - 5) * 0.6, t0 + 5.0)
        elif a == "enfriagal": poner(buf, sfx_pop() * 0.5, t0 + 5.0)
        elif a == "cortagal":
            for k in range(6): poner(buf, sfx_pop() * 0.35, t0 + 3.4 + k * 0.22)
        elif a == "horneagal": poner(buf, sfx_ding() * 0.6, t0 + 7.0)
        elif a == "forma":
            for k in range(4): poner(buf, sfx_pop() * 0.4, t0 + 3.5 + k * 0.3)
        elif a == "asaham": poner(buf, sfx_chisporroteo(d - 2) * 0.9, t0 + 2.0)
        elif a == "quesoham": poner(buf, sfx_chisporroteo(d - 1) * 0.5, t0 + 0.6)
        elif a == "tuestapan": poner(buf, sfx_chisporroteo(d - 2) * 0.6, t0 + 1.8)
        elif a == "armaham":
            for t1 in (1.0, 1.8, 2.7, 3.6, 4.8, 5.8, 8.4): poner(buf, sfx_pop() * 0.35, t0 + t1)
        elif a == "verduomelet": poner(buf, sfx_chisporroteo(d - 1) * 0.6, t0 + 1.0)
        elif a == "bateomelet": poner(buf, sfx_mezcla(d - 1) * 0.6, t0 + 0.8)
        elif a == "vierte": poner(buf, sfx_chisporroteo(d - 3.5) * 0.5, t0 + 3.2)
        elif a == "rellena":
            for k in range(3): poner(buf, sfx_pop() * 0.35, t0 + 3.1 + k * 0.9)
        elif a == "dobla": poner(buf, sfx_whoosh() * 0.5, t0 + 0.3); poner(buf, sfx_whoosh() * 0.4, t0 + 4.7)
        elif a == "sazona": poner(buf, sfx_pop() * 0.4, t0 + 0.6)
        elif a == "asacarne": poner(buf, sfx_chisporroteo(4.4) * 0.9, t0 + 0.5); poner(buf, sfx_corte(5) * 0.5, t0 + 6.9)
        elif a == "guaca": poner(buf, sfx_mezcla(d - 1) * 0.5, t0 + 0.9)
        elif a == "derrite": poner(buf, sfx_chisporroteo(d - 4) * 0.5, t0 + 4.0); poner(buf, sfx_brillo() * 0.5, t0 + 10.0)
        elif a == "montalo":
            for k in range(3): poner(buf, sfx_pop() * 0.4, t0 + 3.9 + k * 0.9)
        elif a == "cuecelengua": poner(buf, sfx_pop() * 0.6, t0 + 3.9); poner(buf, sfx_pop() * 0.4, t0 + 8.7)
        elif a == "pela": poner(buf, sfx_mezcla(2.0) * 0.4, t0 + 9.8)
        elif a == "adobo": poner(buf, sfx_mezcla(6.0) * 0.8, t0 + 7.0)
        elif a == "envuelve": poner(buf, sfx_pop() * 0.4, t0 + 4.4)
        elif a == "vaporlengua": poner(buf, sfx_pop() * 0.5, t0 + 2.2)
        elif a == "crutones": poner(buf, sfx_chisporroteo(d - 1) * 0.6, t0 + 1.2)
        elif a == "pollopl": poner(buf, sfx_chisporroteo(d - 2.5) * 0.8, t0 + 2.3)
        elif a == "aderezo": poner(buf, sfx_mezcla(2.0) * 0.4, t0 + 1.6); poner(buf, sfx_mezcla(d - 8.6) * 0.5, t0 + 8.6)
        elif a == "lechugas":
            for k in range(4): poner(buf, sfx_pop() * 0.35, t0 + 0.5 + k * 0.55)
        elif a == "mezcla": poner(buf, sfx_mezcla(d - 1) * 0.5, t0 + 0.4)
        elif a == "empaniza": poner(buf, sfx_mezcla(d - 3) * 0.5, t0 + 3)
        elif a == "friepollo": poner(buf, sfx_chisporroteo(d - 2.4) * 0.9, t0 + 2.4)
        elif a == "salsanar": poner(buf, sfx_mezcla(1.6) * 0.5, t0 + 1.0); poner(buf, sfx_chisporroteo(d - 6) * 0.5, t0 + 6.5)
        elif a == "espesa": poner(buf, sfx_mezcla(d - 2) * 0.5, t0 + 0.4); poner(buf, sfx_brillo() * 0.5, t0 + 6.4)
        elif a == "revuelve": poner(buf, sfx_chisporroteo(d - 1) * 0.6, t0 + 1.1)
        elif a == "holandesa": poner(buf, sfx_mezcla(d - 7) * 0.5, t0 + 5.2)
        elif a == "monta": poner(buf, sfx_mezcla(d - 1) * 0.5, t0 + 0.6)
        elif a == "pocha": poner(buf, sfx_mezcla(1.8) * 0.4, t0 + 10); poner(buf, sfx_pop() * 0.6, t0 + 12.7)
        elif a == "tuesta": poner(buf, sfx_chisporroteo(d) * 0.6, t0 + 0.6)
        elif a == "armaben":
            for k in range(4): poner(buf, sfx_pop() * 0.5, t0 + 1.4 + k * 0.9)
        elif a in ("carnes", "camaron", "verduras", "juntawok"): poner(buf, sfx_chisporroteo(d) * 0.7, t0 + 0.4); poner(buf, sfx_mezcla(d * 0.4) * 0.35, t0 + 2)
        elif a == "huevofrito": poner(buf, sfx_chisporroteo(d) * 0.6, t0 + 1.0)
        elif a == "arrozwok": poner(buf, sfx_chisporroteo(d) * 0.8, t0 + 1.2)
        elif a == "sofrito": poner(buf, sfx_chisporroteo(d) * 0.7, t0 + 0.3); poner(buf, sfx_mezcla(d * 0.5) * 0.4, t0 + 2)
        elif a == "leche": poner(buf, sfx_mezcla(2.0) * 0.6, t0 + 0.8); poner(buf, sfx_chisporroteo(d - 3) * 0.6, t0 + 3)
        elif a == "tomate": poner(buf, sfx_mezcla(1.8) * 0.6, t0 + 0.7)
        elif a == "lento":
            poner(buf, sfx_pop() * 0.6, t0 + 2.2)
            for n in range(int((d - 3) / 0.5)): poner(buf, pasa_altos(ruido(0.015, 200, 2400 + n)) * 0.12, t0 + 3 + n * 0.5)
        elif a == "cuecepasta":
            for n in range(8): poner(buf, pasa_altos(ruido(0.03, 80, 2450 + n)) * 0.1, t0 + 0.8 + n * 0.12)
            poner(buf, sfx_whoosh(0.5) * 0.5, t0 + 2.6); poner(buf, sfx_chisporroteo(d - 3) * 0.35, t0 + 3)
        elif a == "juntapasta": poner(buf, sfx_whoosh(0.5) * 0.6, t0 + 0.3); poner(buf, sfx_mezcla(d - 2) * 0.6, t0 + 1.2)
        elif a in ("salsaroja", "salsaverde"): poner(buf, sfx_pop() * 0.5, t0 + 0.5); poner(buf, suave(ruido(d - 3, 0.3, 2300 + int(t0)), 0.6) * 0.25, t0 + 1.5); poner(buf, sfx_ding(), t0 + d - 1.2)
        elif a == "frijoles": poner(buf, sfx_mezcla(d - 1) * 0.6, t0 + 0.5)
        elif a == "huevo":
            for t1 in (2.4, 6.6): poner(buf, sfx_corte(int(t1)) * 0.8, t1 + t0 - 0.3); poner(buf, sfx_chisporroteo(2.5) * 0.7, t0 + t1 + 0.2)
        elif a == "bana": poner(buf, sfx_chisporroteo(d) * 0.8, t0); poner(buf, sfx_brillo(), t0 + d - 1.5)
        elif a == "armadiv":
            for n in range(2): poner(buf, sfx_pop() * 0.6, t0 + 0.8 + n * 0.6)
            poner(buf, sfx_whoosh(0.5) * 0.5, t0 + 2.2); poner(buf, sfx_whoosh(0.5) * 0.5, t0 + 3.8); poner(buf, sfx_mezcla(1.5) * 0.4, t0 + 6); poner(buf, sfx_brillo(), t0 + 7.2)
        elif a == "hojas":
            for n in range(6): poner(buf, sfx_pop() * 0.35, t0 + 0.4 + n * 1.1 + 0.4)
        elif a == "manteca": poner(buf, sfx_mezcla(d - 1.5) * 0.6, t0 + 0.8); poner(buf, sfx_brillo(), t0 + d - 1.2)
        elif a == "masa":
            for n in range(8): poner(buf, sfx_pop() * 0.3, t0 + 0.4 + n * 0.9 + 0.4)
            poner(buf, sfx_mezcla(d - 1) * 0.5, t0 + 0.5)
        elif a == "flota": poner(buf, sfx_pop() * 0.9, t0 + 2.4); poner(buf, sfx_brillo(), t0 + 3.8)
        elif a == "vaporera":
            poner(buf, pluck(nota(96), 0.4) * 0.5, t0 + 1.3)
            for n in range(17): poner(buf, sfx_pop() * 0.3, t0 + 2.6 + n * 0.36 + 0.3)
        elif a == "cuece":
            poner(buf, sfx_pop() * 0.6, t0 + 1.1); poner(buf, sfx_chisporroteo(d - 1.5) * 0.35, t0 + 1.4)
            for n in range(int((d - 1.6) / 0.18)): poner(buf, pluck(nota(96 + (n % 3)), 0.12) * 0.12, t0 + 1.5 + n * 0.18)
        elif a == "suda":
            poner(buf, sfx_whoosh(0.5) * 0.6, t0 + 0.4)
            for n in range(int((d - 5) / 0.3)): poner(buf, sfx_corte(n) * 0.6, t0 + 5 + n * 0.3)
        elif a == "rajas": poner(buf, sfx_chisporroteo(d) * 0.8, t0 + 0.3); poner(buf, sfx_mezcla(d * 0.6) * 0.4, t0 + 1.5)
        elif a == "tortillas" and "aceite" in g["texto"]:
            for n in range(int(d / 1.4)): poner(buf, sfx_chisporroteo(0.8) * 0.7, t0 + n * 1.4 + 0.2); poner(buf, sfx_pop() * 0.3, t0 + n * 1.4 + 1.0)
        elif a == "cuecemaiz": poner(buf, sfx_mezcla(1.6) * 0.6, t0 + 0.5); poner(buf, sfx_chisporroteo(d - 2.5) * 0.4, t0 + 2.2); poner(buf, sfx_brillo(), t0 + d - 2.5)
        elif a == "cuececarne":
            for n in range(7): poner(buf, sfx_pop() * 0.4, t0 + 0.3 + n * 0.2 + 0.3)
            poner(buf, sfx_chisporroteo(d - 2) * 0.35, t0 + 2)
        elif a == "cuela": poner(buf, sfx_mezcla(4.5) * 0.5, t0 + 1.0)
        elif a == "friesalsa": poner(buf, sfx_chisporroteo(d) * 0.8, t0 + 0.3); poner(buf, sfx_mezcla(d * 0.6) * 0.4, t0 + 1.5)
        elif a == "junta":
            for n in range(8): poner(buf, sfx_pop() * 0.4, t0 + 0.6 + n * 0.25 + 0.3)
            poner(buf, sfx_mezcla(2.2) * 0.6, t0 + 4.3)
            for n in range(6): poner(buf, pasa_altos(ruido(0.03, 80, 1900 + n)) * 0.1, t0 + d - 1.6 + n * 0.12)
        elif a == "claras":
            poner(buf, sfx_mezcla(d - 2.2) * 0.6, t0 + 0.3)
            for n in range(5): poner(buf, pasa_altos(ruido(0.04, 60, 1400 + n)) * 0.12, t0 + 3.4 + n * 0.3)
            poner(buf, sfx_whoosh(0.5) * 0.6, t0 + d - 1.8); poner(buf, sfx_brillo(), t0 + d - 1.0)
        elif a == "molde": poner(buf, sfx_whoosh(0.5) * 0.5, t0 + 0.3); poner(buf, sfx_mezcla(2.0) * 0.4, t0 + 1.2)
        elif a == "enfria":
            for n in range(int(d / 0.5)): poner(buf, pasa_altos(ruido(0.015, 200, 1500 + n)) * 0.12, t0 + 0.3 + n * 0.5)
        elif a == "relleno" and "condensada" in g["texto"]: poner(buf, sfx_mezcla(2.0) * 0.5, t0 + 0.8); poner(buf, sfx_mezcla(3.2) * 0.6, t0 + 3.2); poner(buf, sfx_mezcla(3.0) * 0.4, t0 + 6.6)
        elif a == "fresas":
            for n in range(12): poner(buf, sfx_pop() * 0.3, t0 + 0.4 + n * (d - 1.2) / 12)
            poner(buf, sfx_brillo(), t0 + d - 0.6)
        elif a == "cafe": poner(buf, sfx_mezcla(2.4) * 0.6, t0 + 0.9)
        elif a == "bate": poner(buf, sfx_mezcla(d - 1.6) * 0.6, t0 + 0.3); poner(buf, sfx_brillo(), t0 + d - 1.2)
        elif a == "mascarpone":
            for n in range(4): poner(buf, sfx_pop() * 0.25, t0 + 0.5 + n * 0.2)
            poner(buf, sfx_mezcla(d - 2) * 0.35, t0 + 1.5)
        elif a == "envuelve":
            for n in range(3): poner(buf, sfx_pop() * 0.5, t0 + 0.8 + n * 2.2); poner(buf, sfx_whoosh(0.5) * 0.35, t0 + 1.3 + n * 2.2)
        elif a == "moja":
            for n in range(3):
                poner(buf, sfx_pop() * 0.4, t0 + n * 2.8 + 0.5); poner(buf, sfx_pop() * 0.35, t0 + n * 2.8 + 1.8)
        elif a == "capa" and "soletas" in g["texto"]:
            for n in range(16): poner(buf, sfx_pop() * 0.3, t0 + 0.3 + n * 0.16 + 0.2)
            poner(buf, sfx_mezcla(1.8) * 0.4, t0 + 3.0)
        elif a == "refri": poner(buf, sfx_whoosh(0.5) * 0.6, t0 + 1.1); poner(buf, sfx_pop() * 0.9, t0 + 3.3); poner(buf, sfx_brillo(), t0 + 3.5)
        elif a == "cacao":
            for n in range(int((d - 1) / 0.12)): poner(buf, pasa_altos(ruido(0.03, 80, 1300 + n)) * 0.08, t0 + 0.5 + n * 0.12)
        elif a == "sobras":
            for n in range(3):
                for k in range(3): poner(buf, pasa_altos(ruido(0.06, 45, 1100 + n * 3 + k), 0.9) * 0.25, t0 + 1.0 + n * 1.8 + k * 0.15)
        elif a == "carne": poner(buf, sfx_pop() * 0.6, t0 + 0.7); poner(buf, sfx_chisporroteo(d) * 0.9, t0 + 0.8)
        elif a == "bechamel":
            poner(buf, sfx_chisporroteo(1.8) * 0.5, t0 + 0.6); poner(buf, sfx_whoosh(0.4) * 0.5, t0 + 1.9)
            for t1 in (4.8, 6.6, 8.4): poner(buf, sfx_mezcla(0.9) * 0.6, t0 + t1)
            poner(buf, sfx_mezcla(d - 2) * 0.35, t0 + 1.8); poner(buf, sfx_brillo(), t0 + 10.8)
        elif a == "arma" and "láminas" in g["texto"]:
            for n in range(13): poner(buf, sfx_pop() * 0.45, t0 + (0.4 if n == 0 else 1.4 + ((n - 1) // 4) * 3.3 + ((n - 1) % 4) * 0.8) + 0.3)
        elif a == "prepara":
            for n in range(22): poner(buf, pasa_altos(ruido(0.04, 60, 1000 + n), 0.9) * 0.18, t0 + 0.7 + n * 0.14)
            poner(buf, sfx_mezcla(2.0) * 0.6, t0 + 5.0)
        elif a == "control":
            for n in range(5): poner(buf, pasa_altos(ruido(0.07, 45, 1040 + n), 0.9) * 0.3, t0 + 0.9 + n * 0.5)
        elif a == "leche": poner(buf, sfx_mezcla(0.8) * 0.6, t0 + 1.0); poner(buf, sfx_mezcla(0.8) * 0.6, t0 + 4.3); poner(buf, sfx_ding(), t0 + 5.4)
        elif a == "secreto": poner(buf, sfx_brillo(), t0 + 0.4)
        elif a == "pico":
            for n in range(int((d - 2.2) / 0.3)): poner(buf, sfx_corte(n) * 0.7, t0 + 0.4 + n * 0.3)
        elif a == "guacamole": poner(buf, sfx_mezcla(d * 0.6) * 0.6, t0 + 0.6)
        elif a == "capa":
            for n in range(6): poner(buf, pasa_altos(ruido(0.05, 50, 950 + n), 0.9) * 0.2, t0 + 0.8 + n * 0.22)
            for n in range(3): poner(buf, sfx_pop() * 0.4, t0 + d * 0.45 + n * 0.3)
            poner(buf, sfx_whoosh(0.4) * 0.5, t0 + d * 0.68)
        elif a == "presenta": poner(buf, sfx_whoosh(0.35) * 0.6, t0); poner(buf, sfx_ding(), t0 + 0.55)
        elif a == "drop":
            for n in range(2 if "huevos" in g["texto"].lower() else 1):
                poner(buf, sfx_pop(), t0 + 0.25 + n * 0.45 + 0.58)
        elif a == "stir": poner(buf, sfx_mezcla(d * 0.9), t0 + 0.1)
        elif a == "pour": poner(buf, sfx_chisporroteo(d + 1.5), t0 + 0.4)
        elif a == "flip": poner(buf, sfx_chisporroteo(d), t0); poner(buf, sfx_whoosh(0.3), t0 + d * 0.5)
        elif a == "serve":
            for n in range(4): poner(buf, sfx_pop() * 0.6, t0 + 0.4 + n * 0.18 + 0.2)
            poner(buf, sfx_brillo(), t0 + 1.4)
        elif a == "outro": poner(buf, sfx_brillo(), t0 + 0.1)
        elif a == "arma" and "láminas" not in g["texto"]:
            for n in range(4): poner(buf, sfx_pop() * 0.7, t0 + 0.75 + n * 0.4)
        elif a == "baña" and "totopos" not in g["texto"]: poner(buf, sfx_whoosh(0.5) * 0.7, t0 + 0.1); poner(buf, sfx_mezcla(d * 0.6) * 0.6, t0 + 0.3)
        elif a == "queso":
            for n in range(12): poner(buf, pasa_altos(ruido(0.04, 60, 40 + n)) * 0.12, t0 + 0.2 + n * 0.1)
        elif a == "hornea": poner(buf, sfx_chisporroteo(d), t0); poner(buf, sfx_ding(), t0 + d - 0.5)
        elif a == "extiende": poner(buf, sfx_whoosh(0.5), t0 + 0.5); poner(buf, sfx_pop(), t0 + 1.6)
        elif a == "ralla":
            for n in range(10): poner(buf, pasa_altos(ruido(0.08, 30, 600 + n), 0.9) * 0.15, t0 + 0.3 + n * 0.22)
        elif a in ("hierve", "cuece"): poner(buf, sfx_chisporroteo(d) * 0.5, t0); poner(buf, sfx_whoosh(0.4) * 0.5, t0 + 0.4)
        elif a == "pasa": poner(buf, sfx_whoosh(0.4), t0 + 0.3); poner(buf, sfx_chisporroteo(d * 0.8) * 0.5, t0 + 0.6)
        elif a == "emulsiona": poner(buf, sfx_mezcla(d * 0.8) * 0.6, t0 + 0.3)
        elif a == "tip": poner(buf, sfx_mezcla(d * 0.5) * 0.4, t0 + 0.5)
        elif a == "remoja": poner(buf, sfx_mezcla(d * 0.6) * 0.6, t0 + 0.3)
        elif a == "marina":
            for n in range(3): poner(buf, sfx_pop() * 0.6, t0 + 0.6 + n * 0.35)
            poner(buf, sfx_mezcla(d * 0.5) * 0.5, t0 + 1.6)
        elif a in ("dora", "pina"): poner(buf, sfx_chisporroteo(d) * 0.8, t0)
        elif a == "tortillas":
            for n in range(3): poner(buf, sfx_pop() * 0.5, t0 + 1.2 + n * 0.4)
        elif a == "lava": poner(buf, sfx_mezcla(d * 0.8) * 0.8, t0 + 0.2); poner(buf, sfx_chisporroteo(d * 0.6) * 0.3, t0 + 0.4)
        elif a == "cocina": poner(buf, sfx_chisporroteo(d) * 0.6, t0); poner(buf, sfx_ding(), t0 + d - 0.6)
        elif a == "alina": poner(buf, sfx_whoosh(0.4), t0 + 0.4); poner(buf, sfx_mezcla(d * 0.5) * 0.6, t0 + 1.3)
        elif a == "corta" and "triángulos" in g["texto"]:
            for n, fr in enumerate((0.24, 0.51, 0.78)): poner(buf, sfx_corte(n), t0 + d * fr); poner(buf, sfx_corte(n + 5) * 0.7, t0 + d * fr + 0.18)
        elif a == "calienta": poner(buf, sfx_chisporroteo(1.6) * 0.9, t0 + d * 0.6); poner(buf, sfx_pop() * 0.5, t0 + d * 0.6)
        elif a == "asa": poner(buf, sfx_chisporroteo(d) * 0.9, t0 + 0.6); poner(buf, sfx_whoosh(0.3) * 0.5, t0 + d * 0.5 + 0.2)
        elif a == "cebollitas":
            poner(buf, sfx_chisporroteo(d) * 0.6, t0 + 0.4)
            for n in range(4): poner(buf, sfx_pop() * 0.4, t0 + 0.75 + n * 0.3)
        elif a == "pica":
            for n in range(8): poner(buf, sfx_corte(n), t0 + 1.4 + n * 0.44)
            for n in range(10): poner(buf, sfx_corte(n + 3) * 0.6, t0 + 6.2 + n * 0.3)
        elif a == "frie":
            poner(buf, sfx_chisporroteo(d) * 0.9, t0 + 0.3)
            for n in range(12): poner(buf, sfx_pop() * 0.3, t0 + 0.4 + n * 0.18 + 0.4)
        elif a == "escurre":
            for n in range(18): poner(buf, pasa_altos(ruido(0.05, 50, 700 + n), 0.9) * 0.2, t0 + 0.75 + n * 0.12)
            for n in range(8): poner(buf, pasa_altos(ruido(0.03, 80, 760 + n)) * 0.1, t0 + 3.4 + n * 0.12)
        elif a == "licua": poner(buf, sfx_pop() * 0.5, t0 + 0.5); poner(buf, suave(ruido(d - 2.5, 0.3, 800), 0.6) * 0.25, t0 + 1.5); poner(buf, sfx_ding(), t0 + d - 0.6)
        elif a == "sofrie": poner(buf, sfx_chisporroteo(d) * 0.8, t0 + 0.3); poner(buf, sfx_mezcla(d * 0.6) * 0.4, t0 + 1.5)
        elif a == "baña" and "totopos" in g["texto"]:
            for n in range(12): poner(buf, pasa_altos(ruido(0.05, 50, 820 + n), 0.9) * 0.2, t0 + 1.9 + n * 0.12)
            poner(buf, sfx_mezcla(3.0) * 0.5, t0 + 3.6); poner(buf, sfx_brillo(), t0 + d - 1.2)
        elif a in ("corta", "rebana"):
            for n in range(8 if a == "rebana" else 6): poner(buf, sfx_corte(n), t0 + 0.4 + n * (0.25 if a == "rebana" else 0.35))
        elif a in ("esterilla", "enrolla"): poner(buf, sfx_whoosh(0.5) * 0.7, t0 + 0.3)
        elif a == "relleno":
            for n in range(4): poner(buf, sfx_pop() * 0.5, t0 + 0.3 + n * 0.35)
        elif a == "salsa": poner(buf, sfx_mezcla(d * 0.7) * 0.6, t0 + 0.2)
        elif a == "activa": poner(buf, sfx_mezcla(1.5) * 0.5, t0 + 0.4); poner(buf, sfx_brillo(), t0 + d * 0.6)
        elif a == "amasa":
            for n in range(int((d - 0.6) / 0.63)): poner(buf, sfx_pop() * 0.35, t0 + 0.3 + n * 0.63)
        elif a == "reposa": poner(buf, sfx_whoosh(0.5) * 0.6, t0 + 0.1); poner(buf, sfx_brillo(), t0 + d * 0.5)
        elif a == "estira":
            for n in range(3): poner(buf, sfx_whoosh(0.45) * 0.45, t0 + 0.5 + n * 1.0)
        elif a == "unta": poner(buf, sfx_mezcla(2.2) * 0.5, t0 + 0.3); poner(buf, sfx_whoosh(0.5) * 0.5, t0 + 2.6)
        elif a == "hilo":
            for n in range(12): poner(buf, sfx_corte(n) * 0.8, t0 + 2.2 + (n + 0.5) * (d - 3.0) / 12)
            poner(buf, sfx_ding(), t0 + d - 0.5)
        elif a == "acomoda":
            for n in range(12): poner(buf, sfx_pop() * 0.6, t0 + 0.75 + n * 0.22)
        elif a == "glasea": poner(buf, sfx_mezcla(2.0) * 0.5, t0 + 0.3)
        elif a == "precalienta": poner(buf, sfx_corte(0) * 0.6, t0 + 0.8); poner(buf, sfx_ding(), t0 + 2.8)
        elif a == "base": poner(buf, sfx_mezcla(2.0) * 0.6, t0 + 0.3)
        elif a == "rodajas":
            for n in range(24): poner(buf, sfx_corte(n) * 0.7, t0 + 0.5 + n * (d - 1.0) / 24)
        elif a == "espiral":
            for n in range(16): poner(buf, sfx_pop() * 0.35, t0 + 0.5 + n * (d - 1.4) / 16)
            poner(buf, sfx_brillo(), t0 + d - 0.6)
        elif a == "aliña": poner(buf, sfx_mezcla(1.5) * 0.5, t0 + 0.3); poner(buf, sfx_whoosh(0.4) * 0.5, t0 + 2.5)
        elif a == "tapa": poner(buf, sfx_whoosh(0.5) * 0.7, t0 + 0.3); poner(buf, sfx_pop() * 0.6, t0 + 0.9)
        elif a == "destapa": poner(buf, sfx_whoosh(0.5) * 0.7, t0 + 0.3); poner(buf, sfx_ding(), t0 + d - 0.5)
    return buf


def main():
    a = argparse.ArgumentParser()
    a.add_argument("receta"); a.add_argument("--bpm", type=float, default=128)
    a.add_argument("--vol", type=float, default=0.22); a.add_argument("--semilla", type=int, default=3)
    a.add_argument("--voz", help="audio de voz a usar (por defecto voces/<receta>.wav si existe, si no salida/<receta>-voz.wav)")
    o = a.parse_args()
    guion = json.load(open(os.path.join(RAIZ, "salida", f"{o.receta}-guion.json")))
    dur = guion[-1]["fin"]

    musica = componer(dur, o.bpm, o.semilla)
    musica /= np.abs(musica).max() + 1e-9
    fx = efectos(guion, dur) * 0.5

    voz = np.zeros(len(musica))
    propia = o.voz or os.path.join(RAIZ, "voces", f"{o.receta}.wav")
    es_propia = os.path.exists(propia)  # voz grabada/subida por ti: se usa tal cual
    vpath = propia if es_propia else os.path.join(RAIZ, "salida", f"{o.receta}-voz.wav")
    if es_propia: print("Voz:", vpath)
    if os.path.exists(vpath):
        v, vsr = sf.read(vpath, dtype="float64")
        if v.ndim > 1: v = v.mean(axis=1)
        v = np.interp(np.arange(int(len(v) * SR / vsr)) / SR, np.arange(len(v)) / vsr, v)
        voz[: min(len(v), len(voz))] = v[: len(voz)]
        # la voz va limpia, sin brillo ni compresión (evita que suene distorsionada)
        voz /= np.abs(voz).max() + 1e-9

    # "ducking": baja la música cuando habla la voz
    env = np.abs(voz)
    w = int(0.05 * SR)
    env = np.convolve(env, np.ones(w) / w, mode="same")
    hablando = suave(np.convolve((env > 0.02).astype(float), np.ones(int(0.25 * SR)), mode="same").clip(0, 1)[::50], 0.05)
    hablando = np.repeat(hablando, 50)[: len(musica)]
    gan = o.vol * (1 - 0.55 * hablando)
    # fade in/out de la música
    n = len(musica); fade = np.minimum(1, np.arange(n) / (0.4 * SR)) * np.minimum(1, (n - np.arange(n)) / (1.2 * SR))

    mezcla = musica * gan * fade + fx + voz * 0.9
    mezcla /= max(1.0, np.abs(mezcla).max() / 0.95)
    out = os.path.join(RAIZ, "salida", f"{o.receta}-mezcla.wav")
    sf.write(out, mezcla.astype(np.float32), SR)
    print("Mezcla:", out)


if __name__ == "__main__":
    main()
