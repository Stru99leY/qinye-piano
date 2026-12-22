const {chromium}=require("../.build/node_modules/playwright-core"),{pathToFileURL}=require('url');
(async()=>{
const browser=await chromium.launch({channel:'msedge',headless:true});
try{
const p=await browser.newPage({viewport:{width:1366,height:900},acceptDownloads:true});
p.on('pageerror',e=>console.log('pageerror',e.message));p.on('console',m=>{if(m.type()=='error')console.log(m.text().slice(0,160))});
await p.goto(pathToFileURL(process.cwd()+'/index.html').href);await p.waitForSelector('.nearPitch',{timeout:5000});
await p.evaluate(()=>document.fonts.ready);
await p.screenshot({path:'.build/main.png'});
await p.setViewportSize({width:820,height:1080});
await p.screenshot({path:'.build/tablet.png'});
await p.setViewportSize({width:1366,height:900});
await p.click('[data-key="sonata14-1"]');await p.waitForSelector('.nearPitch');await p.screenshot({path:'.build/moon.png'});
await p.click('#play');await p.waitForTimeout(700);await p.click('#play');console.log(await p.evaluate(()=>[beat,player.state,notes.length]));
for(let i=0;i<10;i++){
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
}
}finally{await browser.close()}
})()

