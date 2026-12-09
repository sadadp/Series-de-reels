const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
(async()=>{const root=process.cwd(),b=await chromium.launch(),p=await b.newPage({viewport:{width:2400,height:1500}});
const T={'.html':'text/html','.js':'text/javascript','.png':'image/png'};
await p.route('http://app.local/**',r=>{const f=path.join(root,new URL(r.request().url()).pathname);fs.existsSync(f)?r.fulfill({body:fs.readFileSync(f),contentType:T[path.extname(f)]||'application/octet-stream'}):r.fulfill({status:404})});
p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>console.log(m.text()));
await p.goto('http://app.local/proto25b/rig.html');await p.waitForFunction('window.ready',{timeout:30000});
await p.screenshot({path:'/tmp/claude-0/s/707072507375/scratchpad/rig.png'});await b.close();})();
