const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const {zipSync,strToU8}=require('fflate');

(async()=>{
 const browser=await chromium.launch({channel:'msedge'});
 try{
  const p=await browser.newPage({viewport:{width:820,height:1100},hasTouch:true});
  p.setDefaultTimeout(12000);
  const errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  await p.goto(pathToFileURL(process.cwd()+'/reader.html').href);
  await p.waitForSelector('.nearPitch');
  const count=await p.evaluate(()=>{
    for(const s of discovery.filter(d=>d.data)){
      const {sheet}=Scores.midi(Uint8Array.from(atob(s.data),c=>c.charCodeAt(0)));
      if(sheet.starts.length!==s.bars+1||sheet.events.length!==s.notes||!Scores.layout(sheet).systems.length)throw Error(s.name)
    }
    return discovery.filter(d=>d.data).length
  });
  assert(count>=39);
  await p.tap('#library');await p.tap('#discover');await p.fill('#querySong','致爱丽丝');
  await p.locator('#hits .result button').first().tap();
  await p.waitForSelector('#excerpt .anno');await p.tap('#audition');await p.tap('#keep');
  await p.waitForFunction(()=>current?.origin==='931'&&notes.length===905);
  await p.waitForSelector('.nearPitch');
  assert.equal(await p.evaluate(()=>rows[1].start),.5);
  await p.screenshot({path:'.build/discovery.png'});
  await p.tap('#play');await p.waitForFunction(()=>beat>.05);await p.tap('#play');
  await p.tap('#more');await p.fill('#tags','夜练');await p.selectOption('#progressStage','想练');await p.tap('#save');
  await p.reload();await p.waitForSelector('.nearPitch');
  assert.deepEqual(await p.evaluate(()=>[current.tags,current.stage,current.origin]),['夜练','想练','931']);
  await p.tap('#more');const promise=p.waitForEvent('download');await p.tap('#exportOne');
  const single=JSON.parse(fs.readFileSync(await (await promise).path(),'utf8'));
  assert.equal(single.items.length,1);assert.equal(single.items[0].sheet.events.length,905);
  const xml='<score-partwise><work><work-title>双手测试</work-title></work><part><measure><attributes><divisions>1</divisions></attributes><note><pitch><step>C</step><octave>4</octave></pitch><duration>4</duration><notations><technical><fingering>2</fingering></technical></notations></note><note><chord/><pitch><step>G</step><octave>4</octave></pitch><duration>4</duration></note><backup><duration>4</duration></backup><note><pitch><step>C</step><octave>3</octave></pitch><duration>4</duration><staff>2</staff></note></measure></part></score-partwise>';
  for(const [name,buffer] of [['test.musicxml',Buffer.from(xml)],['test.mxl',Buffer.from(zipSync({'score.xml':strToU8(xml)}))]]){
    await p.setInputFiles('#scoreFile',{name,mimeType:'application/octet-stream',buffer});
    await p.waitForSelector('#excerpt .anno');
    if(name.endsWith('.mxl'))await p.waitForSelector('#oldScore');
    const previous=await p.evaluate(()=>current.id);
    await p.tap('#keep');
    await p.waitForFunction(id=>current.id!==id&&current.title==='双手测试'&&notes.length===3,previous);
    await p.waitForSelector('dialog',{state:'hidden'});
    assert.deepEqual(await p.evaluate(()=>notes.map(n=>[n.p,n.h,n.t,n.f])),[[60,0,0,2],[67,0,0,5],[48,1,0,3]])
  }
  await p.setInputFiles('#restore',{name:'single.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(single))});
  await p.waitForSelector('h2:text("合并备份")');
  await Promise.all([p.waitForEvent('load'),p.getByRole('button',{name:'确认合并'}).tap()]);
  await p.waitForFunction(()=>current?.origin==='931'&&notes.length===905);
  await p.tap('#library');await p.tap('#upload');await p.tap('#typeOpen');await p.tap('#jExample');
  await p.tap('#checkBars');assert.equal(await p.locator('#proof input').count(),8);
  await p.tap('#saveDraft');await p.tap('#close');await p.tap('#upload');await p.tap('#resumeDraft');
  assert.match(await p.inputValue('#jRight'),/1 1 5 5/);
  assert.deepEqual(errors,[]);
  console.log(count,'offline MIDI editions, search, playback, MXL, MusicXML, duplicate, single transfer and drafts OK')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
