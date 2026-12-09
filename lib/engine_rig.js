// Motor estándar del canal: fondo toon 3D (imagen IA + profundidad → malla con parallax) + personaje rig 2D (lib/rig2d.js)
// con sombra proyectada, rim light, poses/expresiones por palabra, subtítulos en franja segura y tarjetas en zona superior.
import * as THREE from 'three';
import { drawRig } from './rig2d.js';
const ease = (x) => x * x * (3 - 2 * x), lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const backOut = (x, s = 1.7) => 1 + (s + 1) * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2);
// cámaras suaves (el personaje debe quedar 55–70 % del alto): [x0,y0,z0, x1,y1,z1, roll0, roll1]
const CAMS = {
  in: [0, 0, 3.15, 0, 0.03, 2.8, 0, 0], out: [0, 0.03, 2.8, 0, 0, 3.15, 0, 0],
  panL: [0.25, 0, 3.0, -0.2, 0.02, 2.85, 0, 0], panR: [-0.25, 0, 3.0, 0.2, 0.02, 2.85, 0, 0],
  up: [0, -0.1, 3.0, 0, 0.1, 2.85, 0, 0], tiltL: [0.18, 0, 3.05, -0.12, 0.03, 2.8, -2, 1.5],
  tiltR: [-0.18, 0, 3.05, 0.12, 0.03, 2.8, 2, -1.5], punch: [0, 0.02, 3.2, 0, 0.04, 2.6, 0, 0],
};
const NUM = ['lean', 'headTilt', 'turn', 'jarIn'];
const ARMS = ['armL', 'armR', 'legL', 'legR'];
export async function createEngine({ storyboard, words, canvasHost, overlay }) {
  const W = 1080, H = 1920, T = (i) => words[Math.min(i, words.length - 1)].s, dur = words[words.length - 1].e + 0.6;
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H); r.setPixelRatio(1); canvasHost.appendChild(r.domElement);
  const cam = new THREE.PerspectiveCamera(40, W / H, 0.05, 50), tl = new THREE.TextureLoader();
  const load = (u) => new Promise((res, rej) => tl.load(u, res, undefined, rej));
  const asp = 768 / 1376, ph = 2 * Math.tan(THREE.MathUtils.degToRad(20)) * 3.0 * 1.22, pw = ph * asp;
  const sc = new THREE.Scene(), meshes = {};
  const scenes = [];
  for (const [i, s] of storyboard.scenes.entries()) {
    if (!meshes[s.img]) {
      const [map, dm] = await Promise.all([load(s.img), load(s.img.replace(/\.png$/, '.depth.png'))]);
      const mat = new THREE.ShaderMaterial({ uniforms: { map: { value: map }, dm: { value: dm }, k: { value: s.depth ?? 0.9 } },
        vertexShader: `uniform sampler2D dm;uniform float k;varying vec2 v;void main(){v=uv;float d=texture2D(dm,uv).r;vec3 p=position;p.z+=(d-0.35)*k;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
        fragmentShader: `uniform sampler2D map;varying vec2 v;void main(){gl_FragColor=texture2D(map,v);}` });
      meshes[s.img] = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph, 240, 430), mat); meshes[s.img].visible = false; sc.add(meshes[s.img]);
    }
    scenes.push({ ...s, mesh: meshes[s.img], t0: T(s.w), t1: i + 1 < storyboard.scenes.length ? T(storyboard.scenes[i + 1].w) : dur });
  }
  // --- personaje ---
  const CW = 1250, CH = 1500, cv = document.createElement('canvas'); cv.width = CW; cv.height = CH; const cx = cv.getContext('2d');
  const scv = document.createElement('canvas'); scv.width = CW; scv.height = CH; const sx = scv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const stex = new THREE.CanvasTexture(scv);
  const charH = 1.3, charW = charH * CW / CH;
  const sprite = new THREE.Mesh(new THREE.PlaneGeometry(charW, charH), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false }));
  sprite.geometry.translate(0, charH / 2 - charH * 40 / CH, 0); sprite.renderOrder = 3;
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(charW, charH), new THREE.MeshBasicMaterial({ map: stex, transparent: true, opacity: 0.42, depthTest: false }));
  shadow.geometry.translate(0, charH / 2 - charH * 40 / CH, 0); shadow.renderOrder = 2;
  const g = new THREE.Group(); g.add(shadow, sprite); sc.add(g);
  const shM = (k) => new THREE.Matrix4().set(1, k, 0, 0, 0, 0.22, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);
  let shK = null;
  // pose en el tiempo t dentro de la escena: keyframes {w, ...pose}; numéricos interpolados con overshoot, discretos al cambiar
  function poseAt(s, t) {
    const ks = s.poses; let p = { ...ks[0] }, prev = { ...ks[0] };
    for (let i = 1; i < ks.length; i++) { const tk = T(ks[i].w); if (t < tk) break; prev = { ...p }; p = { ...p, ...ks[i] }; p._t = tk; }
    if (p._t != null) { const a = clamp((t - p._t) / 0.32), e = backOut(a, 1.4);
      for (const k of NUM) if (k in p) p[k] = lerp(prev[k] ?? p[k], p[k], e);
      for (const k of ARMS) if (p[k] && prev[k]) p[k] = [lerp(prev[k][0], p[k][0], e), lerp(prev[k][1], p[k][1], e)]; }
    return p;
  }
  function activeWord(t) { for (let i = 0; i < words.length; i++) if (t >= words[i].s && t < words[i].e) return i; return -1; }
  function drawChar(s, t) {
    const p = poseAt(s, t), light = s.light ?? 1; p.light = light;
    // lip-sync: boca de reposo (smile/serious) alterna con 'talk' mientras suena una palabra
    const wi = activeWord(t);
    if (wi >= 0 && (p.mouth === 'smile' || p.mouth === 'serious' || p.mouth === 'talk')) { const ph2 = (t - words[wi].s) / Math.max(.08, words[wi].e - words[wi].s); p.mouth = (ph2 < 0.75 && Math.floor(ph2 * 3) % 2 === 0) ? 'talk' : (p.mouth === 'talk' ? 'smile' : p.mouth); }
    else if (p.mouth === 'talk') p.mouth = 'smile';
    // parpadeo
    if (((t + (s.t0 % 1.3)) % 3.4) < 0.11 && p.eyes === 'dot') p.eyes = 'happy';
    // respiración / balanceo leve
    p.lean = (p.lean || 0) + Math.sin(t * 2.1) * 1.2; p.headTilt = (p.headTilt || 0) + Math.sin(t * 1.7 + 1) * 1.5;
    const fr = light > 0 ? 0.36 : 0.64; cx.clearRect(0, 0, CW, CH); drawRig(cx, p, { H: 1300, cx: CW * fr, footY: CH - 40, rim: s.rim || '#FFC861' });
    sx.clearRect(0, 0, CW, CH); sx.globalCompositeOperation = 'source-over'; sx.drawImage(cv, 0, 0); sx.globalCompositeOperation = 'source-in'; sx.fillStyle = s.shadowColor || 'rgb(60,30,10)'; sx.fillRect(0, 0, CW, CH);
    tex.needsUpdate = true; stex.needsUpdate = true;
    const k = -0.5 * light; if (k !== shK) { shadow.geometry.dispose(); shadow.geometry = new THREE.PlaneGeometry(charW, charH); shadow.geometry.translate(0, charH / 2 - charH * 40 / CH, 0); shadow.geometry.applyMatrix4(shM(k)); shK = k; }
    const c = s.char || {}; g.scale.set(1, 1, 1); g.position.set((c.x ?? -0.13) - (fr - 0.5) * charW, c.y ?? -0.9, 0.35);
    const br = Math.sin(t * Math.PI * 1.3); sprite.scale.set(1 - .012 * br, 1 + .016 * br, 1);
    // entrada de escena: pequeño "pop" del personaje
    const since = t - s.t0; const pop = since < .25 ? 0.9 + 0.1 * backOut(clamp(since / .25), 2) : 1; g.scale.multiplyScalar(pop);
  }
  // --- overlay: flash, subtítulos, tarjetas ---
  const flash = document.createElement('div'); flash.id = 'flash'; overlay.appendChild(flash);
  const capEl = document.createElement('div'); capEl.id = 'cap'; overlay.appendChild(capEl);
  const cardEls = []; for (const s of scenes) for (const c of (s.cards || [])) { const el = document.createElement('div'); el.className = 'card ' + (c.kind || 'stat') + ' ' + (c.color || 'y'); el.style.cssText = `left:${c.x ?? 540}px;top:${c.y ?? 300}px;`; overlay.appendChild(el); cardEls.push({ c, el, s, ta: c.at != null ? T(c.at) : s.t0 + .2, te: c.until != null ? T(c.until) : s.t1 }); }
  const hi = new Set(storyboard.highlight || []);
  function caption(t) { let k = -1; for (let i = 0; i < words.length; i++) if (t >= words[i].s - .02 && t < (words[i + 1] ? words[i + 1].s : words[i].e + .2)) { k = i; break; }
    if (k < 0 || t > words[k].e + .35) { capEl.style.opacity = 0; return; } const a = t - words[k].s;
    capEl.textContent = words[k].w.replace(/[.,!?;:]+$/, ''); capEl.style.opacity = 1; capEl.className = hi.has(k) ? 'hi' : '';
    capEl.style.transform = `translate(-50%,-50%) scale(${a < .12 ? .8 + 1.8 * backOut(clamp(a / .12)) * .11 : 1})`; }
  function render(t) {
    const s = scenes.find((x) => t >= x.t0 && t < x.t1) || scenes[scenes.length - 1]; Object.values(meshes).forEach((m) => (m.visible = m === s.mesh));
    const u = clamp((t - s.t0) / Math.max(.1, s.t1 - s.t0)), e = ease(u), c = CAMS[s.cam || 'in'];
    cam.position.set(lerp(c[0], c[3], e) + Math.sin(t * .9) * .02, lerp(c[1], c[4], e) + Math.cos(t * .7) * .015, lerp(c[2], c[5], e)); cam.lookAt(lerp(c[0], c[3], e) * .3, -0.12, 0);
    cam.rotation.z += THREE.MathUtils.degToRad(lerp(c[6], c[7], e));
    drawChar(s, t); r.render(sc, cam);
    const since = t - s.t0; flash.style.opacity = s.t0 > 0.1 && s.flash !== false && since < .1 ? .45 * (1 - since / .1) : 0;
    for (const { c: cd, el, s: s2, ta, te } of cardEls) { if (s2 !== s || t < ta || t > te + .3) { el.style.display = 'none'; continue; } el.style.display = 'block'; const a = t - ta; let k = a < .5 ? Math.max(.01, backOut(a / .5, 1.7)) : 1; const out = t - te; if (out > 0) k *= Math.max(0, 1 - out / .3);
      const fl = Math.sin(t * 2 + ta) * 6; el.style.transform = `translate(-50%,-50%) translateY(${fl}px) rotate(${cd.rot ?? 0}deg) scale(${k})`;
      if (!el.dataset.b) { el.dataset.b = 1; el.innerHTML = `<b></b><small></small>`; } const n = cd.num; let txt = cd.text ?? ''; if (n) { const pr = clamp(a / 1.0), v = lerp(n.from ?? 0, n.to, 1 - Math.pow(1 - pr, 3)); txt = (n.pre ?? '') + (n.sep ? Math.round(v).toLocaleString('en-US') : v.toFixed(n.dec ?? 0)) + (n.suf ?? ''); }
      el.firstChild.textContent = txt; el.lastChild.textContent = cd.label || ''; el.lastChild.style.display = cd.label ? 'block' : 'none'; }
    caption(t); }
  return { render, dur, scenes };
}
