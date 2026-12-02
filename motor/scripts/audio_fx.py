"""Genera música de fondo y pista de efectos (whoosh/pop/riser) 100% procedural, sin licencias.
Uso: python3 audio_fx.py props.json carpeta_salida"""
import json, sys, wave
import numpy as np
SR = 48000
props = json.load(open(sys.argv[1])); out = sys.argv[2]
D = props['duration']; N = int(D * SR)
rng = np.random.default_rng(7)

def write(path, x):
    x = np.clip(x, -1, 1)
    st = np.stack([x, x], 1) if x.ndim == 1 else x
    with wave.open(path, 'wb') as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((st * 32767).astype('<i2').tobytes())

def lp(x, a):  # filtro pasa-bajos de un polo
    y = np.empty_like(x); acc = 0.0
    for i in range(len(x)):
        acc += a * (x[i] - acc); y[i] = acc
    return y

# ---------- música: pulso tenso 96 bpm en menor ----------
t = np.arange(N) / SR
bpm = 96; beat = 60 / bpm
roots = [55.0, 43.65, 49.0, 41.2]  # A, F, G, E (bajo)
mus = np.zeros(N)
bar = beat * 4
idx = (t // bar).astype(int) % 4
f0 = np.array(roots)[idx]
ph = np.cumsum(2 * np.pi * f0 / SR)
sub = 0.35 * np.sin(ph) * (0.6 + 0.4 * np.exp(-((t % beat) / 0.25)))
pad = sum(0.07 * np.sin(ph * m + k) for k, m in enumerate([2, 3, 4.76, 6]))
pad *= 0.5 + 0.5 * np.sin(2 * np.pi * t / (bar * 2)) ** 2
# kick
kt = t % beat
kick = 0.6 * np.sin(2 * np.pi * (45 + 90 * np.exp(-kt * 30)) * kt) * np.exp(-kt * 9)
# hats en contratiempo
ht = (t + beat / 2) % beat
hat = 0.05 * rng.standard_normal(N) * np.exp(-ht * 60)
hat = hat - np.concatenate([[0], hat[:-1]])  # pasa-altos simple
mus = sub + pad + kick + hat
fade = np.minimum(1, np.minimum(t / 1.0, (D - t) / 1.5))
mus *= fade / np.max(np.abs(mus)) * 0.9
write(f'{out}/musica.wav', mus)

# ---------- efectos ----------
fx = np.zeros(N + SR * 3)
def add(at, sig, g=1.0):
    i = int(at * SR)
    if i < 0: sig = sig[-i:]; i = 0
    fx[i:i + len(sig)] += g * sig

def whoosh(d=0.45):
    n = int(d * SR); x = rng.standard_normal(n)
    env = np.sin(np.linspace(0, np.pi, n)) ** 2
    a = np.linspace(0.02, 0.35, n)
    y = np.empty(n); acc = 0
    for i in range(n): acc += a[i] * (x[i] - acc); y[i] = acc
    return y * env * 2.2

def pop():
    n = int(0.09 * SR); tt = np.arange(n) / SR
    return np.sin(2 * np.pi * (900 - 4000 * tt) * tt) * np.exp(-tt * 45)

def riser(d=1.6):
    n = int(d * SR); tt = np.arange(n) / SR
    f = 200 * (8 ** (tt / d))
    tone = np.sin(2 * np.pi * np.cumsum(f) / SR)
    noise = rng.standard_normal(n) * 0.3
    return (tone * 0.4 + noise) * (tt / d) ** 2

def impacto():
    n = int(0.8 * SR); tt = np.arange(n) / SR
    return np.sin(2 * np.pi * (60 + 120 * np.exp(-tt * 12)) * tt) * np.exp(-tt * 5) + 0.3 * rng.standard_normal(n) * np.exp(-tt * 18)

scenes = props['scenes']
for i, s in enumerate(scenes):
    if i == 0:
        add(0, impacto(), 0.9)
        continue
    add(s['from'] - 0.25, whoosh(), 0.55)
    if s['type'] in ('dato', 'lista', 'dilema'):
        add(s['from'] + 0.15, pop(), 0.35)
    if (s.get('props') or {}).get('kicker') in ('GIRO', 'DATO BOMBA', 'EL DESTINO', 'TÚ QUÉ HARÍAS'):
        add(s['from'] - 1.6, riser(), 0.35)
        add(s['from'], impacto(), 0.7)
fx = fx[:N]
fx /= max(1e-6, np.max(np.abs(fx))) / 0.8
write(f'{out}/sfx.wav', fx)
print('audio fx listo')
