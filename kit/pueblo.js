// Pueblito fijo reutilizable. Mismo seed => mismo pueblo en todos los videos.
// Ejes: la calle corre sobre X. Banqueta cercana (z 5..9) = zona de acción frente a cámara.
// Calle z -5..5, banqueta lejana z -9..-5, casas detrás (frente en z≈-12), plaza con reloj al fondo en x≈0.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { canvasTex, rng } from './util.js';

export function createPueblo(scene, { night = false, seed = 7 } = {}) {
  const R = rng(seed);
  const world = new THREE.Group(); scene.add(world);
  const M = (c, r = 0.85, extra = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: 0, ...extra });
  const glow = (c) => new THREE.MeshBasicMaterial({ color: c });
  const add = (geo, m, x = 0, y = 0, z = 0, parent = world) => {
    const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; parent.add(o); return o;
  };
  const rb = (w, h, d, r = 0.12) => new RoundedBoxGeometry(w, h, d, 2, r);

  // ---------- Cielo y luz (nada de fondo negro) ----------
  scene.background = canvasTex(8, 512, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    if (night) { gr.addColorStop(0, '#0d1747'); gr.addColorStop(0.6, '#233d8a'); gr.addColorStop(1, '#3d5fae'); }
    else { gr.addColorStop(0, '#3a8ee8'); gr.addColorStop(0.55, '#7fc0f4'); gr.addColorStop(1, '#d7eeff'); }
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  scene.fog = new THREE.Fog(night ? 0x2a4185 : 0xcde7fb, 80, 210);
  scene.add(new THREE.HemisphereLight(night ? 0x9fb3ff : 0xe8f4ff, night ? 0x313a66 : 0x7f9466, night ? 1.35 : 1.3));
  const sun = new THREE.DirectionalLight(night ? 0xb7c6ff : 0xffdfb0, night ? 1.0 : 2.7);
  sun.position.set(-32, 52, 38); sun.target.position.set(0, 0, -4);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 1, far: 160 });
  sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.05;
  scene.add(sun, sun.target);

  // ---------- Texturas procedurales ----------
  const stoneTex = (base, N = 8, size = 512) => {
    const t = canvasTex(size, size, (g, w, h) => {
      const cs = w / N, S = [];
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) S.push([(i + 0.2 + R() * 0.6) * cs, (j + 0.2 + R() * 0.6) * cs, 0.86 + R() * 0.2]);
      const im = g.createImageData(w, h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const ci = Math.floor(x / cs), cj = Math.floor(y / cs); let d1 = 1e9, d2 = 1e9, k = 1;
        for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
          let ii = ci + di, jj = cj + dj, ox = 0, oy = 0;
          if (ii < 0) { ii += N; ox = -w; } if (ii >= N) { ii -= N; ox = w; }
          if (jj < 0) { jj += N; oy = -h; } if (jj >= N) { jj -= N; oy = h; }
          const s = S[jj * N + ii], d = Math.hypot(x - (s[0] + ox), y - (s[1] + oy));
          if (d < d1) { d2 = d1; d1 = d; k = s[2]; } else if (d < d2) d2 = d;
        }
        const e = Math.min(1, (d2 - d1) / (size / 70)), sh = k * (0.5 + 0.5 * e), o = (y * w + x) * 4;
        im.data[o] = base[0] * sh; im.data[o + 1] = base[1] * sh; im.data[o + 2] = base[2] * sh; im.data[o + 3] = 255;
      }
      g.putImageData(im, 0, 0);
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
  };
  const brickTex = (rw, rh) => {
    const t = canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = '#d9cfc4'; g.fillRect(0, 0, w, h);
      const bh = 32, bw = 64;
      for (let r = 0; r < h / bh; r++) for (let i = -1; i <= w / bw; i++) {
        const v = R() * 26 - 13; g.fillStyle = `rgb(${206 + v},${96 + v * 0.6},${62 + v * 0.4})`;
        g.fillRect(i * bw + (r % 2 ? bw / 2 : 0) + 3, r * bh + 3, bw - 6, bh - 6);
      }
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rw, rh); return t;
  };
  const asphalt = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#6d7078'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1600; i++) { const v = 90 + R() * 40; g.fillStyle = `rgba(${v},${v},${v + 6},0.5)`; g.fillRect(R() * w, R() * h, 2, 2); }
  });
  asphalt.wrapS = asphalt.wrapT = THREE.RepeatWrapping; asphalt.repeat.set(60, 3);

  // ---------- Suelo: pasto, calle con línea amarilla, banquetas de piedra ----------
  const grass = add(new THREE.PlaneGeometry(400, 400), M(night ? 0x2f6a35 : 0x6cc04a, 0.95), 0, 0, 0);
  grass.rotation.x = -Math.PI / 2; grass.castShadow = false;
  const road = add(new THREE.PlaneGeometry(240, 10), new THREE.MeshStandardMaterial({ map: asphalt, roughness: 0.95 }), 0, 0.02, 0);
  road.rotation.x = -Math.PI / 2; road.castShadow = false;
  const dash = M(0xf6c935, 0.6);
  for (let x = -118; x < 120; x += 5) add(new THREE.BoxGeometry(2.6, 0.03, 0.28), dash, x, 0.04, 0).castShadow = false;
  const swTex = stoneTex([186, 182, 178]); swTex.repeat.set(60, 1);
  const swTop = new THREE.MeshStandardMaterial({ map: swTex, roughness: 0.9 }), curb = M(0xb9b6b2, 0.9);
  for (const z of [7, -7]) add(new THREE.BoxGeometry(240, 0.3, 4), [curb, curb, swTop, curb, curb, curb], 0, 0.15, z).castShadow = false;

  // ---------- Plaza central con fuente y edificio del reloj ----------
  const plazaTex = stoneTex([196, 190, 182], 10); plazaTex.repeat.set(4, 4);
  const plaza = add(new THREE.PlaneGeometry(22, 20), new THREE.MeshStandardMaterial({ map: plazaTex, roughness: 0.9 }), 0, 0.03, -19);
  plaza.rotation.x = -Math.PI / 2; plaza.castShadow = false;
  const stone = M(0xd9d2c4, 0.8), water = M(0x5fb7ee, 0.15, { transparent: true, opacity: 0.9 });
  add(new THREE.CylinderGeometry(3.6, 3.9, 0.9, 40), stone, 0, 0.45, -17);
  add(new THREE.CylinderGeometry(3.2, 3.2, 0.12, 40), water, 0, 0.86, -17);
  add(new THREE.CylinderGeometry(0.45, 0.6, 2.6, 16), stone, 0, 1.6, -17);
  add(new THREE.CylinderGeometry(1.5, 0.7, 0.5, 28), stone, 0, 2.95, -17);
  add(new THREE.CylinderGeometry(1.25, 1.25, 0.08, 28), water, 0, 3.17, -17);
  add(new THREE.SphereGeometry(0.4, 16, 12), water, 0, 3.55, -17);

  const cream = M(0xf1e2bf, 0.85), trim = M(0xc2554a, 0.7);
  add(rb(8, 22, 8, 0.2), cream, 0, 11, -33);
  const spire = add(new THREE.ConeGeometry(6, 5.5, 4), trim, 0, 24.75, -33); spire.rotation.y = Math.PI / 4;
  add(new THREE.BoxGeometry(8.6, 0.6, 8.6), trim, 0, 22.1, -33);
  const clock = canvasTex(256, 256, (g, w) => {
    g.fillStyle = '#fffaf0'; g.beginPath(); g.arc(w / 2, w / 2, 120, 0, 7); g.fill();
    g.strokeStyle = '#3a2a1a'; g.lineWidth = 10; g.stroke();
    g.fillStyle = '#3a2a1a'; for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; g.fillRect(w / 2 + Math.cos(a) * 98 - 5, w / 2 + Math.sin(a) * 98 - 5, 10, 10); }
    g.lineCap = 'round'; g.lineWidth = 12; g.beginPath(); g.moveTo(w / 2, w / 2); g.lineTo(w / 2, w / 2 - 70); g.stroke();
    g.lineWidth = 9; g.beginPath(); g.moveTo(w / 2, w / 2); g.lineTo(w / 2 + 52, w / 2 + 20); g.stroke();
  });
  const cf = add(new THREE.CylinderGeometry(2.4, 2.4, 0.3, 40), [M(0x3a2a1a), new THREE.MeshStandardMaterial({ map: clock, roughness: 0.6 }), M(0x3a2a1a)], 0, 17.5, -28.9);
  cf.rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) {
    add(rb(9, 9, 7, 0.2), cream, s * 8.5, 4.5, -32);
    const r = add(new THREE.BoxGeometry(9.6, 0.7, 7.6), trim, s * 8.5, 9.3, -32); r.castShadow = true;
    for (const dx of [-2.4, 2.4]) {
      add(rb(1.9, 2.6, 0.2, 0.05), M(0xffffff, 0.6), s * 8.5 + dx, 5.4, -28.45);
      add(rb(1.5, 2.2, 0.24, 0.05), night ? glow(0xffd98a) : M(0x88c4ec, 0.15), s * 8.5 + dx, 5.4, -28.42);
    }
  }
  add(rb(2.8, 4.4, 0.3, 0.1), M(0x7a4a2a, 0.7), 0, 2.2, -28.9);

  // ---------- Casas de colores / ladrillo ----------
  const houses = [
    { x: -50, w: 11, h: 9, color: 0xf3c4cf, roof: 0x7d5ab5 },
    { x: -36, w: 10, h: 8, brick: true, roof: 0x4a4a55 },
    { x: -22, w: 10, h: 10, color: 0xa8dcc4, roof: 0xc8573a },
    { x: 22, w: 10, h: 8, color: 0xf6dc8c, roof: 0x3a6fc4 },
    { x: 36, w: 11, h: 10, brick: true, roof: 0xc8573a },
    { x: 50, w: 10, h: 8, color: 0xbad4f2, roof: 0xb84a5a },
  ];
  for (const H of houses) {
    const d = 9, z = -16.5, gp = new THREE.Group(); gp.position.set(H.x, 0, z); world.add(gp);
    const wall = H.brick ? new THREE.MeshStandardMaterial({ map: brickTex(H.w / 3, H.h / 3), roughness: 0.9 }) : M(H.color, 0.85);
    add(rb(H.w, H.h, d, 0.15), wall, 0, H.h / 2, 0, gp);
    const sh = new THREE.Shape(); sh.moveTo(-H.w / 2 - 0.7, 0); sh.lineTo(H.w / 2 + 0.7, 0); sh.lineTo(0, H.h * 0.48); sh.closePath();
    const rg = new THREE.ExtrudeGeometry(sh, { depth: d + 1.2, bevelEnabled: false }); rg.translate(0, 0, -(d + 1.2) / 2);
    add(rg, M(H.roof, 0.7), 0, H.h, 0, gp);
    add(rb(1.2, 2.4, 1.2, 0.08), M(0x9b5a3c, 0.8), H.w * 0.28, H.h + 1.6, -1.5, gp);
    add(rb(2.1, 3.4, 0.24, 0.06), M(0xffffff, 0.6), -H.w * 0.22, 1.7, d / 2 + 0.05, gp);
    add(rb(1.7, 3.1, 0.3, 0.06), M([0x8a4b2d, 0x2f5d9b, 0x2f7a4d][Math.floor(R() * 3)], 0.7), -H.w * 0.22, 1.6, d / 2 + 0.08, gp);
    const glass = night ? glow(0xffd98a) : M(0x8cc8ee, 0.12);
    const wins = [[H.w * 0.22, 2.3]];
    if (H.h >= 8) wins.push([-H.w * 0.22, H.h - 2.6], [H.w * 0.22, H.h - 2.6]);
    for (const [wx, wy] of wins) {
      add(rb(2.4, 2.4, 0.22, 0.06), M(0xffffff, 0.6), wx, wy, d / 2 + 0.05, gp);
      add(rb(1.95, 1.95, 0.26, 0.05), glass, wx, wy, d / 2 + 0.07, gp);
      add(new THREE.BoxGeometry(0.12, 1.95, 0.3), M(0xffffff, 0.6), wx, wy, d / 2 + 0.1, gp);
      add(new THREE.BoxGeometry(1.95, 0.12, 0.3), M(0xffffff, 0.6), wx, wy, d / 2 + 0.1, gp);
    }
    for (let i = 0; i < 3; i++) add(new THREE.IcosahedronGeometry(0.9 + R() * 0.4, 0), M(0x4c9e3f, 0.8, { flatShading: true }), (i - 1) * H.w * 0.3, 0.7, d / 2 + 1.4, gp);
  }

  // ---------- Jardín frontal: cerca blanca y arbustos con flores (llena el primer plano) ----------
  const fence = M(0xfafafa, 0.6);
  add(new THREE.BoxGeometry(240, 0.18, 0.14), fence, 0, 1.0, 10.4).castShadow = false;
  add(new THREE.BoxGeometry(240, 0.18, 0.14), fence, 0, 0.55, 10.4).castShadow = false;
  for (let x = -60; x <= 60; x += 0.9) add(rb(0.34, 1.35, 0.16, 0.05), fence, x, 0.68, 10.45);
  const flowerCols = [0xff6f91, 0xffd23f, 0xffffff, 0xff9f43];
  for (let x = -60; x <= 60; x += 2.6 + R() * 1.6) {
    add(new THREE.IcosahedronGeometry(0.75 + R() * 0.35, 0), M(0x4c9e3f, 0.8, { flatShading: true }), x, 0.55, 11.6);
    for (let k = 0; k < 3; k++) add(new THREE.SphereGeometry(0.13, 8, 6), M(flowerCols[Math.floor(R() * 4)], 0.6), x + (R() - 0.5) * 1.1, 0.95 + R() * 0.35, 11.9 + (R() - 0.5) * 0.6);
  }

  // ---------- Árboles low-poly y faroles ----------
  const leaf = [0x4caf50, 0x3f9b45, 0x5bbf55].map((c) => M(night ? new THREE.Color(c).multiplyScalar(0.7).getHex() : c, 0.8, { flatShading: true }));
  const trunkM = M(0x7a4f2e, 0.9);
  const tree = (x, z, s = 1) => {
    const gp = new THREE.Group(); gp.position.set(x, 0, z); gp.scale.setScalar(s); world.add(gp);
    add(new THREE.CylinderGeometry(0.35, 0.5, 3, 7), trunkM, 0, 1.5, 0, gp);
    add(new THREE.IcosahedronGeometry(2.3, 0), leaf[Math.floor(R() * 3)], 0, 4.6, 0, gp).rotation.y = R() * 3;
    add(new THREE.IcosahedronGeometry(1.5, 0), leaf[Math.floor(R() * 3)], 0.9, 5.9, 0.3, gp).rotation.y = R() * 3;
  };
  for (const x of [-58, -43, -29, -12, 12, 29, 43, 58]) tree(x, -10.6, 0.9 + R() * 0.3);
  for (const x of [-10, 10]) tree(x, -24, 1.2);
  for (const x of [-26, 26]) tree(x, 11.2, 1.1);

  const lampPost = M(0x2b2d36, 0.5), lampHead = night ? glow(0xffe7a8) : M(0xfff4d6, 0.3, { emissive: 0x332a10 });
  const lamps = [];
  for (const x of [-30, -15, 0, 15, 30]) for (const z of [8.6, -8.6]) {
    if (z > 0 && Math.abs(x) < 20) continue; // la banqueta cercana es zona de acción: sin faroles que tapen
    add(new THREE.CylinderGeometry(0.13, 0.17, 5.4, 10), lampPost, x, 2.7, z);
    add(rb(0.6, 0.8, 0.6, 0.1), lampHead, x, 5.6, z);
    add(new THREE.ConeGeometry(0.55, 0.4, 4), lampPost, x, 6.2, z).rotation.y = Math.PI / 4;
    lamps.push(new THREE.Vector3(x, 5.6, z));
  }
  if (night) for (const x of [-22, 22]) { const pl = new THREE.PointLight(0xffd38a, 45, 26, 1.6); pl.position.set(x, 7, 9); scene.add(pl); } // faroles lejos de la zona de acción: no queman caras

  // ---------- Nubes low-poly / estrellas y luna ----------
  if (!night) {
    const cm = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, flatShading: true, emissive: 0x7f8c99, fog: false });
    for (const [x, y, z, s] of [[-30, 24, -90, 1.4], [8, 30, -110, 1.8], [36, 22, -85, 1.2], [-6, 19, -70, 1.0]]) {
      const gp = new THREE.Group(); gp.position.set(x, y, z); gp.scale.set(s * 1.6, s, s); world.add(gp);
      for (const [ox, oy, r] of [[0, 0, 3], [3, -0.4, 2.3], [-3, -0.5, 2.2], [1.2, 1.4, 2.1]]) { const c = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), cm); c.position.set(ox, oy, 0); gp.add(c); }
    }
  } else {
    const pts = []; for (let i = 0; i < 420; i++) pts.push(new THREE.Vector3((R() - 0.5) * 300, 8 + R() * 90, -140 - R() * 20));
    scene.add(new THREE.Points(new THREE.BufferGeometry().setFromPoints(pts), new THREE.PointsMaterial({ color: 0xffffff, size: 0.55, fog: false })));
    const moon = new THREE.Mesh(new THREE.SphereGeometry(4, 32, 16), new THREE.MeshBasicMaterial({ color: 0xfff6d8, fog: false }));
    moon.position.set(-24, 44, -120); scene.add(moon);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ fog: false, transparent: true, depthWrite: false, map: canvasTex(256, 256, (g, w) => {
      const gr = g.createRadialGradient(w / 2, w / 2, 8, w / 2, w / 2, w / 2); gr.addColorStop(0, 'rgba(255,246,210,0.6)'); gr.addColorStop(1, 'rgba(255,246,210,0)');
      g.fillStyle = gr; g.fillRect(0, 0, w, w);
    }) }));
    halo.scale.set(30, 30, 1); halo.position.copy(moon.position); scene.add(halo);
  }

  return { world, lamps, night };
}
