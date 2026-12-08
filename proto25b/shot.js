const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
(async()=>{const root=process.cwd(),b=await chromium.launch(),p=await b.newPage({viewport:{width:1080,height:1920}});
const T={'.html':'text/html','.js':'text/javascript','.png':'image/png','.woff2':'font/woff2'};
await p.route('http://app.local/**',r=>{const f=path.join(root,new URL(r.request().url()).pathname);fs.existsSync(f)?r.fulfill({body:fs.readFileSync(f),contentType:T[path.extname(f)]||'application/octet-stream'}):r.fulfill({status:404})});
p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://app.local/proto25b/index.html');await p.waitForFunction('window.ready',{timeout:60000});await p.evaluate(()=>document.fonts.ready);
for(const t of [0,.5,1]){await p.evaluate(t=>window.renderAt(t),t);await p.screenshot({path:`proto25b/f${t*10}.png`});}await b.close();})();
