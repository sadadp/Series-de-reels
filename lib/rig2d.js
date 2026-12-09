// Rig 2D del personaje (estilo referencia): cabeza gris sombreada, torso cápsula con ropa,
// extremidades articuladas con codos/rodillas curvos, contorno negro grueso, rim light y biblioteca de caras.
// Proporciones (altura total H): cabeza 38%, torso 32%, piernas 30%.
const INK = '#1b1b1d';

export const MOUTHS = ['smile', 'teeth', 'shout', 'talk', 'serious', 'disgust'];
export const BROWS = ['angry', 'happy', 'doubt', 'scared', 'confident'];

export const OUTFITS = {
  explorer: { shirt: '#CDBB8E', shirtShade: '#A9976A', belt: '#6B4A2B', hair: '#6E4B2E', hat: 'safari', hatC: '#DCCB9E', hatShade: '#B9A574' },
};

function capsule(ctx, x, y, w, h, r) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h); ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r); ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
}
// rellena una forma con sombreado lateral + rim light del lado de la luz + contorno grueso
function shade(ctx, pathFn, base, shadeC, rim, light, lw) {
  ctx.save(); pathFn(); ctx.clip();
  ctx.fillStyle = shadeC; pathFn(); ctx.fill();                       // todo en sombra
  ctx.fillStyle = base; ctx.save(); ctx.translate(light * lw * 2.4, -lw * 0.7); pathFn(); ctx.fill(); ctx.restore(); // parte iluminada
  if (rim) { ctx.strokeStyle = rim; ctx.lineWidth = lw * 1.0; ctx.save(); ctx.translate(-light * lw * 0.68, lw * 0.2); pathFn(); ctx.stroke(); ctx.restore(); }
  ctx.restore();
  ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; pathFn(); ctx.stroke();
}
// extremidad articulada: dos segmentos con articulación curva (curva cuadrática por la articulación)
function limb(ctx, x0, y0, a1, l1, a2, l2, w) {
  const x1 = x0 + Math.sin(a1) * l1, y1 = y0 + Math.cos(a1) * l1;
  const x2 = x1 + Math.sin(a1 + a2) * l2, y2 = y1 + Math.cos(a1 + a2) * l2;
  ctx.strokeStyle = INK; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(x1, y1, x2, y2); ctx.stroke();
  return [x2, y2, a1 + a2];
}
function brow(ctx, kind, cx, cy, side, s) {
  ctx.lineWidth = 11 * s; ctx.strokeStyle = INK; ctx.lineCap = 'round'; ctx.beginPath();
  const w = 34 * s, d = side; // d=-1 izquierda, +1 derecha (vista)
  if (kind === 'angry') { ctx.moveTo(cx - w * d * -1 * 0 - w, cy - (d < 0 ? 12 : -6) * s); ctx.lineTo(cx + w, cy + (d < 0 ? 8 : -14) * s); }
  else if (kind === 'happy') { ctx.moveTo(cx - w, cy + 4 * s); ctx.quadraticCurveTo(cx, cy - 16 * s, cx + w, cy + 4 * s); }
  else if (kind === 'doubt') { if (d < 0) { ctx.moveTo(cx - w, cy); ctx.lineTo(cx + w, cy); } else { ctx.moveTo(cx - w, cy - 4 * s); ctx.quadraticCurveTo(cx, cy - 24 * s, cx + w, cy - 10 * s); } }
  else if (kind === 'scared') { ctx.moveTo(cx - w, cy + (d < 0 ? 10 : -14) * s); ctx.lineTo(cx + w, cy + (d < 0 ? -14 : 10) * s); }
  else { ctx.moveTo(cx - w, cy - 2 * s); ctx.quadraticCurveTo(cx, cy - 10 * s, cx + w, cy + 6 * s * -d); }
  ctx.stroke();
}
function eye(ctx, kind, cx, cy, s) {
  ctx.fillStyle = INK; ctx.strokeStyle = INK; ctx.lineCap = 'round';
  if (kind === 'happy') { ctx.lineWidth = 12 * s; ctx.beginPath(); ctx.arc(cx, cy + 10 * s, 22 * s, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke(); }
  else if (kind === 'wide') { ctx.fillStyle = '#fff'; ctx.lineWidth = 8 * s; ctx.beginPath(); ctx.ellipse(cx, cy, 22 * s, 27 * s, 0, 0, 7); ctx.fill(); ctx.stroke(); ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(cx, cy + 3 * s, 10 * s, 0, 7); ctx.fill(); }
  else if (kind === 'squint') { ctx.lineWidth = 12 * s; ctx.beginPath(); ctx.moveTo(cx - 20 * s, cy); ctx.lineTo(cx + 20 * s, cy); ctx.stroke(); }
  else { ctx.beginPath(); ctx.ellipse(cx, cy, 13 * s, 17 * s, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(cx + 4 * s, cy - 6 * s, 4 * s, 0, 7); ctx.fill(); }
}
function mouth(ctx, kind, cx, cy, s) {
  ctx.lineWidth = 11 * s; ctx.strokeStyle = INK; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (kind === 'smile') { ctx.beginPath(); ctx.arc(cx, cy - 22 * s, 34 * s, Math.PI * 0.22, Math.PI * 0.78); ctx.stroke(); }
  else if (kind === 'teeth') { ctx.fillStyle = '#fff'; capsule(ctx, cx - 40 * s, cy - 20 * s, 80 * s, 40 * s, 14 * s); ctx.fill(); ctx.lineWidth = 8 * s; ctx.stroke(); ctx.beginPath(); for (const k of [-1, 0, 1]) { ctx.moveTo(cx + k * 18 * s, cy - 20 * s); ctx.lineTo(cx + k * 18 * s, cy + 20 * s); } ctx.moveTo(cx - 40 * s, cy); ctx.lineTo(cx + 40 * s, cy); ctx.lineWidth = 5 * s; ctx.stroke(); }
  else if (kind === 'shout') { ctx.fillStyle = '#5a1e22'; ctx.beginPath(); ctx.ellipse(cx, cy + 4 * s, 30 * s, 38 * s, 0, 0, 7); ctx.fill(); ctx.fillStyle = '#e5626b'; ctx.beginPath(); ctx.ellipse(cx, cy + 26 * s, 18 * s, 11 * s, 0, 0, 7); ctx.fill(); ctx.lineWidth = 9 * s; ctx.beginPath(); ctx.ellipse(cx, cy + 4 * s, 30 * s, 38 * s, 0, 0, 7); ctx.stroke(); }
  else if (kind === 'talk') { ctx.fillStyle = '#5a1e22'; ctx.beginPath(); ctx.moveTo(cx - 32 * s, cy - 6 * s); ctx.quadraticCurveTo(cx, cy + 40 * s, cx + 32 * s, cy - 6 * s); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#e5626b'; ctx.beginPath(); ctx.ellipse(cx, cy + 12 * s, 13 * s, 7 * s, 0, 0, 7); ctx.fill(); ctx.lineWidth = 9 * s; ctx.beginPath(); ctx.moveTo(cx - 32 * s, cy - 6 * s); ctx.quadraticCurveTo(cx, cy + 40 * s, cx + 32 * s, cy - 6 * s); ctx.closePath(); ctx.stroke(); }
  else if (kind === 'serious') { ctx.beginPath(); ctx.moveTo(cx - 26 * s, cy); ctx.lineTo(cx + 26 * s, cy); ctx.stroke(); }
  else { ctx.beginPath(); ctx.moveTo(cx - 34 * s, cy + 4 * s); ctx.quadraticCurveTo(cx - 17 * s, cy - 12 * s, cx, cy + 2 * s); ctx.quadraticCurveTo(cx + 17 * s, cy + 16 * s, cx + 34 * s, cy - 6 * s); ctx.stroke(); }
}
function jar(ctx, x, y, s) {
  ctx.save(); ctx.translate(x, y);
  capsule(ctx, -46 * s, -40 * s, 92 * s, 104 * s, 34 * s); ctx.fillStyle = '#F3A81E'; ctx.fill();
  ctx.fillStyle = '#FFD15A'; ctx.globalAlpha = .8; capsule(ctx, -30 * s, -28 * s, 22 * s, 70 * s, 11 * s); ctx.fill(); ctx.globalAlpha = 1;
  ctx.lineWidth = 9 * s; ctx.strokeStyle = INK; capsule(ctx, -46 * s, -40 * s, 92 * s, 104 * s, 34 * s); ctx.stroke();
  capsule(ctx, -40 * s, -64 * s, 80 * s, 28 * s, 8 * s); ctx.fillStyle = '#8A5A2B'; ctx.fill(); ctx.stroke();
  ctx.restore();
}

// pose: {lean, headTilt, turn(-1..1), armL:[hombro,codo], armR:[hombro,codo], legL:[cadera,rodilla], legR:[cadera,rodilla],
//        mouth, brows, eyes, jarIn:'R'|'L'|null, light:+1 (luz a la derecha) | -1}
export function drawRig(ctx, pose, opts = {}) {
  const H = opts.H || 1300, s = H / 1300, o = OUTFITS[opts.outfit || 'explorer'], light = pose.light ?? 1;
  const rim = opts.rim || '#FFC861', LW = 14 * s;
  const headD = 0.38 * H, torsoH = 0.32 * H, legL = 0.30 * H, torsoW = 0.255 * H;
  const cx = opts.cx ?? ctx.canvas.width / 2, footY = opts.footY ?? ctx.canvas.height - 30 * s;
  const hipY = footY - legL, torsoTop = hipY - torsoH * 0.92;
  const lean = (pose.lean || 0) * Math.PI / 180;
  ctx.save(); ctx.lineCap = 'round';
  // piernas (antes del torso)
  const leg = (side, p) => { const [x2, y2] = limb(ctx, cx + side * torsoW * 0.22, hipY - 10 * s, p[0], legL * 0.52, p[1], legL * 0.5, 17 * s);
    ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(x2 + side * 14 * s, y2 + 4 * s, 30 * s, 17 * s, 0, 0, 7); ctx.fill(); };
  leg(-1, pose.legL || [0.12, -0.05]); leg(1, pose.legR || [-0.1, 0.05]);
  // torso inclinado alrededor de la cadera
  ctx.save(); ctx.translate(cx, hipY); ctx.rotate(lean); ctx.translate(-cx, -hipY);
  const tx = cx - torsoW / 2, tpath = () => capsule(ctx, tx, torsoTop, torsoW, torsoH, torsoW * 0.46);
  const sh = [cx - torsoW * 0.42, torsoTop + torsoH * 0.2], sh2 = [cx + torsoW * 0.42, torsoTop + torsoH * 0.2];
  // brazo trasero
  const backIsL = light > 0; const armBack = backIsL ? pose.armL : pose.armR; const bs = backIsL ? sh : sh2; const bside = backIsL ? -1 : 1;
  let handB = limb(ctx, bs[0], bs[1], (armBack || [0.3, -0.4])[0] * bside, torsoH * 0.5, (armBack || [0.3, -0.4])[1] * bside, torsoH * 0.48, 16 * s);
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(handB[0], handB[1], 15 * s, 0, 7); ctx.fill();
  shade(ctx, tpath, o.shirt, o.shirtShade, rim, light, LW);
  // detalles de ropa: cuello, botones, cinturón, bolsillo
  ctx.lineWidth = 8 * s; ctx.strokeStyle = INK; ctx.beginPath();
  ctx.moveTo(cx - 46 * s, torsoTop + 10 * s); ctx.lineTo(cx, torsoTop + 58 * s); ctx.lineTo(cx + 46 * s, torsoTop + 10 * s); ctx.stroke();
  ctx.fillStyle = INK; for (const k of [0, 1, 2]) { ctx.beginPath(); ctx.arc(cx, torsoTop + (95 + k * 60) * s, 7 * s, 0, 7); ctx.fill(); }
  ctx.save(); tpath(); ctx.clip(); ctx.fillStyle = o.belt; ctx.fillRect(tx, torsoTop + torsoH * 0.72, torsoW, 34 * s);
  ctx.strokeRect(tx - 10, torsoTop + torsoH * 0.72, torsoW + 20, 34 * s); ctx.fillStyle = '#E2B84C'; ctx.fillRect(cx - 18 * s, torsoTop + torsoH * 0.72 + 4 * s, 36 * s, 26 * s); ctx.restore();
  ctx.lineWidth = 7 * s; ctx.strokeRect(cx + 26 * s, torsoTop + 96 * s, 58 * s, 50 * s);
  // brazo delantero (gesto)
  const armF = backIsL ? pose.armR : pose.armL, fs = backIsL ? sh2 : sh, fside = backIsL ? 1 : -1;
  const handF = limb(ctx, fs[0], fs[1], (armF || [-0.4, -1.6])[0] * fside, torsoH * 0.5, (armF || [-0.4, -1.6])[1] * fside, torsoH * 0.48, 16 * s);
  // cabeza (sobre el torso, con inclinación y giro)
  const hcx = cx + (pose.turn || 0) * 10 * s, hcy = torsoTop - headD * 0.38;
  ctx.save(); ctx.translate(hcx, hcy + headD * 0.4); ctx.rotate((pose.headTilt || 0) * Math.PI / 180); ctx.translate(-hcx, -(hcy + headD * 0.4));
  const hpath = () => { ctx.beginPath(); ctx.arc(hcx, hcy, headD / 2, 0, Math.PI * 2); };
  shade(ctx, hpath, '#EDEBE7', '#C4C8D0', rim, light, LW);
  // pelo
  ctx.save(); hpath(); ctx.clip(); ctx.fillStyle = o.hair; ctx.beginPath();
  ctx.ellipse(hcx - 10 * s, hcy - headD * 0.42, headD * 0.5, headD * 0.2, -0.08, 0, 7); ctx.fill(); ctx.restore();
  ctx.lineWidth = LW; ctx.strokeStyle = INK; hpath(); ctx.stroke();
  // sombrero safari ajustado
  if (o.hat === 'safari') {
    const hy = hcy - headD * 0.36; ctx.fillStyle = o.hatC; ctx.lineWidth = 10 * s;
    ctx.beginPath(); ctx.ellipse(hcx, hy + 18 * s, headD * 0.5, headD * 0.085, -0.05, 0, 7); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(hcx, hy, headD * 0.36, headD * 0.24, 0, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = o.hatShade; ctx.fillRect(hcx - headD * 0.36, hy - 10 * s, headD * 0.72, 16 * s); ctx.strokeRect(hcx - headD * 0.36, hy - 10 * s, headD * 0.72, 16 * s);
  }
  // cara
  const fx = hcx + (pose.turn || 0) * headD * 0.13, fy = hcy + headD * 0.08, ex = headD * 0.19, F = s * 1.35;
  eye(ctx, pose.eyes || 'dot', fx - ex, fy - 8 * s, F); eye(ctx, pose.eyes || 'dot', fx + ex, fy - 8 * s, F);
  brow(ctx, pose.brows || 'happy', fx - ex, fy - 70 * s, -1, F); brow(ctx, pose.brows || 'happy', fx + ex, fy - 70 * s, 1, F);
  ctx.fillStyle = 'rgba(240,120,140,.35)'; for (const k of [-1, 1]) { ctx.beginPath(); ctx.ellipse(fx + k * ex * 1.55, fy + 28 * s, 22 * s, 13 * s, 0, 0, 7); ctx.fill(); }
  mouth(ctx, pose.mouth || 'smile', fx, fy + 78 * s, F);
  ctx.restore();
  // mano delantera y frasco
  ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(handF[0], handF[1], 16 * s, 0, 7); ctx.fill();
  if (pose.jarIn) jar(ctx, handF[0], handF[1] - 52 * s, s * 1.05);
  ctx.restore(); ctx.restore();
}
