const {chromium} = require('playwright-core');
const assert = require('node:assert/strict');
const {pathToFileURL} = require('node:url');
const practice = require('../practice.js');
const sample=[{id:'1',start:0,end:4},{id:'2',start:4,end:8}];
assert.equal(practice.read(undefined,sample).beat,0);
assert.equal(practice.read({version:1,measure:'2',offset:300},sample).beat,0);
assert.equal(practice.read(practice.write(sample,5.25,0,null,true),sample).beat,5.25);
(async()=>{
 const browser=await chromium.launch({channel:'msedge'});
 try {
  const page=await browser.newPage({hasTouch:true,viewport:{width:820,height:1080}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(12000);
  await page.goto(pathToFileURL(process.cwd()+'/reader.html').href+'#in-love');
  await page.waitForSelector('.nearPitch');
  await page.tap('#hands');await page.tap('#body button:nth-of-type(2)');
  await page.tap('#speed');await page.tap('#body .row button');await page.tap('#body .primary');
  await page.tap('#section');
  await page.selectOption('#beginBar',{value:'28'});await page.selectOption('#endBar',{value:'35'});
  await page.tap('#countIn');await page.tap('#applyLoop');
  assert(await page.evaluate(()=>countdown>0 && beat===112 && playing));
  await page.tap('#play');
  assert(await page.evaluate(()=>!voices.size && !playing));
  await page.reload();await page.waitForSelector('.nearPitch');
  assert(await page.evaluate(()=>beat===112&&!playing&&countIn&&hand===1&&rate===43.5&&bounds()[1]===144));
  assert(await page.evaluate(()=>Math.abs(elapsed(129)-elapsed(128)-1.2)<.0001));
  await page.tap('#inlineMode');
  assert(await page.evaluate(()=>beat===112 && loop.first===28));
  for(const width of [1366,1024,932,820,768,650,590,390,320]){
    await page.setViewportSize({width,height:860});
    assert(await page.evaluate(()=>document.querySelector('footer').scrollWidth<=document.querySelector('footer').clientWidth+1),'footer '+width);
  }
  await page.setViewportSize({width:820,height:1080});
  await page.tap('#section');await page.tap('#countIn');await page.tap('#applyLoop');
  await page.waitForFunction(()=>beat>112);
  for(let k=0;k<10;k++){
    await page.evaluate(()=>{beat=143.99;base=player.currentTime-elapsed(beat)});
    await page.waitForFunction(()=>beat>=112&&beat<113);
  }
  await page.tap('#play');
  await page.tap('#section');await page.tap('#removeLoop');
  assert(await page.evaluate(()=>!loop&&!playing));
  await page.tap('#section');await page.selectOption('#beginBar',{value:'55'});await page.tap('#applyLoop');
  assert(await page.evaluate(()=>bounds()[0]===220 && bounds()[1]===224));
  await page.tap('#next');await page.tap('#play');
  assert(await page.evaluate(()=>beat>=220 && beat<221 && !voices.size));
  await page.evaluate(()=>openScore(library[0]));
  assert(await page.evaluate(()=>!loop && beat===0 && hand===2));
  await page.evaluate(()=>openScore(library.find(x=>x.id==='in-love')));
  assert(await page.evaluate(()=>!playing&&beat>=220&&hand===1&&loop.first===55));
  assert.deepEqual(errors,[]);
  console.log('Practice resume, half-speed, count-in, ten loop transitions and final bar OK');
 } finally {await browser.close()}
})();
