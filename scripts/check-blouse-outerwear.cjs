// Read-only visual comparison on Vite's dev server. Real captures, no saves or pose edits.
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const fs=require('node:fs'),path=require('node:path');
const out=process.env.OUT_DIR||'/tmp/blouse-outerwear';fs.mkdirSync(out,{recursive:true});
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
for(const kind of ['coat','capelet'])for(const size of [21,22])for(const worn of [false,true]){
 await page.goto(new URL('studies/blouse-outerwear/check.html',process.env.BASE_URL||'http://127.0.0.1:5173/').href);
 await page.waitForFunction(()=>window.compareOuterwear);
 const r=await page.evaluate(([k,s,w])=>compareOuterwear(k,s,w),[kind,size,worn]);
 fs.writeFileSync(path.join(out,`${kind}-${size}-${worn}.png`),Buffer.from(r.image.split(',')[1],'base64'));
}
if(errors.length)throw Error(errors.join('\n'));console.log('Rendered blouse at 21 and 22 cm with coat/capelet on and off. Inspect the images; this is not a universal fit assertion.');
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
