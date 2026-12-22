const {chromium}=require('playwright-core');
const {pathToFileURL}=require('url'),assert=require('assert'),fs=require('fs');
(async()=>{
const browser=await chromium.launch({channel:'msedge'});
try{
const page=await browser.newPage({viewport:{width:850,height:1100}});
page.setDefaultTimeout(6000);
await page.goto(pathToFileURL(process.cwd()+'/index.html').href+'#in-love');
await page.waitForSelector('#notation');
for(const useKey of [true,false]){
const count=await page.evaluate(useKey=>{
 if(movable()!=useKey||total!==224||lines.length<1)throw Error('score not ready');
 for(const n of notes){
 const el=music.querySelector('.anno[data-id="'+n.id+'"] .jian');
 const k=+el.querySelector('text').textContent;
 const dots=[...el.querySelectorAll('circle')].filter(c=>+c.getAttribute('cx')==n.x);
 const oct=dots.reduce((s,d)=>s+Math.sign(n.ay-d.getAttribute('cy')),0);
 const key=el.querySelector('.acc')?.textContent;
 const pitch=(useKey?56:60)+[0,2,4,5,7,9,11][k-1]+12*oct+(key==='♭'?-1:key==='♯'?1:0);
 if(pitch!==n.p)throw Error([n.id,pitch,n.p]);
 if(!n.tie&&!el.parentNode.querySelector('.finger'))throw Error('no finger');
 }
 if(!useKey)seek(128);
 return notes.length
},useKey);
console.log(useKey,count);
if(!useKey)assert((await page.locator('#speed').innerText()).includes('100'));
await page.click('#notation')
}
if(fs.existsSync('sources/In_Love.pdf')){
 const original=await page.evaluate(async()=>{window.open=()=>{};document.querySelector('#original').click();return (await (await fetch(objectURL)).blob()).size});
 assert.equal(original,fs.statSync('sources/In_Love.pdf').size);
}else{
 assert(await page.locator('#original').isHidden());
}
await page.evaluate(()=>{seek(0);clearMark()});
await page.screenshot({path:'.build/July.png'});
await page.click('#play');await page.waitForTimeout(350);await page.click('#play');
assert(await page.evaluate(()=>beat>0));
console.log('original PDF, tempo and audio OK');
}finally{await browser.close()}
})()
