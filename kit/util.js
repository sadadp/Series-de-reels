// Utilidades compartidas del Kit R6 (sin dependencias de framework: sirven en Remotion o en el render por cuadros).
import * as THREE from 'three';

export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// PRNG determinista: mismo seed = mismo pueblo en cada render.
export function rng(seed = 1) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, k) => a + (b - a) * k;
// Progreso 0..1 de t dentro del tramo [a, b].
export const seg = (t, a, b) => clamp((t - a) / (b - a));

export const ease = {
  out: (x) => 1 - Math.pow(1 - x, 3),
  inOut: (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2),
  outBack: (x, s = 1.70158) => 1 + (s + 1) * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2),
};

// Interpolación "snappy" (cómica): llega rápido y rebota un poco.
export const snap = (t, t0, dur, from, to, s = 2.2) => lerp(from, to, ease.outBack(seg(t, t0, t0 + dur), s));

export const css = (hex) => '#' + hex.toString(16).padStart(6, '0');
