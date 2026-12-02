// Uso: node scripts/render.mjs <carpeta_trabajo>
// Lee plan.json + palabras_cortadas.json + voz_limpia.wav, resuelve anclas y renderiza MP4.
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {bundle} from '@remotion/bundler';
import {renderMedia, selectComposition} from '@remotion/renderer';

const BROWSER = process.env.BROWSER || '/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell';
const dir = path.resolve(process.argv[2]);
const motor = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const plan = JSON.parse(fs.readFileSync(path.join(dir, 'plan.json'), 'utf8'));
const words = JSON.parse(fs.readFileSync(path.join(dir, 'palabras_cortadas.json'), 'utf8'));
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9ñ ]/g, '');
const W = words.map((w) => norm(w.w));
let cursor = 0;
const scenes = plan.scenes.map((sc) => {
  const q = norm(sc.at).split(' ').filter(Boolean);
  for (let i = cursor; i < W.length; i++) {
    if (q.every((x, j) => W[i + j] === x)) {
      cursor = i + 1;
      return {...sc, from: i === 0 ? 0 : Math.max(0, words[i].s - 0.08)};
    }
  }
  throw new Error('Ancla no encontrada: ' + sc.at);
});
const duration = Math.round((words[words.length - 1].e + 0.6) * 100) / 100;
scenes.forEach((s, i) => {
  if (s.type === 'lista') {
    const end = scenes[i + 1]?.from ?? duration;
    s.props.paso = ((end - s.from) * 0.75) / s.props.items.length;
  }
});
const pub = path.join(motor, 'public', plan.slug);
fs.mkdirSync(pub, {recursive: true});
fs.copyFileSync(path.join(motor, 'assets_grano.png'), path.join(motor, 'public', 'grano.png'));
fs.copyFileSync(path.join(dir, 'voz_limpia.wav'), path.join(pub, 'voz.wav'));
const props = {audio: `${plan.slug}/voz.wav`, music: `${plan.slug}/musica.wav`, sfx: `${plan.slug}/sfx.wav`, words, scenes, duration, tono: plan.tono || 'irreverente', grano: !!plan.grano};
fs.writeFileSync(path.join(dir, 'props.json'), JSON.stringify(props, null, 1));
execFileSync('python3', [path.join(motor, 'scripts/audio_fx.py'), path.join(dir, 'props.json'), pub], {stdio: 'inherit'});

const serveUrl = await bundle({entryPoint: path.join(motor, 'src/index.ts')});
const comp = await selectComposition({serveUrl, id: 'Reel', inputProps: props, chromiumOptions: {gl: process.env.GL || 'angle'}, browserExecutable: BROWSER});
const frames = process.env.FRAMES ? process.env.FRAMES.split('-').map(Number) : null;
const out = path.join(dir, frames ? 'preview.mp4' : `${plan.slug}.mp4`);
let last = 0;
await renderMedia({
  composition: comp, serveUrl, codec: 'h264', outputLocation: out, inputProps: props,
  envVariables: Object.fromEntries(Object.entries(process.env).filter(([k]) => k.startsWith('REMOTION_'))),
  crf: 17, x264Preset: 'veryfast', audioBitrate: '320k', pixelFormat: 'yuv420p', concurrency: Number(process.env.CONC || Math.min(4, (await import('node:os')).cpus().length)),
  chromiumOptions: {gl: process.env.GL || 'angle'}, browserExecutable: BROWSER, frameRange: frames || undefined, timeoutInMilliseconds: 120000,
  onProgress: ({progress}) => { const p = Math.floor(progress * 20); if (p !== last) { last = p; console.log(`render ${p * 5}%`); } },
});
console.log('LISTO', out);
