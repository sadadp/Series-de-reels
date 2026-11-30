// Kit de perfil: node portada.js <carpeta-salida>
const { chromium } = require('playwright'); const path = require('path');
const out = process.argv[2] || path.join(__dirname, '..', 'marca');
const base = `font-family:'Inter Display','Inter',sans-serif;margin:0;background:#0E1A2B;color:#F7F4EC;display:flex;align-items:center;justify-content:center;overflow:hidden;
background-image:linear-gradient(rgba(255,255,255,.035) 2px,transparent 2px),linear-gradient(90deg,rgba(255,255,255,.035) 2px,transparent 2px);background-size:90px 90px;`;
const pin = s => `<svg width="${s}" height="${s * 1.3}" viewBox="0 0 100 130"><path d="M50 4C25 4 6 23 6 47c0 32 44 78 44 78s44-46 44-78C94 23 75 4 50 4z" fill="#FFC83D"/><rect x="28" y="30" width="44" height="32" rx="10" fill="#0E1A2B"/><path d="M38 62 l-6 12 16-12z" fill="#0E1A2B"/><circle cx="40" cy="46" r="4" fill="#FFC83D"/><circle cx="50" cy="46" r="4" fill="#FFC83D"/><circle cx="60" cy="46" r="4" fill="#FFC83D"/></svg>`;
const piezas = {
  'perfil.png': [1080, 1080, `<div style="text-align:center">${pin(420)}</div>`],
  'banner-youtube.png': [2560, 1440, `<div style="display:flex;align-items:center;gap:70px;max-width:1546px">${pin(260)}<div><div style="font-weight:900;font-size:150px;letter-spacing:-3px;line-height:1">Changarro <span style="color:#FFC83D">Digital</span></div><div style="font-weight:600;font-size:58px;color:#9DB0C8;margin-top:26px">Trucos gratis para que encuentren tu negocio</div></div></div>`],
  'portada-facebook.png': [1640, 624, `<div style="display:flex;align-items:center;gap:50px">${pin(170)}<div><div style="font-weight:900;font-size:110px;letter-spacing:-2px;line-height:1">Changarro <span style="color:#FFC83D">Digital</span></div><div style="font-weight:600;font-size:44px;color:#9DB0C8;margin-top:18px">Trucos gratis para tu negocio</div></div></div>`],
};
(async () => { const br = await chromium.launch();
  for (const [f, [w, h, html]] of Object.entries(piezas)) {
    const pg = await br.newPage({ viewport: { width: w, height: h } });
    await pg.setContent(`<body style="${base}width:${w}px;height:${h}px">${html}</body>`);
    await pg.screenshot({ path: path.join(out, f) }); await pg.close(); console.log(f); }
  await br.close(); })();
