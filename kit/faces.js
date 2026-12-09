// 8 caras 2D expresivas dibujadas en canvas (nítidas a cualquier zoom) para el frente de la cabeza R6.
// Fondo transparente: se aplican como calcomanía sobre la piel.
import { canvasTex } from './util.js';

export const FACE_NAMES = ['feliz', 'serio', 'sorprendido', 'asustado', 'enojado', 'sonrojado', 'llorando', 'guino'];

const W = 1024, H = 660, CX = W / 2, EY = 262, MY = 450, EX = 122;
const INK = '#141414';

function dotEyes(g, squint = 1) {
  g.fillStyle = INK;
  for (const s of [-1, 1]) { g.beginPath(); g.ellipse(CX + s * EX, EY, 26, 40 * squint, 0, 0, Math.PI * 2); g.fill(); }
}
function bigEyes(g, pupil = 24, r = 64) {
  for (const s of [-1, 1]) {
    const x = CX + s * (EX + 6);
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, EY, r, r * 1.18, 0, 0, Math.PI * 2); g.fill();
    g.lineWidth = 13; g.strokeStyle = INK; g.stroke();
    g.fillStyle = INK; g.beginPath(); g.arc(x, EY + 8, pupil, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x + pupil * 0.35, EY + 8 - pupil * 0.4, Math.max(5, pupil * 0.32), 0, Math.PI * 2); g.fill();
  }
}
// ang > 0: ceño (enojado); ang < 0: cejas preocupadas.
function brows(g, y, ang) {
  g.strokeStyle = INK; g.lineWidth = 20; g.lineCap = 'round';
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(CX + s * 58, y + ang); g.lineTo(CX + s * 196, y - ang); g.stroke(); }
}
function smile(g, r = 104, y = MY - 110, w = 17) {
  g.strokeStyle = INK; g.lineWidth = w; g.lineCap = 'round';
  g.beginPath(); g.arc(CX, y, r, 0.18 * Math.PI, 0.82 * Math.PI); g.stroke();
}
function blush(g) {
  g.fillStyle = 'rgba(255,105,130,0.55)';
  for (const s of [-1, 1]) { g.beginPath(); g.ellipse(CX + s * 220, MY - 60, 62, 34, 0, 0, Math.PI * 2); g.fill(); }
}

const DRAW = {
  feliz(g) { dotEyes(g); smile(g); },
  serio(g) {
    dotEyes(g); brows(g, EY - 92, 6);
    g.strokeStyle = INK; g.lineWidth = 17; g.lineCap = 'round';
    g.beginPath(); g.moveTo(CX - 70, MY); g.lineTo(CX + 70, MY); g.stroke();
  },
  sorprendido(g) {
    bigEyes(g, 22); brows(g, EY - 120, -6);
    g.fillStyle = '#3a1414'; g.beginPath(); g.ellipse(CX, MY + 20, 42, 56, 0, 0, Math.PI * 2); g.fill();
  },
  asustado(g) {
    bigEyes(g, 13, 68); brows(g, EY - 118, -26);
    g.strokeStyle = INK; g.lineWidth = 15; g.lineCap = 'round'; g.beginPath();
    for (let i = 0; i <= 8; i++) { const x = CX - 96 + i * 24, y = MY + 18 + (i % 2 ? -16 : 16); i ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.stroke();
    g.fillStyle = '#7fd0ff'; g.strokeStyle = '#2c7fb8'; g.lineWidth = 6;
    g.beginPath(); g.moveTo(CX + 300, EY - 150); g.quadraticCurveTo(CX + 268, EY - 70, CX + 300, EY - 60);
    g.quadraticCurveTo(CX + 332, EY - 70, CX + 300, EY - 150); g.fill(); g.stroke();
  },
  enojado(g) {
    dotEyes(g, 0.8); brows(g, EY - 84, 34);
    g.strokeStyle = INK; g.lineWidth = 17; g.lineCap = 'round';
    g.beginPath(); g.arc(CX, MY + 110, 96, 1.22 * Math.PI, 1.78 * Math.PI); g.stroke();
  },
  sonrojado(g) {
    g.strokeStyle = INK; g.lineWidth = 17; g.lineCap = 'round';
    for (const s of [-1, 1]) { g.beginPath(); g.arc(CX + s * EX, EY + 22, 42, 1.1 * Math.PI, 1.9 * Math.PI); g.stroke(); }
    blush(g); smile(g, 70, MY - 70, 15);
  },
  llorando(g) {
    g.strokeStyle = INK; g.lineWidth = 17; g.lineCap = 'round';
    for (const s of [-1, 1]) { g.beginPath(); g.arc(CX + s * EX, EY - 14, 42, 0.12 * Math.PI, 0.88 * Math.PI); g.stroke(); }
    brows(g, EY - 104, -22);
    g.fillStyle = 'rgba(110,200,255,0.92)';
    for (const s of [-1, 1]) { g.beginPath(); g.roundRect(CX + s * EX - 18, EY + 24, 36, H - EY, 18); g.fill(); }
    g.fillStyle = '#3a1414'; g.beginPath(); g.ellipse(CX, MY + 44, 82, 50, 0, Math.PI, 2 * Math.PI); g.fill();
  },
  guino(g) {
    g.fillStyle = INK; g.beginPath(); g.ellipse(CX - EX, EY, 26, 40, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = INK; g.lineWidth = 17; g.lineCap = 'round';
    g.beginPath(); g.moveTo(CX + EX - 46, EY + 8); g.lineTo(CX + EX + 40, EY - 6); g.stroke();
    smile(g, 104, MY - 110, 17);
    g.fillStyle = '#ff6f8a'; g.beginPath(); g.ellipse(CX + 30, MY + 8, 34, 26, 0, 0, Math.PI); g.fill();
  },
};

let CACHE = null;
// Texturas listas para intercambio instantáneo: char.setFace('asustado').
export function makeFaceTextures() {
  if (CACHE) return CACHE;
  CACHE = {};
  for (const n of FACE_NAMES) CACHE[n] = canvasTex(W, H, (g) => { g.clearRect(0, 0, W, H); DRAW[n](g); });
  return CACHE;
}
