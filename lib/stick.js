import * as THREE from 'three';
const INK = 0x1b1210;
const OUT = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
export function outlined(mesh, t = 0.035) { const h = new THREE.Mesh(mesh.geometry, OUT); h.scale.setScalar(1 + t); mesh.add(h); mesh.castShadow = true; return mesh; }
const std = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: .85, metalness: 0, ...extra });
export { std };
const faceCache = {};
export function faceTex(mood, skin = '#f6e9d4') {
  const key = mood + skin; if (faceCache[key]) return faceCache[key];
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d');
  g.fillStyle = skin; g.fillRect(0, 0, 1024, 512);
  const cx = 256, cy = 270; g.lineCap = 'round'; g.strokeStyle = '#1b1210'; g.fillStyle = '#1b1210'; g.lineWidth = 9;
  const eye = (x, r, hl = true) => { g.fillStyle = '#1b1210'; g.beginPath(); g.ellipse(x, cy - 10, r * .8, r * 1.15, 0, 0, 7); g.fill(); if (hl) { g.fillStyle = '#fff'; g.beginPath(); g.arc(x + r * .25, cy - 10 - r * .4, r * .3, 0, 7); g.fill(); } };
  const brow = (x1, y1, x2, y2, bend = 0) => { g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo((x1 + x2) / 2, (y1 + y2) / 2 + bend, x2, y2); g.stroke(); };
  const X = (x) => { g.beginPath(); g.moveTo(x - 22, cy - 32); g.lineTo(x + 22, cy + 12); g.moveTo(x + 22, cy - 32); g.lineTo(x - 22, cy + 12); g.stroke(); };
  const m = {
    smile() { eye(cx - 55, 20); eye(cx + 55, 20); brow(cx - 80, cy - 70, cx - 28, cy - 78); brow(cx + 28, cy - 78, cx + 80, cy - 70); brow(cx - 50, cy + 60, cx + 55, cy + 55, 100); },
    wow() { eye(cx - 55, 26); eye(cx + 55, 26); brow(cx - 90, cy - 85, cx - 22, cy - 88, -50); brow(cx + 22, cy - 88, cx + 90, cy - 85, -50); g.beginPath(); g.ellipse(cx, cy + 75, 30, 42, 0, 0, 7); g.fill(); g.fillStyle = '#c24a3a'; g.beginPath(); g.ellipse(cx, cy + 88, 18, 20, 0, 0, 7); g.fill(); },
    worry() { eye(cx - 55, 22); eye(cx + 55, 22); brow(cx - 85, cy - 55, cx - 28, cy - 85); brow(cx + 28, cy - 85, cx + 85, cy - 55); brow(cx - 45, cy + 85, cx + 45, cy + 85, -45); },
    smug() { g.beginPath(); g.moveTo(cx - 80, cy - 8); g.lineTo(cx - 30, cy - 8); g.moveTo(cx + 30, cy - 8); g.lineTo(cx + 80, cy - 8); g.stroke(); brow(cx - 85, cy - 55, cx - 28, cy - 62); brow(cx + 28, cy - 62, cx + 85, cy - 45); brow(cx - 40, cy + 62, cx + 60, cy + 45, 50); },
    sad() { eye(cx - 55, 20); eye(cx + 55, 20); brow(cx - 85, cy - 55, cx - 28, cy - 85); brow(cx + 28, cy - 85, cx + 85, cy - 55); brow(cx - 45, cy + 90, cx + 45, cy + 90, -70); },
    dead() { X(cx - 55); X(cx + 55); brow(cx - 45, cy + 80, cx + 45, cy + 80, 0); },
    angry() { eye(cx - 55, 20); eye(cx + 55, 20); brow(cx - 85, cy - 85, cx - 25, cy - 55); brow(cx + 25, cy - 55, cx + 85, cy - 85); brow(cx - 45, cy + 85, cx + 45, cy + 85, -30); },
    grin() { eye(cx - 55, 22); eye(cx + 55, 22); brow(cx - 80, cy - 75, cx - 28, cy - 85, -20); brow(cx + 28, cy - 85, cx + 80, cy - 75, -20); g.beginPath(); g.moveTo(cx - 70, cy + 45); g.quadraticCurveTo(cx, cy + 130, cx + 70, cy + 45); g.closePath(); g.fillStyle = '#1b1210'; g.fill(); g.fillStyle = '#fff'; g.fillRect(cx - 50, cy + 48, 100, 18); }
  };
  (m[mood] || m.smile)();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return (faceCache[key] = t);
}
export function makeStick({ shirt = 0x2f7f6f, hat = null, glasses = false, mood = 'smile', skin = '#f6e9d4', headR = .62, bodyScale = 1 } = {}) {
  const root = new THREE.Group(); const limb = std(INK); const ud = root.userData; ud.mood = mood; ud.skin = skin;
  const body = new THREE.Group(); root.add(body); ud.body = body;
  const torso = outlined(new THREE.Mesh(new THREE.CapsuleGeometry(.36, .55, 8, 24), std(shirt))); torso.position.y = 1.55; torso.scale.set(1, 1, .8); body.add(torso);
  const headMat = new THREE.MeshStandardMaterial({ map: faceTex(mood, skin), roughness: .7 });
  const head = outlined(new THREE.Mesh(new THREE.SphereGeometry(headR, 48, 32), headMat), .03); head.position.y = 2.5; body.add(head); ud.head = head; ud.headMat = headMat;
  if (hat === 'explorer') {
    const brim = outlined(new THREE.Mesh(new THREE.CylinderGeometry(.85, .85, .06, 40), std(0xb88a4a)), .05); brim.position.set(0, 2.98, .02);
    const crown = outlined(new THREE.Mesh(new THREE.CylinderGeometry(.42, .5, .36, 32), std(0xb88a4a)), .05); crown.position.set(0, 3.16, 0);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(.505, .515, .1, 32), std(0x5a3a1c)); band.position.set(0, 3.04, 0); body.add(brim, crown, band);
  }
  if (hat === 'hardhat') { const d = outlined(new THREE.Mesh(new THREE.SphereGeometry(.66, 32, 16, 0, 6.3, 0, 1.5), std(0xffb020)), .04); d.position.set(0, 2.62, 0); body.add(d); }
  if (glasses) for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.TorusGeometry(.17, .025, 10, 28), std(INK)); r.position.set(s * .22, 2.5, .6); body.add(r); }
  const arm = (s) => { const p = new THREE.Group(); p.position.set(s * .4, 1.95, 0);
    const a = outlined(new THREE.Mesh(new THREE.CylinderGeometry(.055, .055, .85, 12), limb), .08); a.position.y = -.42;
    const h = outlined(new THREE.Mesh(new THREE.SphereGeometry(.12, 16, 12), std(0xf6e9d4)), .08); h.position.y = -.9; p.add(a, h); body.add(p); return p; };
  ud.armL = arm(-1); ud.armR = arm(1);
  const leg = (s) => { const p = new THREE.Group(); p.position.set(s * .2, 1.12, 0);
    const l = outlined(new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, 1.1, 12), limb), .08); l.position.y = -.55;
    const f = outlined(new THREE.Mesh(new THREE.SphereGeometry(.16, 16, 12), std(0x3b2418)), .08); f.scale.set(1, .6, 1.5); f.position.set(0, -1.1, .08); p.add(l, f); root.add(p); return p; };
  ud.legL = leg(-1); ud.legR = leg(1); root.scale.setScalar(bodyScale);
  return root;
}
export function setMood(actor, mood) { const u = actor.userData; if (u.mood === mood) return; u.mood = mood; u.headMat.map = faceTex(mood, u.skin); u.headMat.needsUpdate = true; }
const POSES = {
  idle: { aL: [0, 0, .12], aR: [0, 0, -.12] }, point: { aL: [0, 0, .12], aR: [-2.5, 0, -.15] }, hold: { aL: [-1.2, 0, .5], aR: [-1.2, 0, -.5] },
  shrug: { aL: [0, 0, 1.0], aR: [0, 0, -1.0] }, up: { aL: [0, 0, 2.7], aR: [0, 0, -2.7] }, wave: { aL: [0, 0, .12], aR: [0, 0, -2.6] },
  think: { aL: [0, 0, .12], aR: [-2.3, 0, -.3] }, thumbs: { aL: [0, 0, .12], aR: [-1.8, 0, -.5] }, present: { aL: [-1.0, 0, 1.3], aR: [-1.0, 0, -1.3] }
};
export function animate(actor, t, pose = 'idle', phase = 0) {
  const u = actor.userData, p = POSES[pose] || POSES.idle, k = t * 3.2 + phase;
  const sw = (n) => Math.sin(k + n) * .07;
  u.armL.rotation.set(p.aL[0] + sw(0), p.aL[1], p.aL[2] + sw(1)); u.armR.rotation.set(p.aR[0] + sw(2) + (pose === 'wave' ? Math.sin(t * 9) * .4 : 0), p.aR[1], p.aR[2] + sw(3));
  u.body.position.y = Math.sin(k * .9) * .035; u.body.rotation.z = Math.sin(k * .5) * .02; u.head.rotation.z = Math.sin(k * .7 + 1) * .05; u.head.rotation.x = Math.sin(k * .6) * .03;
  u.legL.rotation.x = Math.sin(k * .45) * .04; u.legR.rotation.x = -Math.sin(k * .45) * .04;
}
