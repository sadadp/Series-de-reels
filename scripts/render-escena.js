// Render determinista cuadro por cuadro de una escena HTML (Three.js) -> MP4.
// Uso:
//   node scripts/render-escena.js --html escenas/prueba-r6.html --dur 10 --fps 30 --out renders/prueba.mp4
//   node scripts/render-escena.js --html escenas/prueba-r6.html --still 5.6 --out renders/cuadro.png [--query "noche=1"]
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const args = Object.fromEntries(process.argv.slice(2).reduce((a, v, i, arr) => (v.startsWith('--') ? [...a, [v.slice(2), arr[i + 1]]] : a), []));
const html = path.resolve(args.html);
const out = path.resolve(args.out);
const fps = Number(args.fps || 30);
const url = 'file://' + html + (args.query ? '?' + args.query : '');

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  page.on('pageerror', (e) => console.error('pageerror:', e.message));
  page.on('console', (m) => { if (m.type() === 'error') console.error('console:', m.text()); });
  await page.goto(url);
  await page.waitForFunction('window.__ready === true', null, { timeout: 120000 });
  fs.mkdirSync(path.dirname(out), { recursive: true });

  if (args.still !== undefined) {
    await page.evaluate((t) => window.renderAt(t), Number(args.still));
    await page.screenshot({ path: out });
    console.log('cuadro:', out);
  } else {
    const dur = Number(args.dur || 10), n = Math.round(dur * fps);
    const tmp = fs.mkdtempSync(path.join(path.dirname(out), '.frames-'));
    const t0 = Date.now();
    for (let i = 0; i < n; i++) {
      await page.evaluate((t) => window.renderAt(t), i / fps);
      await page.screenshot({ path: path.join(tmp, String(i).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 93 });
      if (i % 30 === 0) console.log(`cuadro ${i}/${n}  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
    }
    execFileSync('ffmpeg', ['-y', '-v', 'error', '-framerate', String(fps), '-i', path.join(tmp, '%05d.jpg'),
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out]);
    fs.rmSync(tmp, { recursive: true, force: true });
    console.log(`video: ${out}  (${((Date.now() - t0) / 1000).toFixed(0)}s)`);
  }
  await browser.close();
})();
