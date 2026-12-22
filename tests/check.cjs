const {chromium}=require("playwright-core"),{pathToFileURL}=require('url'),assert=require('node:assert/strict');
(async()=>{
const browser=await chromium.launch({channel:'msedge',headless:true});
try{
const p=await browser.newPage({viewport:{width:1366,height:900},acceptDownloads:true});
const pageErrors=[];
p.on('pageerror',e=>pageErrors.push(e.message));
await p.goto(pathToFileURL(process.cwd()+'/index.html').href);await p.waitForSelector('.nearPitch',{timeout:5000});
await p.evaluate(()=>document.fonts.ready);
await p.screenshot({path:'.build/main.png'});
await p.setViewportSize({width:820,height:1080});
await p.screenshot({path:'.build/tablet.png'});
await p.setViewportSize({width:1366,height:900});
await p.click('[data-key="sonata14-1"]');await p.waitForSelector('.nearPitch');await p.screenshot({path:'.build/moon.png'});
await p.click('#play');await p.waitForFunction(()=>beat>0.1);await p.click('#play');
assert(await p.evaluate(()=>!playing && player.state==='running'));
const size=await p.evaluate(()=>catalog.length);
assert(size>0);
assert(await p.evaluate(()=>Boolean(cover(catalog.length))));
for(let i=0;i<size;i++){
const file=await p.evaluate(async i=>{
 await openScore(library[i]);await document.fonts.ready;
 const errors=[];
 for (let l of lines){
 const el=l.el, box=el.getBBox(),v=el.viewBox.baseVal;
 if(box.y<v.y-10||box.y+box.height>v.y+v.height+10||box.x<-535||box.x+box.width>14820)errors.push([l.data[0].m,box.x,box.width,box.y-v.y,box.y+box.height-v.y-v.height]);
 }
 const missing=[...new Set(Array.from(document.querySelectorAll('use')).map(u=>u.href.baseVal).filter(h=>!document.getElementById(h.slice(1))))];
 return [current.id,notes.length,total,errors.length,errors.slice(0,2),missing,Math.max(...lines.map(l=>l.down-l.up))];
},i);console.log(JSON.stringify(file));
assert(file[1]>0 && file[2]>0,file[0]);
assert.equal(file[3],0,JSON.stringify(file[4]));
assert.deepEqual(file[5],[],file[0]);
}
assert.deepEqual(pageErrors,[]);
}finally{await browser.close()}
})()
