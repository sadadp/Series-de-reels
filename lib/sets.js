import * as THREE from 'three';
import { outlined, std, faceTex } from './stick.js';
const R = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const cv = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const tex = (map, rep, extra = {}) => { const t = map.clone(); t.needsUpdate = true; t.repeat.set(...rep); return new THREE.MeshStandardMaterial({ map: t, roughness: .95, ...extra }); };
const brickMap = (base, rgb, line) => cv(512, 512, (g) => { g.fillStyle = base; g.fillRect(0, 0, 512, 512); for (let y = 0; y < 8; y++) for (let x = 0; x < 5; x++) { const o = (y % 2) * 64, l = .9 + R() * .16; g.fillStyle = `rgb(${rgb[0] * l | 0},${rgb[1] * l | 0},${rgb[2] * l | 0})`; g.fillRect(x * 128 + o + 3, y * 64 + 3, 122, 58); } g.strokeStyle = line; g.lineWidth = 6; for (let y = 0; y <= 8; y++) { g.beginPath(); g.moveTo(0, y * 64); g.lineTo(512, y * 64); g.stroke(); for (let x = 0; x < 5; x++) { const o = (y % 2) * 64; g.beginPath(); g.moveTo(x * 128 + o, y * 64); g.lineTo(x * 128 + o, y * 64 + 64); g.stroke(); } } });
const tileMap = (a, b) => cv(512, 512, (g) => { for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? a : b; g.fillRect(x * 64, y * 64, 64, 64); } g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 3; for (let i = 0; i <= 8; i++) { g.beginPath(); g.moveTo(i * 64, 0); g.lineTo(i * 64, 512); g.moveTo(0, i * 64); g.lineTo(512, i * 64); g.stroke(); } });
const plane = (w, h, mat, pos, rot = [0, 0, 0]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); m.position.set(...pos); m.rotation.set(...rot); m.receiveShadow = true; return m; };
const box = (w, h, d, color, pos, ol = .02) => { const m = outlined(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), std(color)), ol); m.position.set(...pos); m.receiveShadow = true; return m; };
export function makeJar(scale = 1, glow = true) {
  const pts = [[0, 0], [.34, 0], [.5, .12], [.56, .45], [.46, .78], [.3, .92], [.3, 1.02], [.38, 1.06], [.38, 1.16], [0, 1.16]].map(([x, y]) => new THREE.Vector2(x, y));
  const jar = new THREE.Mesh(new THREE.LatheGeometry(new THREE.SplineCurve(pts).getPoints(60), 64), new THREE.MeshStandardMaterial({ color: 0xe9a33a, roughness: .25, emissive: 0xc9740c, emissiveIntensity: .55 }));
  outlined(jar, .03); const lid = outlined(new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, .1, 32), std(0x8a5a2a)), .05); lid.position.y = 1.2; jar.add(lid);
  jar.scale.setScalar(scale); return jar;
}
const light = (g, c, i, d, x, y, z) => { const l = new THREE.PointLight(c, i, d, 1.8); l.position.set(x, y, z); g.add(l); return l; };
const dust = (g, n, w, h, d, z0, col = 0xffd9a0) => { const geo = new THREE.BufferGeometry(); const a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = (R() - .5) * w; a[i * 3 + 1] = R() * h; a[i * 3 + 2] = z0 + R() * d; } geo.setAttribute('position', new THREE.BufferAttribute(a, 3)); const p = new THREE.Points(geo, new THREE.PointsMaterial({ color: col, size: .05, transparent: true, opacity: .8 })); g.add(p); return p; };
export const SETS = {
  tomb(g) {
    const mk = (rep) => tex(brickMap('#8a5a30', [168, 112, 62], '#3a2412'), rep);
    g.add(plane(24, 30, mk([6, 7]), [0, 0, 0], [-Math.PI / 2, 0, 0]), plane(24, 10, mk([6, 2.5]), [0, 5, -6]), plane(30, 10, mk([7, 2.5]), [-8, 5, 4], [0, Math.PI / 2, 0]), plane(30, 10, mk([7, 2.5]), [8, 5, 4], [0, -Math.PI / 2, 0]), plane(24, 30, mk([6, 7]), [0, 8, 0], [Math.PI / 2, 0, 0]));
    const gt = cv(512, 1024, (c) => { c.fillStyle = '#d8a96a'; c.fillRect(0, 0, 512, 1024); c.strokeStyle = '#6b4423'; c.lineWidth = 6; for (let r = 0; r < 8; r++) for (let k = 0; k < 3; k++) { const x = 90 + k * 150, y = 90 + r * 118, t = (r * 3 + k) % 4; c.beginPath(); if (t === 0) c.arc(x, y, 34, 0, 7); else if (t === 1) { c.moveTo(x - 36, y + 30); c.lineTo(x, y - 36); c.lineTo(x + 36, y + 30); c.closePath(); } else if (t === 2) { c.moveTo(x - 38, y); c.quadraticCurveTo(x, y - 40, x + 38, y); c.quadraticCurveTo(x, y + 40, x - 38, y); } else { c.moveTo(x, y - 38); c.lineTo(x, y + 38); c.moveTo(x - 28, y - 10); c.lineTo(x + 28, y - 10); } c.stroke(); } c.lineWidth = 14; c.strokeStyle = '#2f7f6f'; c.strokeRect(14, 14, 484, 996); });
    for (const x of [-4.6, 4.6, -1.6, 1.6]) g.add(plane(2.4, 4.8, new THREE.MeshStandardMaterial({ map: gt, roughness: .9 }), [x, 3.2, -5.95]));
    const ped = box(1.8, 1.4, 1.8, 0xd8b27a, [0, .7, -2.2]); g.add(ped); const jar = makeJar(1.1); jar.position.set(0, 1.4, -2.2); g.add(jar); g.userData.jar = jar;
    g.add(new THREE.HemisphereLight(0xffd9a0, 0x3a2010, .35));
    for (const [x, z] of [[-3.2, -4.6], [3.2, -4.6], [-5, 1], [5, 1]]) { const t = new THREE.Mesh(new THREE.CylinderGeometry(.07, .1, 1.1, 10), std(0x4a2a14)); t.position.set(x, 3.3, z); const f = new THREE.Mesh(new THREE.ConeGeometry(.2, .55, 12), new THREE.MeshBasicMaterial({ color: 0xffa31a })); f.position.set(x, 4.1, z); g.add(t, f); light(g, 0xff8a2a, 22, 14, x, 4, z + .5); }
    const sun = new THREE.SpotLight(0xffe0a0, 90, 20, .45, .7, 1.2); sun.position.set(0, 9, 0); sun.target = ped; sun.castShadow = true; g.add(sun, sun.target);
    const dp = dust(g, 220, 9, 6, 9, -6); return { bg: 0x1b0f08, fog: [0x2a160a, 9, 26], exposure: .9, update(t) { dp.rotation.y = t * .02; jar.rotation.y = t * .5; } };
  },
  kitchen(g) {
    g.add(plane(24, 12, tex(tileMap('#ffe9b0', '#ffd98a'), [6, 3]), [0, 6, -6]), plane(24, 30, tex(tileMap('#b88b5a', '#a67a4a'), [5, 6]), [0, 0, 0], [-Math.PI / 2, 0, 0]), plane(30, 12, new THREE.MeshStandardMaterial({ color: 0xffd27a }), [-9, 6, 4], [0, Math.PI / 2, 0]), plane(30, 12, new THREE.MeshStandardMaterial({ color: 0xffd27a }), [9, 6, 4], [0, -Math.PI / 2, 0]));
    g.add(box(14, 1.6, 2.4, 0x6b4a8a, [0, .8, -4.6]), box(14, .18, 2.7, 0xe8d3a8, [0, 1.69, -4.6]));
    const win = plane(3.2, 3.6, new THREE.MeshBasicMaterial({ color: 0xbfeaff }), [-3.5, 4.6, -5.95]); g.add(win);
    g.add(box(.14, 3.6, .14, 0x6b4a8a, [-3.5, 4.6, -5.9]), box(3.4, .14, .14, 0x6b4a8a, [-3.5, 4.6, -5.9]));
    g.add(box(7, .2, 1, 0x8a5a2a, [3.8, 4.2, -5.5])); const js = []; for (let i = 0; i < 5; i++) { const j = makeJar(.6); j.position.set(1.4 + i * 1.3, 4.3, -5.5); g.add(j); js.push(j); }
    const jar = makeJar(1.1); jar.position.set(1.2, 1.78, -4.6); g.add(jar); g.userData.jar = jar;
    g.add(new THREE.HemisphereLight(0xfff0d0, 0x6b4a2a, 1.1)); const sun = new THREE.DirectionalLight(0xfff0c0, 2.2); sun.position.set(-4, 8, 6); sun.castShadow = true; sun.shadow.camera.left = -8; sun.shadow.camera.right = 8; sun.shadow.camera.top = 8; sun.shadow.camera.bottom = -2; g.add(sun);
    const dp = dust(g, 150, 10, 6, 8, -5); return { bg: 0xffe2a0, fog: [0xffe2a0, 14, 34], exposure: 1.0, update(t) { dp.position.y = Math.sin(t * .3) * .1; } };
  },
  meadow(g) {
    const hill = new THREE.Mesh(new THREE.SphereGeometry(40, 48, 24), std(0x5fc25a)); hill.position.set(0, -39.2, -10); hill.receiveShadow = true; g.add(hill);
    for (let i = 0; i < 70; i++) { const a = R() * 6.28, r = 2 + R() * 16, x = Math.cos(a) * r, z = -6 + Math.sin(a) * r * .7; const st = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .5, 6), std(0x2e8a3a)); st.position.set(x, .25, z); const hd = new THREE.Mesh(new THREE.SphereGeometry(.16, 12, 8), std([0xff6b8a, 0xffe14a, 0xffffff, 0xb36bff][i % 4])); hd.position.set(x, .55, z); g.add(st, hd); }
    const hive = new THREE.Group(); for (let i = 0; i < 4; i++) { const s = outlined(new THREE.Mesh(new THREE.CylinderGeometry(.95 - i * .06, 1.0 - i * .06, .55, 24), std(i % 2 ? 0xe6b45a : 0xf0c36a)), .03); s.position.y = .3 + i * .55; hive.add(s); } const hole = new THREE.Mesh(new THREE.CircleGeometry(.2, 20), new THREE.MeshBasicMaterial({ color: 0x1b1210 })); hole.position.set(0, .6, 1.03); hive.add(hole); hive.position.set(-1.5, 0, -4); g.add(hive);
    const sunM = new THREE.Mesh(new THREE.SphereGeometry(2, 24, 16), new THREE.MeshBasicMaterial({ color: 0xfff3a0 })); sunM.position.set(10, 14, -30); g.add(sunM);
    g.add(new THREE.HemisphereLight(0xcfeaff, 0x5fc25a, 1.3)); const sun = new THREE.DirectionalLight(0xfff2c0, 2.6); sun.position.set(6, 10, 5); sun.castShadow = true; sun.shadow.camera.left = -10; sun.shadow.camera.right = 10; sun.shadow.camera.top = 10; sun.shadow.camera.bottom = -4; g.add(sun);
    const bees = []; for (let i = 0; i < 9; i++) { const b = new THREE.Group(); const body = outlined(new THREE.Mesh(new THREE.SphereGeometry(.22, 16, 12), std(0xffd23a)), .08); body.scale.set(1.3, 1, 1); b.add(body); for (const x of [-.08, .1]) { const s = new THREE.Mesh(new THREE.TorusGeometry(.2, .03, 6, 16), std(0x1b1210)); s.position.x = x; s.rotation.y = Math.PI / 2; s.scale.set(1, 1, 1); b.add(s); } const w = new THREE.Mesh(new THREE.SphereGeometry(.16, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .75 })); w.scale.set(.5, .1, 1); w.position.set(0, .22, .1); b.add(w); const w2 = w.clone(); w2.position.z = -.1; b.add(w2); b.userData = { w, w2, ph: i * .9, r: 1.4 + (i % 4) * .5, y: 1.4 + (i % 3) * .5 }; g.add(b); bees.push(b); }
    return { bg: 0x9fd8ff, fog: [0xbfe6ff, 20, 60], exposure: 1.0, update(t) { bees.forEach((b) => { const u = b.userData, a = t * .9 + u.ph; b.position.set(-1.5 + Math.cos(a) * u.r, u.y + Math.sin(t * 2 + u.ph) * .15, -3 + Math.sin(a) * u.r * .6); b.rotation.y = -a; const f = Math.sin(t * 40 + u.ph) * .6; u.w.rotation.z = f; u.w2.rotation.z = -f; }); } };
  },
  micro(g) {
    g.add(plane(40, 30, new THREE.MeshStandardMaterial({ color: 0x083a3d, roughness: 1 }), [0, 5, -9]));
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.MeshStandardMaterial({ color: 0xf0a020, emissive: 0xb86a08, emissiveIntensity: .8, roughness: .3 })); wall.position.set(5.5, 3, -2.5); wall.rotation.y = -.9; g.add(wall); g.userData.wall = wall;
    for (let i = 0; i < 6; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(.3, 16, 12), std(0xf0a020, { emissive: 0xb86a08, emissiveIntensity: .6 })); d.scale.set(.8, 1.4, .8); d.position.set(3.2 + i * .45, 5 - (i % 3) * .5, -1.6 - i * .35); g.add(d); }
    g.add(new THREE.HemisphereLight(0x8fffe0, 0x103a3a, 1.0)); const sp = new THREE.SpotLight(0xffd080, 160, 30, .8, .6, 1.2); sp.position.set(2, 8, 6); sp.target.position.set(0, 2, 0); g.add(sp, sp.target);
    const mics = []; for (let i = 0; i < 6; i++) { const m = new THREE.Group(); const b = outlined(new THREE.Mesh(new THREE.SphereGeometry(.55, 32, 24), new THREE.MeshStandardMaterial({ map: faceTex('worry', '#8be07a'), roughness: .6 })), .05); b.rotation.y = 0; m.add(b); for (let k = 0; k < 8; k++) { const sp2 = new THREE.Mesh(new THREE.ConeGeometry(.07, .22, 6), std(0x4fb04a)); const a = k / 8 * 6.28; sp2.position.set(Math.cos(a) * .55, Math.sin(a) * .55, 0); sp2.rotation.z = a - Math.PI / 2; m.add(sp2); } m.userData = { b, ph: i * 1.3, x: -3.6 + (i % 3) * 1.9, y: 1.3 + Math.floor(i / 3) * 1.8, z: -.5 - (i % 2) }; g.add(m); mics.push(m); }
    const dp = dust(g, 200, 12, 8, 8, -6, 0x9fffe0); g.userData.mics = mics;
    return { bg: 0x04282b, fog: [0x04282b, 8, 24], exposure: 1.0, update(t, p = {}) { const fade = p.fade || 0; mics.forEach((m) => { const u = m.userData; m.position.set(u.x + Math.sin(t * .8 + u.ph) * .3 + fade * 1.2, u.y + Math.cos(t * .9 + u.ph) * .25 - fade * .5, u.z); m.rotation.y = .6 + Math.sin(t * .5 + u.ph) * .2; m.scale.setScalar(1 - fade * .35); const b = u.b; const mood = fade > .45 ? 'dead' : (p.thirsty ? 'sad' : 'worry'); b.material.map = faceTex(mood, '#8be07a'); }); dp.rotation.y = t * .03; } };
  },
  lab(g) {
    g.add(plane(24, 12, tex(tileMap('#e8f4ff', '#cfe6f7'), [8, 4]), [0, 6, -6]), plane(24, 30, tex(tileMap('#9ab8cc', '#8aa8bc'), [6, 6]), [0, 0, 0], [-Math.PI / 2, 0, 0]), plane(30, 12, new THREE.MeshStandardMaterial({ color: 0xbfe0f5 }), [-9, 6, 4], [0, Math.PI / 2, 0]), plane(30, 12, new THREE.MeshStandardMaterial({ color: 0xbfe0f5 }), [9, 6, 4], [0, -Math.PI / 2, 0]));
    g.add(box(12, 1.7, 2.2, 0x35506b, [0, .85, -4.4]), box(12, .15, 2.4, 0xdfe9f2, [0, 1.78, -4.4]));
    const bk = (x, col, h) => { const b = outlined(new THREE.Mesh(new THREE.CylinderGeometry(.35, .38, h, 20), new THREE.MeshStandardMaterial({ color: col, transparent: true, opacity: .8, roughness: .1, emissive: col, emissiveIntensity: .25 })), .03); b.position.set(x, 1.86 + h / 2, -4.4); g.add(b); return b; };
    bk(-3, 0xff6b8a, 1); bk(-1.8, 0x6bd0ff, 1.3); bk(2.8, 0xb8ff6b, 1.1); bk(4, 0xffe14a, 1.5);
    const bd = plane(6.4, 3.6, new THREE.MeshStandardMaterial({ map: cv(512, 288, (c) => { c.fillStyle = '#ffffff'; c.fillRect(0, 0, 512, 288); c.fillStyle = '#1b1210'; c.font = '800 40px sans-serif'; c.fillText('pH', 30, 70); for (let i = 0; i < 15; i++) { c.fillStyle = `hsl(${i * 8},85%,55%)`; c.fillRect(30 + i * 30, 110, 28, 70); c.fillStyle = '#1b1210'; c.font = '600 18px sans-serif'; c.fillText(i, 38 + i * 30, 205); } }), roughness: .8 }), [-4.4, 4.5, -5.9]); g.add(bd);
    g.add(new THREE.HemisphereLight(0xeaf6ff, 0x5a7a90, 1.3)); const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.position.set(-3, 9, 7); sun.castShadow = true; sun.shadow.camera.left = -8; sun.shadow.camera.right = 8; sun.shadow.camera.top = 8; sun.shadow.camera.bottom = -2; g.add(sun);
    return { bg: 0xcfe9f8, fog: [0xcfe9f8, 14, 34], exposure: 1.0, update() {} };
  },
  dig(g) {
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), std(0xb5683a)); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; g.add(ground);
    for (const [x, z, s, c] of [[-14, -16, 9, 0x8c4a2a], [8, -20, 13, 0xa05a32], [20, -12, 8, 0x7a4426], [-4, -26, 14, 0x9a5430]]) { const h = new THREE.Mesh(new THREE.SphereGeometry(s, 32, 16), std(c)); h.position.set(x, -s * .5, z); h.scale.y = .8; g.add(h); }
    const pit = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.1, .1, 40), std(0x5a2e18)); pit.position.set(0, .02, -2.2); g.add(pit);
    const pts = [[0, 0], [.3, 0], [.5, .15], [.6, .5], [.5, .85], [.34, 1.0], [.38, 1.08], [0, 1.08]].map(([x, y]) => new THREE.Vector2(x, y)); const pot = new THREE.Mesh(new THREE.LatheGeometry(new THREE.SplineCurve(pts).getPoints(50), 56), std(0xc4622e)); outlined(pot, .03); pot.position.set(0, -.2, -2.2); g.add(pot); g.userData.pot = pot;
    const stain = new THREE.Mesh(new THREE.TorusGeometry(.33, .05, 8, 28), new THREE.MeshStandardMaterial({ color: 0xe9a33a, emissive: 0xc9740c, emissiveIntensity: .8 })); stain.rotation.x = Math.PI / 2; stain.position.set(0, .86, -2.2); g.add(stain);
    for (let i = 0; i < 9; i++) { const s = outlined(new THREE.Mesh(new THREE.DodecahedronGeometry(.18 + R() * .15), std(0xa0522d)), .05); const a = R() * 6.28, r = 1.4 + R() * 1.1; s.position.set(Math.cos(a) * r, .12, -2.2 + Math.sin(a) * r); g.add(s); }
    for (const x of [-3.2, 3.2]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, 3, 8), std(0x3a2412)); p.position.set(x, 1.5, -4.5); g.add(p); }
    const rope = new THREE.Mesh(new THREE.BoxGeometry(6.4, .06, .06), std(0xf0e0b0)); rope.position.set(0, 2.8, -4.5); g.add(rope);
    const sun = new THREE.Mesh(new THREE.SphereGeometry(3, 32, 16), new THREE.MeshBasicMaterial({ color: 0xffd08a })); sun.position.set(-8, 8, -30); g.add(sun);
    g.add(new THREE.HemisphereLight(0xffc89a, 0x7a3a20, 1.0)); const d = new THREE.DirectionalLight(0xffb070, 3); d.position.set(-6, 5, 4); d.castShadow = true; d.shadow.camera.left = -8; d.shadow.camera.right = 8; d.shadow.camera.top = 8; d.shadow.camera.bottom = -4; g.add(d);
    const dp = dust(g, 160, 14, 5, 10, -8, 0xffd9a0); return { bg: 0xff9a5a, fog: [0xffa268, 14, 44], exposure: 1.0, update(t) { dp.position.x = Math.sin(t * .2) * .4; } };
  }
};
