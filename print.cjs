const {chromium}=require("playwright-core"),{pathToFileURL}=require("url"),fs=require("fs");
(async()=>{
const browser=await chromium.launch({channel:'msedge',headless:true});
try{
const p=await browser.newPage({viewport:{width:1200,height:1100}});
await p.goto(pathToFileURL(process.cwd()+'/index.html').href);
await p.waitForSelector('.nearPitch');await p.emulateMedia({media:'print'});
await p.addStyleTag({content:'@page{size:A4;margin:12mm 11mm 16mm} .line{break-inside:avoid;max-height:235mm} #music{width:188mm} article{width:188mm!important} .line:first-of-type{break-before:avoid}'});
fs.mkdirSync('output/贴音符',{recursive:true});
const printed=[];
const ids=await p.evaluate(()=>catalog.map(piece=>piece.id));
const loveOnly=process.argv.includes('--love');
if(loveOnly && !ids.includes('in-love'))throw Error('Missing in-love');
for(let i=0;i<ids.length;i++){
if(loveOnly && ids[i]!=='in-love')continue;
const [title,author,id]=await p.evaluate(async i=>{
 await openScore(library[i]);await document.fonts.ready;
 return [current.title+({'sonata14-1':' 第一乐章','sonata08-2':' 第二乐章','sonata15-1':' 第一乐章'}[current.id]||''),current.author,current.id]
},i);
const label=author+' · '+title;
const footer='<div style="padding:0 11mm;width:100%;display:flex;align-items:center;justify-content:space-between;font:10px Microsoft YaHei;color:#465951"><span>'+label+'</span><span>简谱 1 = ' + (id==='in-love'?'A♭3':'C4') + '　圈号为建议指法　节奏以五线谱为准</span><span>'+(id==='in-love'?'据人人钢琴双手谱转录':i==0?'Mutopia · CC0':'C. S. Sapp'+(author=='莫扎特'?' · CC BY-NC-SA 4.0':''))+'</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>';
const filename=String(i+1).padStart(2,'0')+' '+label+'.pdf';
await p.pdf({printBackground:true,preferCSSPageSize:true,displayHeaderFooter:true,headerTemplate:'<span></span>',footerTemplate:footer,path:'output/贴音符/'+filename});
printed.push(filename);
console.log(label)
}
if(!loveOnly)fs.writeFileSync('.build/printed.json',JSON.stringify(printed));
}finally{await browser.close()}
})()
