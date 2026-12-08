const {chromium}=require('playwright');const fs=require('fs'),path=require('path');
(async()=>{const root=process.cwd();const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const p=await b.newPage({viewport:{width:1080,height:1920}});
await p.route('http://app.local/**',r=>{const f=path.join(root,new URL(r.request().url()).pathname);
 if(!fs.existsSync(f))return r.fulfill({status:404});
 const t={'.html':'text/html','.js':'text/javascript','.png':'image/png'}[path.extname(f)]||'application/octet-stream';
 r.fulfill({body:fs.readFileSync(f),contentType:t});});
p.on('console',m=>console.log(m.text()));p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://app.local/proto25/index.html');await p.waitForFunction('window.ready',{timeout:60000});
for(const t of [0,0.5,1]){await p.evaluate(t=>window.renderAt(t),t);await p.screenshot({path:`proto25/f${t*10}.png`});}
await b.close();})();
