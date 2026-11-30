// Uso: node render.js <video> <voz.mp3> <salida.mp4>
// Calcula tiempos de cada escena con los silencios del audio y renderiza 1080x1920 a 30 fps.
const { chromium } = require('playwright');
const { execFileSync, spawn } = require('child_process');
const path = require('path');
const VIDEOS = require('./videos.js');
const [, , id, voz, salida] = process.argv;
const v = VIDEOS[id]; if (!v) throw new Error('No existe ' + id);
const FPS = 30, COLA = 1.2; // segundos extra al final

const dur = parseFloat(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', voz]).toString());
let log; try { log = execFileSync('sh', ['-c', `ffmpeg -i "${voz}" -af silencedetect=noise=-35dB:d=0.22 -f null - 2>&1`]).toString(); } catch (e) { log = e.stdout.toString(); }
const sil = []; let ini = null;
for (const l of log.split('\n')) {
  let m = l.match(/silence_start: ([\d.]+)/); if (m) ini = parseFloat(m[1]);
  m = l.match(/silence_end: ([\d.]+)/); if (m && ini !== null) { sil.push({ a: ini, b: parseFloat(m[1]), mid: (ini + parseFloat(m[1])) / 2, len: parseFloat(m[1]) - ini }); ini = null; }
}
// Fin real de la voz (último silencio que llega al final)
let finVoz = dur; const ult = sil[sil.length - 1]; if (ult && ult.b > dur - 0.05) finVoz = ult.a;
let inicioVoz = sil[0] && sil[0].a < 0.05 ? sil[0].b : 0;
const internos = sil.filter(s => s.a > inicioVoz + 0.1 && s.b < finVoz - 0.05);

// Límites de párrafo: programación dinámica sobre los silencios.
// Cada escena debería durar ~ letras * r; se premian los silencios largos como cortes.
const E = v.escenas, letras = E.map(e => e.voz.length), total = letras.reduce((a, b) => a + b);
const r = (finVoz - inicioVoz) / total, M = internos.length, N = E.length;
const pts = [inicioVoz, ...internos.map(s => s.mid), finVoz];
const bonus = [0, ...internos.map(s => s.len), 0];
const INF = 1e9, dp = Array.from({ length: N + 1 }, () => Array(M + 2).fill(INF)), de = dp.map(f => f.map(() => -1));
dp[0][0] = 0;
for (let k = 1; k <= N; k++) for (let j = 1; j <= M + 1; j++) {
  if (k === N && j !== M + 1) continue; if (k < N && j === M + 1) continue;
  for (let i = 0; i < j; i++) { if (dp[k - 1][i] >= INF) continue;
    const d = pts[j] - pts[i], esp = letras[k - 1] * r;
    const c = dp[k - 1][i] + Math.pow((d - esp) / Math.max(1.5, esp), 2) * 10 - (k < N ? bonus[j] * 6 : 0);
    if (c < dp[k][j]) { dp[k][j] = c; de[k][j] = i; } }
}
const ini2 = []; for (let k = N, j = M + 1; k > 0; k--) { const i = de[k][j]; ini2.unshift(k === 1 ? 0 : pts[i]); j = i; }
E.forEach((e, k) => e.ini = ini2[k]);

// Subtítulos: trozos cortos por párrafo, repartidos por letras dentro del tramo hablado
const subs = [];
E.forEach((e, k) => {
  const a = k === 0 ? inicioVoz : Math.max(e.ini, (internos.find(s => Math.abs(s.mid - e.ini) < 0.01) || { b: e.ini }).b);
  const sigIni = k < E.length - 1 ? E[k + 1].ini : finVoz;
  const finSil = internos.find(s => Math.abs(s.mid - sigIni) < 0.01);
  const b = finSil ? finSil.a : sigIni;
  const pal = e.voz.replace(/…/g, '...').split(/\s+/).filter(Boolean); const trozos = []; let cur = [];
  for (const w of pal) { cur.push(w); const txt = cur.join(' ');
    if (txt.length > 22 || /[.,:;?!]$/.test(w) && txt.length > 10) { trozos.push(txt); cur = []; } }
  if (cur.length) trozos.push(cur.join(' '));
  const tot = trozos.reduce((s, x) => s + x.length, 0); let t = a;
  for (const x of trozos) { const d = (b - a) * x.length / tot;
    const limpio = x.replace(/[.,;:]+$/, '').replace(/\.\.\.$/, '');
    subs.push({ ini: t, fin: t + d, html: limpio.replace(/\b(gratis|Gratis|cinco|cuatro|horario especial|WhatsApp Business)\b/g, '<em>$1</em>') }); t += d; }
});
const durTotal = finVoz + COLA;
console.log(id, 'voz', finVoz.toFixed(2), 's; escenas', E.map(e => e.ini.toFixed(2)).join(' '));

if (process.env.SOLO_TIEMPOS) process.exit(0);
(async () => {
  const br = await chromium.launch();
  const pg = await br.newPage({ viewport: { width: 1080, height: 1920 } });
  await pg.goto('file://' + path.join(__dirname, 'plantilla.html'));
  await pg.evaluate(d => window.cargar(d), { escenas: E, subs, dur: durTotal });
  const ff = spawn('ffmpeg', ['-y', '-f', 'image2pipe', '-framerate', String(FPS), '-i', '-', '-i', voz,
    '-filter_complex', `[1:a]apad,atrim=0:${durTotal.toFixed(3)},loudnorm=I=-14:TP=-1.5:LRA=11[a]`, '-map', '0:v', '-map', '[a]',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-preset', 'medium', '-crf', '20', '-r', String(FPS),
    '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', '-shortest', salida], { stdio: ['pipe', 'ignore', 'inherit'] });
  const n = Math.ceil(durTotal * FPS);
  for (let f = 0; f < n; f++) {
    await pg.evaluate(t => window.cuadro(t), f / FPS);
    const buf = await pg.screenshot({ type: 'jpeg', quality: 92 });
    if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
  }
  ff.stdin.end(); await new Promise(r => ff.on('close', r)); await br.close();
  console.log('listo', salida);
})();
