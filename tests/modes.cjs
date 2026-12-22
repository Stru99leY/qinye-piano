const {chromium}=require('../.build/node_modules/playwright-core'), assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
(async()=>{
const browser=await chromium.launch({channel:'msedge',args:['--no-proxy-server']});
try{
const page=await browser.newPage({hasTouch:true,viewport:{width:1024,height:768}});
page.setDefaultTimeout(5500);
await page.goto((process.argv[2]||pathToFileURL(process.cwd()+'/index.html').href)+'#in-love');
if(process.argv[2]){
 const local=await page.request.get('http://127.0.0.1:18761/');
 const code=(await local.text()).match(/>([0-9]{8})<\/strong>/)[1];
 assert.equal(await page.locator('.nearPitch').count(),0);
 await page.fill('[name=pin]',code);
 await page.click('form button');
 await page.waitForSelector('.nearPitch');
 assert.equal(await page.locator('#original:visible').count(),0);
}
await page.waitForSelector('.nearPitch');
assert.equal(await page.locator('.nearPitch').count(),729);
for(const width of [1366,1100,1024,932,850,768,570,390]){
 await page.setViewportSize({width,height:860});
 const range=await page.evaluate(()=>[document.querySelector('.tools').scrollWidth,document.querySelector('.tools').clientWidth]);
 console.log('width',width,range);
 assert(range[0]<=range[1]+1)
 if(width==850||width==1024)await page.screenshot({path:'.build/switch-'+width+'.png'});
}
await page.setViewportSize({width:850,height:1080});
const id=()=>page.evaluate(()=>lines.find(l=>l.el.getBoundingClientRect().bottom>reader.getBoundingClientRect().top+30).data[0].m);
await page.evaluate(()=>reader.scrollTop=2150);
const m=await id();
await page.tap('#inlineMode');await page.waitForSelector('.anno');
assert.equal(await id(),m);assert.equal(await page.locator('.nearPitch:visible').count(),0);
await page.reload();await page.waitForSelector('.anno');
await page.tap('#inlineMode');await page.waitForSelector('.nearPitch');
await page.tap('#play');await page.waitForTimeout(300);await page.tap('#inlineMode');assert(await page.evaluate(()=>playing&&beat>0));
console.log('switch, persistence, position and playback OK',m);
}finally{await browser.close()}
})()
