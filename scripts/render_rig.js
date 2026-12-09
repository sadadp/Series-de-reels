// Uso: node scripts/render.js <videoDir> <outFramesDir> <start> <end> [fps=30]  (frames [start,end))
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const ROOT = path.resolve(__dirname, '..'); const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2' };
(async () => {
  const [vd, out, a, b, fpsArg] = process.argv.slice(2); const fps = +(fpsArg || 30); fs.mkdirSync(out, { recursive: true });
  const br = await chromium.launch(); const p = await br.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.route('http://app.local/**', (r) => { const f = path.join(ROOT, decodeURIComponent(new URL(r.request().url()).pathname)); fs.existsSync(f) && fs.statSync(f).isFile() ? r.fulfill({ body: fs.readFileSync(f), contentType: types[path.extname(f)] || 'application/octet-stream' }) : r.fulfill({ status: 404 }); });
  p.on('pageerror', (e) => console.log('pageerror:', e.message));
  await p.goto(`http://app.local/${process.env.PAGE||"renderrig"}/index.html?sb=/${vd}/${process.env.SBN||"storyboard_rig.json"}&words=/${vd}/words.json`); await p.waitForFunction('window.ready===true', { timeout: 180000 });
  const total = Math.ceil(await p.evaluate('window.dur') * fps); const e = Math.min(+b, total); const t0 = Date.now();
  const list = process.env.FRAMES ? process.env.FRAMES.split(',').map(Number) : null; const idx = list || Array.from({ length: Math.max(0, e - +a) }, (_, k) => +a + k);
  for (const i of idx) { await p.evaluate((t) => window.renderAt(t), i / fps); await p.screenshot({ path: path.join(out, String(i).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 93 }); if (i % 60 === 0) console.log('frame', i, ((Date.now() - t0) / 1000).toFixed(0), 's'); }
  console.log('total frames', total); await br.close();
})();
