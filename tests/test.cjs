const {chromium}=require("playwright-core"),{pathToFileURL}=require("url"),assert=require("assert");
(async()=>{
const browser=await chromium.launch({channel:'msedge',headless:true});
try{
const p=await browser.newPage({viewport:{width:1366,height:900},acceptDownloads:true});p.setDefaultTimeout(6000);
const pageErrors=[];
p.on('pageerror',e=>pageErrors.push(e.message));
await p.goto(pathToFileURL(process.cwd()+'/index.html').href);
await p.waitForSelector('.nearPitch');
const initial=await p.locator('.piece').count();
await p.fill('#search','肖邦');assert.equal(await p.locator('.piece').count(),await p.evaluate(()=>catalog.filter(s=>s.author.includes('肖邦')).length));await p.fill('#search','');
await p.click('#heart');await p.click('#fav');assert.equal(await p.locator('.piece').count(),1);
await p.click('#more');await p.fill('#memo','第 3 小节');await p.click('#save');
await p.click('.nearHand[data-id="note-L11F3"] .finger');await p.click('#body .row button:nth-child(2)');
await p.click('#speed');await p.click('#body .row button');await p.click('#body .primary');
await p.reload();await p.waitForSelector('.nearPitch');
assert(await p.evaluate(()=>current.memo==='第 3 小节'&&current.liked&&current.edits['note-L11F3']==2&&current.rate===30));
console.log('search, favorite, memo, finger edit and tempo saved');
await p.click('#staff');await p.click('#staff');await p.click('#hands');await p.click('#body button:nth-of-type(2)');await p.click('#play');await p.waitForTimeout(600);await p.click('#play');assert(await p.evaluate(()=>beat>.1&&hand==1));
await p.setInputFiles('#files',{name:'fixture.png',mimeType:'image/png',buffer:await p.screenshot()});await p.waitForSelector('#music img');
await p.click('#manage');
const [d]=await Promise.all([p.waitForEvent('download'),p.click('#backup')]);await d.saveAs('.build/backup.json');
await p.click('#more');await p.click('#remove');await p.click('#body .danger');await p.waitForSelector('.nearPitch');
await p.click('#manage');await p.setInputFiles('#restore','.build/backup.json');await p.waitForSelector('h2:text("合并备份")');
await Promise.all([p.waitForEvent('load'),p.click('#body button')]);await p.waitForSelector('.piece');assert.equal(await p.locator('.piece').count(),initial+1);
const fixture=await browser.newPage();
await fixture.setContent('<h1>PDF test</h1>');
await p.setInputFiles('#files',{name:'fixture.pdf',mimeType:'application/pdf',buffer:await fixture.pdf()});
await p.waitForSelector('iframe');
assert.deepEqual(pageErrors,[]);
console.log('hands, play, file import, delete, backup, restore, PDF OK');
}finally{await browser.close()}
})()
