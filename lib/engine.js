import * as THREE from 'three';
import { makeStick, setMood, animate } from './stick.js';
import { SETS, makeJar } from './sets.js';
const ease = (t) => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const backOut = (t, s = 1.5) => 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2);
const lerp3 = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
export async function createEngine({ storyboard, words, canvasHost, overlay, W = 1080, H = 1920 }) {
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); r.setSize(W, H); r.setPixelRatio(1);
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.outputColorSpace = THREE.SRGBColorSpace; canvasHost.appendChild(r.domElement);
  const scene = new THREE.Scene(); const cam = new THREE.PerspectiveCamera(40, W / H, .1, 80);
  const sets = {}; for (const name of new Set(storyboard.scenes.map((s) => s.set))) { const g = new THREE.Group(); const meta = SETS[name](g); g.visible = false; scene.add(g); sets[name] = { g, meta }; }
  const T = (i) => words[i].s; const scenes = storyboard.scenes.map((sc, i, a) => ({ ...sc, t0: T(sc.w), t1: i + 1 < a.length ? T(a[i + 1].w) : words[words.length - 1].e + .3 }));
  for (const sc of scenes) { sc.actors = (sc.actors || []).map((a) => { const m = makeStick(a.opts || {}); m.position.set(...a.pos); m.rotation.y = a.rotY || 0; m.visible = false; scene.add(m); return { ...a, m }; });
    sc.props = (sc.props || []).map((p) => { const m = p.type === 'jar' ? makeJar(p.scale || .5) : null; m.position.set(...p.pos); m.visible = false; scene.add(m); return { ...p, m }; }); }
  const dur = scenes[scenes.length - 1].t1;
  // overlay: cards + captions
  const capEl = document.createElement('div'); capEl.id = 'cap'; overlay.appendChild(capEl);
  const flash = document.createElement('div'); flash.id = 'flash'; overlay.appendChild(flash);
  const cardEls = []; for (const sc of scenes) for (const c of (sc.cards || [])) { const el = document.createElement('div'); el.className = 'card ' + (c.kind || 'stat') + ' ' + (c.color || 'y'); el.style.cssText = `left:${c.x ?? 540}px;top:${c.y ?? 520}px;`; el.dataset.t = ''; overlay.appendChild(el); cardEls.push({ c, el, sc, ta: c.at != null ? T(c.at) : sc.t0 + (c.delay || .15), te: c.until != null ? T(c.until) : sc.t1 }); }
  function fmt(c, k) { if (c.count == null) return c.text || ''; const d = c.dec || 0; const v = c.from + (c.count - c.from) * (1 - Math.pow(1 - Math.min(1, k), 3)); return (c.prefix || '') + v.toFixed(d).replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (c.suffix || ''); }
  // caption chunks
  const chunks = []; { let cur = []; words.forEach((w, i) => { cur.push(i); const end = /[.,?:!]$/.test(w.w) || cur.length >= 3; if (end) { chunks.push(cur); cur = []; } }); if (cur.length) chunks.push(cur); }
  const hi = new Set(storyboard.highlight || []);
  function caption(t) { let ch = null; for (const c of chunks) { if (t >= words[c[0]].s - .02 && t < (words[c[c.length - 1]].e + .12)) { ch = c; break; } } if (!ch) { capEl.style.opacity = 0; return; }
    const html = ch.map((i) => { const w = words[i]; const act = t >= w.s && t < w.e + .02; return `<span class="${act ? 'act' : ''} ${hi.has(i) ? 'hi' : ''}">${w.w}</span>`; }).join(' ');
    if (capEl.dataset.k !== html) { capEl.innerHTML = html; capEl.dataset.k = html; }
    const k = Math.min(1, (t - words[ch[0]].s) / .16); const sc = k < 0 ? .8 : .82 + .18 * backOut(Math.max(0, k), 2); capEl.style.opacity = 1; capEl.style.transform = `translateX(-50%) scale(${sc.toFixed(3)})`; }
  function render(t) {
    t = Math.min(Math.max(t, 0), dur - .001); const sc = scenes.find((s) => t >= s.t0 && t < s.t1) || scenes[scenes.length - 1]; const lt = t - sc.t0, k = Math.min(1, lt / (sc.t1 - sc.t0));
    for (const n in sets) sets[n].g.visible = n === sc.set; const S = sets[sc.set]; S.meta.update(t, sc.fx ? sc.fx(k) : (sc.fxp ? { fade: sc.fxp.fade ? (sc.fxp.fade[0] + (sc.fxp.fade[1] - sc.fxp.fade[0]) * k) : 0, thirsty: sc.fxp.thirsty } : {}));
    scene.background = new THREE.Color(S.meta.bg); scene.fog = new THREE.Fog(...S.meta.fog); r.toneMappingExposure = S.meta.exposure;
    for (const s2 of scenes) { s2.actors.forEach((a) => (a.m.visible = s2 === sc)); s2.props.forEach((p) => (p.m.visible = s2 === sc)); }
    sc.actors.forEach((a, i) => { setMood(a.m, a.mood || 'smile'); animate(a.m, t, a.pose || 'idle', i * 1.7); const mv = a.move; if (mv) { const p = lerp3(a.pos, mv, ease(k)); a.m.position.set(...p); } if (a.pose2 && k > (a.pose2At || .5)) animate(a.m, t, a.pose2, i * 1.7); });
    sc.props.forEach((p) => { const mv = p.move ? lerp3(p.pos, p.move, ease(k)) : p.pos; p.m.position.set(...mv); p.m.rotation.y = t * .8; });
    if (S.g.userData.jar && sc.jarPos) { S.g.userData.jar.visible = true; } if (S.g.userData.jar && sc.hideJar) S.g.userData.jar.visible = false; else if (S.g.userData.jar) S.g.userData.jar.visible = true;
    const e = ease(k), c = sc.cam; const p = lerp3(c.p0, c.p1 || c.p0, e), l = lerp3(c.l0, c.l1 || c.l0, e);
    cam.position.set(p[0] + Math.sin(t * .7) * .04, p[1] + Math.cos(t * .9) * .03, p[2]); cam.lookAt(...l); cam.fov = (c.f0 || 40) + ((c.f1 ?? c.f0 ?? 40) - (c.f0 || 40)) * e; cam.updateProjectionMatrix();
    r.render(scene, cam);
    for (const { c: cd, el, sc: s2, ta, te } of cardEls) { if (s2 !== sc || t < ta || t > te + .3) { el.style.display = 'none'; continue; } el.style.display = 'block'; const a = t - ta; let s = a < .5 ? Math.max(.01, backOut(a / .5, 1.7)) : 1; const out = t - te; if (out > 0) s *= Math.max(0, 1 - out / .3); const fl = Math.sin(t * 2 + ta) * 7;
      const html = `${cd.label ? `<small>${cd.label}</small>` : ''}<b>${fmt(cd, (t - ta) / 1.0)}</b>${cd.sub ? `<small>${cd.sub}</small>` : ''}`; if (el.dataset.h !== html) { el.innerHTML = html; el.dataset.h = html; }
      const b = el.querySelector('b'); if (b) { b.style.fontSize = ''; const maxW = 860; let fs = parseFloat(getComputedStyle(b).fontSize); while (b.scrollWidth > maxW && fs > 40) { fs -= 6; b.style.fontSize = fs + 'px'; } }
      el.style.transform = `translate(-50%,-50%) translateY(${fl.toFixed(1)}px) rotate(${(cd.rot || 0) + Math.sin(t * 1.3 + ta) * .6}deg) scale(${s.toFixed(3)})`; }
    caption(t);
    const since = t - sc.t0; flash.style.opacity = (sc !== scenes[0] && since < .14) ? (1 - since / .14) * .55 : 0;
  }
  return { render, dur, scenes };
}
