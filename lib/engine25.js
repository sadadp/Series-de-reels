// Motor 2.5D: cada escena = ilustración + mapa de profundidad -> malla desplazada, cámara en perspectiva con parallax.
import * as THREE from 'three';
const ease = (x) => x * x * (3 - 2 * x), lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const backOut = (x, s = 1.7) => 1 + (s + 1) * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2);
// movimientos de cámara: [x0,y0,z0, x1,y1,z1, roll0, roll1] (z = distancia a la imagen)
const CAMS = {
  in: [0, 0, 3.3, 0, 0, 2.5, 0, 0], out: [0, 0, 2.5, 0, 0, 3.3, 0, 0],
  panL: [0.3, 0, 3, -0.3, 0, 2.8, 0, 0], panR: [-0.3, 0, 3, 0.3, 0, 2.8, 0, 0],
  up: [0, -0.35, 3, 0, 0.35, 2.7, 0, 0], down: [0, 0.35, 3, 0, -0.35, 2.7, 0, 0],
  tiltL: [0.2, 0, 3.2, -0.15, 0, 2.6, -3, 2], tiltR: [-0.2, 0, 3.2, 0.15, 0, 2.6, 3, -2],
  punch: [0, 0, 3.4, 0, 0, 2.2, 0, 0],
};
export async function createEngine({ storyboard, words, canvasHost, overlay }) {
  const W = 1080, H = 1920, T = (i) => words[Math.min(i, words.length - 1)].s, dur = words[words.length - 1].e + 0.6;
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H); r.setPixelRatio(1); canvasHost.appendChild(r.domElement);
  const cam = new THREE.PerspectiveCamera(40, W / H, 0.1, 50), tl = new THREE.TextureLoader();
  const load = (u) => new Promise((res, rej) => tl.load(u, res, undefined, rej));
  const asp = 768 / 1376, ph = 2 * Math.tan(THREE.MathUtils.degToRad(20)) * 3.0 * 1.22, pw = ph * asp;
  const scenes = [];
  for (const [i, s] of storyboard.scenes.entries()) {
    const [map, dm] = await Promise.all([load(s.img), load(s.img.replace(/\.png$/, '.depth.png'))]);
    const mat = new THREE.ShaderMaterial({ uniforms: { map: { value: map }, dm: { value: dm }, k: { value: s.depth ?? 0.6 } },
      vertexShader: `uniform sampler2D dm;uniform float k;varying vec2 v;void main(){v=uv;float d=texture2D(dm,uv).r;vec3 p=position;p.z+=(d-0.35)*k;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
      fragmentShader: `uniform sampler2D map;uniform float a;varying vec2 v;void main(){gl_FragColor=texture2D(map,v);}` });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph, 240, 430), mat); mesh.visible = false;
    scenes.push({ ...s, mesh, t0: T(s.w), t1: i + 1 < storyboard.scenes.length ? T(storyboard.scenes[i + 1].w) : dur }); }
  const sc = new THREE.Scene(); scenes.forEach((s) => sc.add(s.mesh));
  const flash = document.createElement('div'); flash.id = 'flash'; overlay.appendChild(flash);
  const capEl = document.createElement('div'); capEl.id = 'cap'; overlay.appendChild(capEl);
  const cardEls = []; for (const s of scenes) for (const c of (s.cards || [])) { const el = document.createElement('div'); el.className = 'card ' + (c.kind || 'stat') + ' ' + (c.color || 'y'); el.style.cssText = `left:${c.x ?? 540}px;top:${c.y ?? 520}px;`; overlay.appendChild(el); cardEls.push({ c, el, s, ta: c.at != null ? T(c.at) : s.t0 + .2, te: c.until != null ? T(c.until) : s.t1 }); }
  const hi = new Set(storyboard.highlight || []);
  function caption(t) { let k = -1; for (let i = 0; i < words.length; i++) if (t >= words[i].s - .02 && t < (words[i + 1] ? words[i + 1].s : words[i].e + .2)) { k = i; break; }
    if (k < 0 || t > words[k].e + .35) { capEl.style.opacity = 0; return; } const a = t - words[k].s;
    capEl.textContent = words[k].w.replace(/[.,!?;:]+$/, ''); capEl.style.opacity = 1; capEl.className = hi.has(k) ? 'hi' : '';
    capEl.style.transform = `translate(-50%,0) scale(${a < .12 ? .8 + 1.8 * backOut(clamp(a / .12)) * .11 : 1})`; }
  function render(t) {
    let s = scenes.find((x) => t >= x.t0 && t < x.t1) || scenes[scenes.length - 1]; scenes.forEach((x) => (x.mesh.visible = x === s));
    const u = clamp((t - s.t0) / Math.max(.1, s.t1 - s.t0)), e = ease(u), c = CAMS[s.cam || 'in'];
    cam.position.set(lerp(c[0], c[3], e) + Math.sin(t * .9) * .03, lerp(c[1], c[4], e) + Math.cos(t * .7) * .02, lerp(c[2], c[5], e)); cam.lookAt(0, 0, 0);
    cam.rotation.z += THREE.MathUtils.degToRad(lerp(c[6], c[7], e)); r.render(sc, cam);
    const since = t - s.t0; flash.style.opacity = s.t0 > 0.1 && since < .1 ? .55 * (1 - since / .1) : 0;
    for (const { c: cd, el, s: s2, ta, te } of cardEls) { if (s2 !== s || t < ta || t > te + .3) { el.style.display = 'none'; continue; } el.style.display = 'block'; const a = t - ta; let k = a < .5 ? Math.max(.01, backOut(a / .5, 1.7)) : 1; const out = t - te; if (out > 0) k *= Math.max(0, 1 - out / .3);
      const fl = Math.sin(t * 2 + ta) * 7; el.style.transform = `translate(-50%,-50%) translateY(${fl}px) scale(${k})`;
      if (!el.dataset.b) { el.dataset.b = 1; el.innerHTML = `<b></b><small></small>`; } const n = cd.num; let txt = cd.text ?? ''; if (n) { const p = clamp(a / 1.0), v = lerp(n.from ?? 0, n.to, 1 - Math.pow(1 - p, 3)); txt = (n.pre ?? '') + v.toFixed(n.dec ?? 0) + (n.suf ?? ''); }
      el.firstChild.textContent = txt; el.lastChild.textContent = cd.label || ''; el.lastChild.style.display = cd.label ? 'block' : 'none'; }
    caption(t); }
  return { render, dur, scenes };
}
