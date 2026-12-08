import * as THREE from 'three';
const OUT = new THREE.MeshBasicMaterial({ color: 0x1b1210, side: THREE.BackSide });
export function outlined(mesh, t = 0.035) {
  const h = new THREE.Mesh(mesh.geometry, OUT); h.scale.setScalar(1 + t); mesh.add(h); mesh.castShadow = true; return mesh;
}
function faceTex(mood) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d');
  g.fillStyle = '#f6e9d4'; g.fillRect(0, 0, 1024, 512);
  const cx = 256, cy = 270; g.lineCap = 'round'; g.strokeStyle = '#1b1210'; g.fillStyle = '#1b1210'; g.lineWidth = 9;
  const eye = (x, r) => { g.beginPath(); g.ellipse(x, cy - 10, r * .8, r * 1.15, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x + r * .25, cy - 10 - r * .4, r * .3, 0, 7); g.fill(); g.fillStyle = '#1b1210'; };
  if (mood === 'wow') { eye(cx - 55, 26); eye(cx + 55, 26);
    g.beginPath(); g.moveTo(cx - 90, cy - 85); g.quadraticCurveTo(cx - 55, cy - 112, cx - 22, cy - 88); g.stroke();
    g.beginPath(); g.moveTo(cx + 22, cy - 88); g.quadraticCurveTo(cx + 55, cy - 112, cx + 90, cy - 85); g.stroke();
    g.beginPath(); g.ellipse(cx, cy + 75, 30, 42, 0, 0, 7); g.fill(); g.fillStyle = '#c24a3a'; g.beginPath(); g.ellipse(cx, cy + 88, 18, 20, 0, 0, 7); g.fill(); }
  else { eye(cx - 55, 20); eye(cx + 55, 20);
    g.beginPath(); g.moveTo(cx - 80, cy - 70); g.lineTo(cx - 28, cy - 78); g.stroke();
    g.beginPath(); g.moveTo(cx + 28, cy - 78); g.lineTo(cx + 80, cy - 70); g.stroke();
    g.beginPath(); g.moveTo(cx - 50, cy + 60); g.quadraticCurveTo(cx, cy + 105, cx + 55, cy + 55); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const std = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: .85, metalness: 0, ...extra });
export function makeStick({ shirt = 0x2f7f6f, hat = null, mood = 'smile' } = {}) {
  const root = new THREE.Group(); const limb = std(0x1b1210);
  const torso = outlined(new THREE.Mesh(new THREE.CapsuleGeometry(.36, .55, 8, 24), std(shirt))); torso.position.y = 1.55; torso.scale.set(1, 1, .8); root.add(torso);
  const head = outlined(new THREE.Mesh(new THREE.SphereGeometry(.62, 48, 32), new THREE.MeshStandardMaterial({ map: faceTex(mood), roughness: .7 })), .03);
  head.position.y = 2.5; root.add(head); root.userData.head = head;
  if (hat === 'explorer') {
    const brim = outlined(new THREE.Mesh(new THREE.CylinderGeometry(.85, .85, .06, 40), std(0xb88a4a)), .05); brim.position.set(0, 2.98, .02);
    const crown = outlined(new THREE.Mesh(new THREE.CylinderGeometry(.42, .5, .36, 32), std(0xb88a4a)), .05); crown.position.set(0, 3.16, 0);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(.505, .515, .1, 32), std(0x5a3a1c)); band.position.set(0, 3.04, 0);
    root.add(brim, crown, band);
  }
  const arm = (s) => { const p = new THREE.Group(); p.position.set(s * .4, 1.95, 0);
    const a = outlined(new THREE.Mesh(new THREE.CylinderGeometry(.055, .055, .85, 12), limb), .08); a.position.y = -.42;
    const h = outlined(new THREE.Mesh(new THREE.SphereGeometry(.12, 16, 12), std(0xf6e9d4)), .08); h.position.y = -.9; p.add(a, h); root.add(p); return p; };
  root.userData.armL = arm(-1); root.userData.armR = arm(1);
  const leg = (s) => { const p = new THREE.Group(); p.position.set(s * .2, 1.12, 0);
    const l = outlined(new THREE.Mesh(new THREE.CylinderGeometry(.06, .06, 1.1, 12), limb), .08); l.position.y = -.55;
    const f = outlined(new THREE.Mesh(new THREE.SphereGeometry(.16, 16, 12), std(0x3b2418)), .08); f.scale.set(1, .6, 1.5); f.position.set(0, -1.1, .08); p.add(l, f); root.add(p); return p; };
  root.userData.legL = leg(-1); root.userData.legR = leg(1);
  return root;
}
