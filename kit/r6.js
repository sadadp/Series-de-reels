// Personaje R6 con proporciones reales en studs: torso 2x2x1, brazos y piernas 1x2x1,
// cabeza cilíndrica redondeada. Pivotes en cuello, hombros y caderas para animar.
//
// Jerarquía:
//   root (pies en y=0; mueve/gira al personaje)
//   ├─ legL / legR  (pivote en la cadera, y=2)
//   └─ body (pivote en la cadera, y=2; se inclina sin mover los pies)
//      ├─ torso
//      ├─ armL / armR (pivote en el hombro)
//      └─ neck (pivote en el cuello) └─ head (+ cara 2D + accesorios)
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { canvasTex, css } from './util.js';
import { makeFaceTextures } from './faces.js';

const HEAD_R = 0.62, HEAD_H = 1.2, HEAD_BEVEL = 0.24;
const mat = (c, r = 0.55) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: 0 });
const rbox = (w, h, d, r = 0.08) => new RoundedBoxGeometry(w, h, d, 3, r);

function add(parent, geo, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.castShadow = true; m.receiveShadow = true;
  parent.add(m);
  return m;
}

// Cilindro con bordes redondeados (perfil por torno): la cabeza clásica R6.
let HEAD_GEO = null;
function headGeometry() {
  if (HEAD_GEO) return HEAD_GEO;
  const R = HEAD_R, H = HEAD_H, b = HEAD_BEVEL, pts = [new THREE.Vector2(0, -H / 2)];
  for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + (i / 10) * (Math.PI / 2); pts.push(new THREE.Vector2(R - b + Math.cos(a) * b, -H / 2 + b + Math.sin(a) * b)); }
  for (let i = 0; i <= 10; i++) { const a = (i / 10) * (Math.PI / 2); pts.push(new THREE.Vector2(R - b + Math.cos(a) * b, H / 2 - b + Math.sin(a) * b)); }
  pts.push(new THREE.Vector2(0, H / 2));
  HEAD_GEO = new THREE.LatheGeometry(pts, 64);
  return HEAD_GEO;
}

// Frente del torso: playera, traje con corbata, delantal o logo.
function torsoFront(o) {
  return canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = css(o.shirt); g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(0,0,0,0.14)'; g.beginPath(); g.ellipse(w / 2, 0, w * 0.17, 34, 0, 0, Math.PI); g.fill();
    if (o.outfit === 'traje') {
      g.fillStyle = '#f3f3f3'; g.beginPath(); g.moveTo(w * 0.3, 0); g.lineTo(w * 0.7, 0); g.lineTo(w * 0.5, h * 0.6); g.closePath(); g.fill();
      g.fillStyle = css(o.tie ?? 0xc0392b); g.beginPath();
      g.moveTo(w * 0.455, h * 0.04); g.lineTo(w * 0.545, h * 0.04); g.lineTo(w * 0.58, h * 0.47); g.lineTo(w * 0.5, h * 0.58); g.lineTo(w * 0.42, h * 0.47); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 8;
      g.beginPath(); g.moveTo(w * 0.3, 0); g.lineTo(w * 0.5, h * 0.6); g.lineTo(w * 0.7, 0); g.stroke();
      g.fillStyle = 'rgba(0,0,0,0.45)'; for (const y of [0.72, 0.86]) { g.beginPath(); g.arc(w * 0.5, h * y, 12, 0, Math.PI * 2); g.fill(); }
    } else if (o.outfit === 'delantal') {
      g.fillStyle = '#fbfbf7'; g.beginPath(); g.roundRect(w * 0.17, h * 0.2, w * 0.66, h * 0.86, 30); g.fill();
      g.strokeStyle = '#fbfbf7'; g.lineWidth = 22; g.beginPath(); g.moveTo(w * 0.22, h * 0.22); g.lineTo(w * 0.32, 0); g.moveTo(w * 0.78, h * 0.22); g.lineTo(w * 0.68, 0); g.stroke();
      g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 7; g.strokeRect(w * 0.36, h * 0.6, w * 0.28, h * 0.2);
    }
    if (o.logo === 'estrella') {
      g.fillStyle = '#ffffff'; g.beginPath();
      for (let i = 0; i < 10; i++) { const r = i % 2 ? 46 : 110, a = -Math.PI / 2 + (i * Math.PI) / 5; g.lineTo(w / 2 + Math.cos(a) * r, h * 0.52 + Math.sin(a) * r); }
      g.closePath(); g.fill();
    }
  });
}

function addHair(head, style, color) {
  const m = mat(color, 0.6), top = HEAD_H / 2;
  add(head, rbox(1.36, 0.34, 1.36, 0.12), m, 0, top - 0.06, -0.02);
  add(head, rbox(1.36, 0.78, 0.34, 0.1), m, 0, top - 0.42, -0.52);
  for (const s of [-1, 1]) add(head, rbox(0.2, 0.52, 1.0, 0.08), m, s * 0.62, top - 0.3, -0.12);
  if (style === 'flequillo') {
    for (const [x, w] of [[-0.3, 0.46], [0.12, 0.42], [0.44, 0.3]]) add(head, rbox(w, 0.24, 0.22, 0.08), m, x, top - 0.2, 0.55).rotation.z = x * 0.25;
  }
  if (style === 'largo') {
    add(head, rbox(1.4, 1.6, 0.34, 0.12), m, 0, top - 1.0, -0.5);
    for (const s of [-1, 1]) add(head, rbox(0.22, 1.2, 0.7, 0.08), m, s * 0.64, top - 0.75, -0.2);
  }
}

function addHat(head, type, color) {
  const top = HEAD_H / 2;
  if (type === 'gorra') {
    const m = mat(color, 0.5);
    const dome = add(head, new THREE.SphereGeometry(0.7, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), m, 0, top - 0.16, 0);
    dome.scale.set(1, 0.72, 1);
    add(head, rbox(1.0, 0.08, 0.7, 0.04), m, 0, top - 0.13, 0.7);
  } else if (type === 'copa') {
    const m = mat(color, 0.4);
    add(head, new THREE.CylinderGeometry(0.46, 0.5, 0.95, 32), m, 0, top + 0.5, 0);
    add(head, new THREE.CylinderGeometry(0.86, 0.86, 0.07, 40), m, 0, top + 0.05, 0);
    add(head, new THREE.CylinderGeometry(0.51, 0.51, 0.17, 32), mat(0xc0392b, 0.4), 0, top + 0.16, 0);
  } else if (type === 'casco') {
    const dome = add(head, new THREE.SphereGeometry(0.76, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), mat(color, 0.3), 0, top - 0.28, 0);
    dome.scale.set(1, 0.9, 1);
    add(head, new THREE.TorusGeometry(0.76, 0.06, 8, 40), mat(color, 0.3), 0, top - 0.28, 0).rotation.x = Math.PI / 2;
  }
}

/**
 * Crea un personaje R6.
 * opts: { skin, shirt, pants, shoes, face, outfit:'playera'|'traje'|'delantal', tie, logo,
 *         hair:{style:'corto'|'flequillo'|'largo', color}, hat:'gorra'|'copa'|'casco', hatColor,
 *         glasses:bool, mustache:bool }
 */
export function createR6(opts = {}) {
  const o = { skin: 0xf2c79a, shirt: 0x2f7de1, pants: 0x2b3a55, shoes: 0x22232b, face: 'feliz', outfit: 'playera', ...opts };
  const FACES = makeFaceTextures();
  const skin = mat(o.skin, 0.5), shirt = mat(o.shirt), pants = mat(o.pants), shoes = mat(o.shoes, 0.7);

  const root = new THREE.Group();
  const body = new THREE.Group(); body.position.y = 2; root.add(body);

  // Torso 2x2x1 (frente con textura de ropa).
  const front = new THREE.MeshStandardMaterial({ map: torsoFront(o), roughness: 0.55 });
  add(body, rbox(2, 2, 1, 0.1), [shirt, shirt, shirt, shirt, front, shirt], 0, 1, 0);

  // Brazos 1x2x1: manga + mano, pivote en el hombro.
  const arm = (s) => {
    const p = new THREE.Group(); p.position.set(s * 1.5, 1.5, 0); body.add(p);
    const sleeve = o.outfit === 'traje' || o.outfit === 'delantal' || o.sleeves === 'largas' ? 1.55 : 0.95;
    add(p, rbox(0.98, sleeve, 0.98, 0.09), shirt, 0, 0.5 - sleeve / 2, 0);
    add(p, rbox(0.96, 2 - sleeve, 0.96, 0.09), skin, 0, 0.5 - sleeve - (2 - sleeve) / 2, 0);
    return p;
  };
  const armL = arm(-1), armR = arm(1);

  // Piernas 1x2x1: pantalón + zapato, pivote en la cadera.
  const leg = (s) => {
    const p = new THREE.Group(); p.position.set(s * 0.5, 2, 0); root.add(p);
    add(p, rbox(0.98, 1.72, 0.98, 0.08), pants, 0, -0.86, 0);
    add(p, rbox(1.0, 0.3, 1.04, 0.08), shoes, 0, -1.85, 0.02);
    return p;
  };
  const legL = leg(-1), legR = leg(1);

  // Cuello + cabeza cilíndrica + calcomanía de cara intercambiable.
  const neck = new THREE.Group(); neck.position.y = 2; body.add(neck);
  const head = add(neck, headGeometry(), skin, 0, HEAD_H / 2 + 0.02, 0);
  const faceMat = new THREE.MeshBasicMaterial({ map: FACES[o.face], transparent: true, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false });
  const decal = new THREE.Mesh(new THREE.CylinderGeometry(HEAD_R + 0.004, HEAD_R + 0.004, HEAD_H - 2 * HEAD_BEVEL + 0.06, 48, 1, true, -0.98, 1.96), faceMat);
  decal.renderOrder = 2; head.add(decal);

  if (o.hair) addHair(head, o.hair.style, o.hair.color);
  if (o.hat) addHat(head, o.hat, o.hatColor ?? 0xd8453a);
  if (o.glasses) {
    const gm = mat(0x1b1b1b, 0.3);
    for (const s of [-1, 1]) add(head, new THREE.TorusGeometry(0.17, 0.035, 10, 28), gm, s * 0.2, 0.08, HEAD_R + 0.02);
    add(head, rbox(0.16, 0.035, 0.035, 0.01), gm, 0, 0.1, HEAD_R + 0.04);
  }
  if (o.mustache) {
    const mm = mat(o.mustacheColor ?? 0x3a2416, 0.6);
    for (const s of [-1, 1]) add(head, rbox(0.3, 0.11, 0.1, 0.04), mm, s * 0.13, -0.1, HEAD_R - 0.01).rotation.z = s * -0.18;
  }

  const ch = {
    root, body, neck, head, armL, armR, legL, legR, opts: o,
    setFace(name) { if (FACES[name] && faceMat.map !== FACES[name]) faceMat.map = FACES[name]; },
    // Deja todas las articulaciones en pose neutra (llamar al inicio de cada cuadro).
    reset() {
      for (const j of [body, neck, armL, armR, legL, legR]) j.rotation.set(0, 0, 0);
      body.position.y = 2; armL.rotation.z = 0.06; armR.rotation.z = -0.06;
    },
    // Caminata R6 clásica: piernas y brazos opuestos + rebote. phase en radianes, amt 0..1.
    walk(phase, amt = 1) {
      const a = Math.sin(phase) * 0.62 * amt;
      legL.rotation.x = a; legR.rotation.x = -a;
      armL.rotation.x = -a * 0.9; armR.rotation.x = a * 0.9;
      body.position.y = 2 + Math.abs(Math.sin(phase)) * 0.09 * amt;
    },
    // Respiración / micro-movimiento para que nadie quede congelado.
    idle(t, seed = 0) {
      body.position.y += Math.sin(t * 2.2 + seed) * 0.025;
      neck.rotation.z += Math.sin(t * 1.3 + seed * 2) * 0.03;
      armL.rotation.z += Math.sin(t * 2.2 + seed) * 0.02; armR.rotation.z -= Math.sin(t * 2.2 + seed) * 0.02;
    },
    headWorld(target = new THREE.Vector3()) { return head.getWorldPosition(target); },
  };
  ch.reset();
  return ch;
}
