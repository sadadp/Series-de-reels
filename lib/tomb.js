import * as THREE from 'three';
import { outlined } from './stick.js';
function brickTex() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  g.fillStyle = '#8a5a30'; g.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) { const ox = (y % 2) * 64; const l = 0.9 + Math.random() * .16;
    g.fillStyle = `rgb(${168 * l | 0},${112 * l | 0},${62 * l | 0})`; g.fillRect(x * 128 + ox + 3, y * 64 + 3, 122, 58); }
  g.strokeStyle = '#3a2412'; g.lineWidth = 6; for (let y = 0; y <= 8; y++) { g.beginPath(); g.moveTo(0, y * 64); g.lineTo(512, y * 64); g.stroke(); for (let x = 0; x < 4; x++) { const ox = (y % 2) * 64; g.beginPath(); g.moveTo(x * 128 + ox, y * 64); g.lineTo(x * 128 + ox, y * 64 + 64); g.stroke(); } }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function glyphTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 1024; const g = c.getContext('2d');
  g.fillStyle = '#d8a96a'; g.fillRect(0, 0, 512, 1024); g.strokeStyle = '#6b4423'; g.fillStyle = '#6b4423'; g.lineWidth = 6;
  for (let r = 0; r < 8; r++) for (let k = 0; k < 3; k++) { const x = 90 + k * 150, y = 90 + r * 118; const t = (r * 3 + k) % 4;
    g.beginPath(); if (t === 0) g.arc(x, y, 34, 0, 7); else if (t === 1) { g.moveTo(x - 36, y + 30); g.lineTo(x, y - 36); g.lineTo(x + 36, y + 30); g.closePath(); } else if (t === 2) { g.moveTo(x - 38, y); g.quadraticCurveTo(x, y - 40, x + 38, y); g.quadraticCurveTo(x, y + 40, x - 38, y); } else { g.moveTo(x, y - 38); g.lineTo(x, y + 38); g.moveTo(x - 28, y - 10); g.lineTo(x + 28, y - 10); } g.stroke(); }
  g.lineWidth = 14; g.strokeStyle = '#2f7f6f'; g.strokeRect(14, 14, 484, 996);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export function makeJar(scale = 1) {
  const pts = [[0, 0], [.34, 0], [.5, .12], [.56, .45], [.46, .78], [.3, .92], [.3, 1.02], [.38, 1.06], [.38, 1.16], [0, 1.16]].map(([x, y]) => new THREE.Vector2(x, y));
  const sm = new THREE.SplineCurve(pts).getPoints(60); const jar = new THREE.Mesh(new THREE.LatheGeometry(sm, 64), new THREE.MeshStandardMaterial({ color: 0xe9a33a, roughness: .25, emissive: 0xc9740c, emissiveIntensity: .55 }));
  outlined(jar, .03); const lid = outlined(new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, .1, 32), new THREE.MeshStandardMaterial({ color: 0x8a5a2a, roughness: .8 })), .05); lid.position.y = 1.2; jar.add(lid);
  const l = new THREE.PointLight(0xffb43a, 6, 6, 2); l.position.y = .6; jar.add(l); jar.scale.setScalar(scale); return jar;
}
export function makeTomb(scene, { pedestalJar = true } = {}) {
  scene.background = new THREE.Color(0x1b0f08); scene.fog = new THREE.Fog(0x2a160a, 9, 26);
  const bt = brickTex(); const mat = (rep) => { const t = bt.clone(); t.needsUpdate = true; t.repeat.set(...rep); return new THREE.MeshStandardMaterial({ map: t, roughness: .95 }); };
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 30), mat([6, 7])); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(24, 10), mat([6, 2.5])); back.position.set(0, 5, -6); back.receiveShadow = true; scene.add(back);
  const left = new THREE.Mesh(new THREE.PlaneGeometry(30, 10), mat([7, 2.5])); left.position.set(-8, 5, 4); left.rotation.y = Math.PI / 2; left.receiveShadow = true; scene.add(left);
  const right = left.clone(); right.position.x = 8; right.rotation.y = -Math.PI / 2; scene.add(right);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(24, 30), mat([6, 7])); ceil.position.y = 8; ceil.rotation.x = Math.PI / 2; scene.add(ceil);
  const gt = glyphTex(); for (const x of [-4.6, 4.6]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 4.8), new THREE.MeshStandardMaterial({ map: gt, roughness: .9 })); p.position.set(x, 3.2, -5.95); scene.add(p); }
  const ped = outlined(new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.4, 1.8), new THREE.MeshStandardMaterial({ color: 0xd8b27a, roughness: .9 })), .02); ped.position.set(0, .7, -2.2); ped.receiveShadow = true; scene.add(ped);
  const jar = makeJar(1.1); jar.position.set(0, 1.4, -2.2); if (pedestalJar) scene.add(jar);
  scene.add(new THREE.HemisphereLight(0xffd9a0, 0x3a2010, .35));
  for (const [x, z] of [[-3.2, -4.6], [3.2, -4.6], [-5, 1], [5, 1]]) {
    const torch = new THREE.Mesh(new THREE.CylinderGeometry(.07, .1, 1.1, 10), new THREE.MeshStandardMaterial({ color: 0x4a2a14 })); torch.position.set(x, 3.3, z); scene.add(torch);
    const fl = new THREE.Mesh(new THREE.ConeGeometry(.2, .55, 12), new THREE.MeshBasicMaterial({ color: 0xffa31a })); fl.position.set(x, 4.1, z); scene.add(fl);
    const pl = new THREE.PointLight(0xff8a2a, 22, 14, 1.8); pl.position.set(x, 4, z + .5); scene.add(pl); }
  const sun = new THREE.SpotLight(0xffe0a0, 90, 20, .45, .7, 1.2); sun.position.set(0, 9, 0); sun.target = ped; sun.castShadow = true; scene.add(sun, sun.target);
  const d = new THREE.BufferGeometry(); const n = 220, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = (Math.random() - .5) * 9; a[i * 3 + 1] = Math.random() * 6; a[i * 3 + 2] = -6 + Math.random() * 9; }
  d.setAttribute('position', new THREE.BufferAttribute(a, 3)); scene.add(new THREE.Points(d, new THREE.PointsMaterial({ color: 0xffd9a0, size: .045, transparent: true, opacity: .8 })));
  return { jar, ped };
}
