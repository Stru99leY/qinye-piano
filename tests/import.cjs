const {chromium}=require('playwright-core');
const {pathToFileURL}=require('node:url');
const fs=require('node:fs');
const assert=require('node:assert/strict');

(async()=>{
 const browser=await chromium.launch({channel:'msedge'});
 try{
  const p=await browser.newPage({viewport:{width:820,height:1100},hasTouch:true});
  p.setDefaultTimeout(15000);
  const errors=[],network=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url())});
  await p.goto(pathToFileURL(process.cwd()+'/reader.html').href);
  await p.waitForSelector('.nearPitch');
  await p.tap('#library');await p.tap('#upload');await p.tap('#findScores');
  await p.fill('#querySong','July In Love');
  assert((await p.locator('#songLinks a').first().getAttribute('href')).includes('July%20In%20Love'));
  await p.tap('#backImport');await p.tap('#typeOpen');
  await p.fill('#jRight','1 2 3');await p.tap('#jSave');
  assert.match(await p.innerText('#jError'),/右手第 1 小节/);
  await p.fill('#jRight','');await p.tap('#jExample');await p.tap('#jSave');
  await p.waitForFunction(()=>current?.source&&notes.length>0);
  assert.deepEqual(await p.evaluate(()=>[notes[0].p,notes[1].p,total,rows.length]),[60,48,16,4]);
  await p.reload();await p.waitForSelector('.nearPitch');
  await p.tap('#more');await p.tap('#correct');
  await p.fill('#jTitle','修改后的练习');
  await p.tap('#jSave');await p.waitForFunction(()=>current.title==='修改后的练习'&&notes.length>0);
  await p.tap('#play');await p.waitForFunction(()=>beat>.1);await p.tap('#play');
  await p.tap('#inlineMode');await p.waitForSelector('.anno');
  await p.tap('#inlineMode');
  const sample=await browser.newPage({viewport:{width:940,height:180}});
  await sample.setContent('<style>body{margin:32px;font:bold 54px Arial;word-spacing:36px}</style>1 2 3 4 | 5 6 7 1');
  const png=await sample.screenshot();
  const pdf=await sample.pdf({width:'940px',height:'180px'});
  for(const [name,mimeType,buffer] of [['line.png','image/png',png],['line.pdf','application/pdf',pdf]]){
    await p.tap('#library');await p.tap('#upload');await p.setInputFiles('#scanFile',{name,mimeType,buffer});
    await p.waitForSelector('#scanLines canvas');
    const guess=await p.locator('#scanLines textarea').first().inputValue();
    console.log(name,guess);
    assert.equal(guess.replace(/[^0-7]/g,''),'12345671');
    await p.tap('#appendRows');await p.tap('#jSave');
    await p.waitForFunction(()=>current.title==='line'&&notes.length===8);
  }
  if(fs.existsSync('sources/In_Love.pdf')){
    await p.tap('#library');await p.tap('#upload');await p.setInputFiles('#scanFile','sources/In_Love.pdf');
    await p.selectOption('#pageNo',{value:'3'});
    await p.waitForFunction(()=>document.querySelectorAll('#scanLines canvas').length>=12);
    await p.tap('#assignHands');
    await p.evaluate(()=>[...document.querySelectorAll('#scanLines select')].slice(2).forEach(s=>s.value='skip'));
    await p.tap('#appendRows');await p.selectOption('#jKey','A♭');await p.fill('#jSpeed','87');
    await p.tap('#jSave');await p.waitForFunction(()=>current.title==='In_Love'&&notes.length>0);
    assert.deepEqual(await p.evaluate(()=>[notes[0].p,notes[1].p,rows.length]),[80,53,4]);
    const compared=await p.evaluate(async()=>{
      const encoded=catalog.find(s=>s.id==='in-love').data;
      const buffer=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
      const original=await new Response(new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
      const project=n=>[n.t,n.h,n.p,n.end,!!n.tie];
      return [notes.map(project),original.systems.flatMap(s=>s.notes).filter(n=>n.p&&n.t<16).sort((a,b)=>a.t-b.t||a.h-b.h).map(project)]
    });
    assert.deepEqual(...compared);
    console.log('Private PDF reference match',compared[0].length);
    await p.screenshot({path:'.build/scanned.png'});
  }
  await p.tap('#library');await p.tap('#manage');
  const [backup]=await Promise.all([p.waitForEvent('download'),p.tap('#backup')]);
  await backup.saveAs('.build/import-test.json');
  const id=await p.evaluate(()=>current.id);
  await p.tap('#closeSide');
  await p.tap('#more');await p.tap('#remove');await p.tap('#body .danger');
  await p.waitForFunction(()=>!current.source);
  await p.tap('#library');await p.tap('#manage');await p.setInputFiles('#restore','.build/import-test.json');
  await p.waitForSelector('h2:text("合并备份")');
  await Promise.all([p.waitForEvent('load'),p.tap('#body button')]);
  await p.waitForFunction(id=>library.some(s=>s.id===id&&s.source),id);
  assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
  console.log('Local recognition, correction, persistence and backup OK');
 }finally{await browser.close()}
})();
