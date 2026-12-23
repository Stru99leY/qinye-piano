// Portable event format. Quarter-note units, zero-based bars, 0 = rest.
// Never render SVG, HTML or music expressions supplied by an imported file.
const Scores=(()=>{
 const round=x=>Math.round(x*100000)/100000;
 const fail=reason=>{throw Error(reason)};
 const validId=id=>typeof id==='string'&&/^[a-f0-9-]{36}$/.test(id);
 function check(raw){
   if(!raw||raw.v!==1||!['MIDI','MusicXML'].includes(raw.format))fail('不支持的乐谱版本');
   const {format,bpm,meter,events,starts}=raw;
   if(!Number.isFinite(bpm)||bpm<20||bpm>200||typeof meter!=='string'||!/^[1-9]\d?\/(2|4|8|16)$/.test(meter))fail('速度或拍号无效');
   if(!Array.isArray(starts)||starts.length<2||starts.length>801||starts[0]!==0||
      starts.some((s,i)=>!Number.isFinite(s)||(i&&(s<=starts[i-1]||s-starts[i-1]>64))))fail('小节时间无效或超过 800 小节');
   if(!Array.isArray(events)||!events.length||events.length>12000)fail('未找到音符或超过 12000 个事件');
   const count=[], density=new Map();
   const clean=events.map(([m,t,d,p,h,f,tie])=>{
     if(!Number.isInteger(m)||m<0||m>=starts.length-1||!Number.isFinite(t)||t<starts[m]||t>=starts[m+1]||
       !Number.isFinite(d)||d<=0||d>128||!Number.isInteger(p)||(p!==0&&(p<21||p>108))||![0,1].includes(h))fail('音符超出钢琴音域或小节时间范围');
     const k=h+'-'+t;density.set(k,(density.get(k)||0)+1);
     count[m]=(count[m]||0)+1;
     if(count[m]>160||density.get(k)>12)fail('单小节过密，请先提取钢琴声部');
     return [m,t,d,p,h,[1,2,3,4,5].includes(f)?f:0,!!tie]
   }).sort((a,b)=>a[1]-b[1]||a[4]-b[4]||a[3]-b[3]);
   if(!clean.some(n=>n[3]))fail('没有可播放的音符');
   return {v:1,format,bpm,meter,starts,events:clean}
 }
 function record(id,title,author,raw){
   if(!validId(id))fail('编号无效');
   const sheet=check(raw);
   return {id,title:String(title||'未命名练习曲').slice(0,100),author:String(author||'未知作者').slice(0,80),sheet,
     en:sheet.format,opus:(sheet.starts.length-1)+' 小节',tempo:'参考速度',key:'C',meter:sheet.meter,bpm:sheet.bpm,duration:sheet.starts.at(-1)}
 }
 function layout(sheet){
   const {events,meter,starts}=sheet;
   const bars=starts.slice(1).map(()=>[]), last=new Map();
   const both=events.some(n=>n[4]);
   events.forEach(([m,t,len,p,h,f,tie],i)=>{
     const d=[1,2,4,8,16].find(k=>len>=4/k-.01)||16;
     const n={m:String(m+1),id:'note-p'+i,t,end:t+len,h,d,dot:Math.abs(len-6/d)<.015};
     if(p){
       const pc=p%12,di=[0,2,4,5,7,9,11].findLastIndex(x=>x<=pc);
       Object.assign(n,{p,num:di+1,o:Math.floor(p/12)-5,acc:pc-[0,2,4,5,7,9,11][di],given:f});
       const key=h+'-'+p,prev=last.get(key);
       if(tie&&prev&&Math.abs(prev.end-t)<.001){prev.end=n.end;n.tie=true}else last.set(key,n)
     }
     bars[m].push(n)
   });
   for(const [m,bar] of bars.entries())if(!bar.length)bar.push({m:String(m+1),t:starts[m],end:starts[m+1],d:1,h:0});
   for(const hand of [0,1]){
     const ns=bars.flat().filter(n=>n.h===hand&&n.p&&!n.tie);
     numbered.fingers(ns,hand);
     for(let i=0;i<ns.length;){
       let j=i+1;while(j<ns.length&&ns[j].t===ns[i].t)j++;
       const span=j-i;
       for(let k=i;k<j;k++){
         const n=ns[k],pos=k-i;
         if(span>1)n.f=span>5?null:1+Math.round(4*(hand?span-1-pos:pos)/(span-1));
         if(n.given)n.f=n.given
       }
       i=j
     }
   }
   const systems=[];
   for(let i=0;i<bars.length;){
     let j=i,weight=0;
     while(j<bars.length&&j-i<4){
       const size=new Set(bars[j].map(n=>n.t)).size+1;
       if(j>i&&weight+size>18)break;
       j++;weight+=size
     }
     systems.push(numbered.engrave(bars.slice(i,j),meter,both,'C'));i=j
   }
   return {systems,defs:''}
 }
 function xml(text){
   if(/<!ENTITY/i.test(text))fail('不支持含实体声明的 XML');
   const doc=new DOMParser().parseFromString(text,'application/xml');
   const score=doc.documentElement;
   if(score.localName!=='score-partwise'||doc.querySelector('parsererror'))fail('需要按声部分组的 MusicXML（score-partwise）');
   const parts=Array.from(score.children).filter(el=>el.localName==='part');
   if(!parts.length||parts.length>2)fail('请导出钢琴独奏的一个双谱表或两个单谱表');
   const read=(n,sel)=>n.querySelector(sel)?.textContent.trim();
   const meter=(read(score,'time beats')||4)+'/'+(read(score,'time beat-type')||4);
   const bpm=Math.min(200,Math.max(20,Math.round(+score.querySelector('sound[tempo]')?.getAttribute('tempo')||+read(score,'per-minute')||80)));
   const measures=[];
   for(const [idx,part] of parts.entries()){
     let divisions=1;
     for(const [m,measure] of Array.from(part.children).filter(el=>el.localName==='measure').entries()){
       let cursor=0,start=0;
       const bar=measures[m]??={length:0,events:[]};
       for(const el of measure.children){
         if(el.localName==='attributes'){
           divisions=+read(el,'divisions')||divisions;
           if(read(el,'time beats')&&meter!==read(el,'time beats')+'/'+read(el,'time beat-type'))fail('暂不支持变拍，请按拍号分段导出');
           continue
         }
         const d=+read(el,'duration')/divisions;
         if(el.localName==='backup'){cursor-=d;continue}
         if(el.localName==='forward'){cursor+=d;bar.length=Math.max(bar.length,cursor);continue}
         if(el.localName!=='note'||el.querySelector('grace'))continue;
         if(!el.querySelector('chord')){start=cursor;cursor+=d}
         const h=parts.length===2?idx:Number(read(el,'staff')==='2');
         const p=el.querySelector('rest')?0:12*(+read(el,'octave')+1)+({C:0,D:2,E:4,F:5,G:7,A:9,B:11})[read(el,'step')]+(+read(el,'alter')||0);
         bar.events.push([m,start,d,p,h,+read(el,'fingering')||0,!!el.querySelector('tie[type="stop"],tied[type="stop"]')]);
         bar.length=Math.max(bar.length,start+d)
       }
     }
   }
   const starts=[0],events=[];
   for(const bar of measures){
     const a=starts.at(-1);
     for(const e of bar.events){e[1]=round(a+e[1]);events.push(e)}
     starts.push(round(a+(bar.length||4*meter.split('/')[0]/meter.split('/')[1])))
   }
   return {title:read(score,'work-title')||read(score,'movement-title'),author:read(score,'creator[type="composer"]'),
     sheet:check({v:1,format:'MusicXML',events,starts,bpm,meter})}
 }
 function midi(bytes,pickup=0){
   if(String.fromCharCode(...bytes.slice(0,4))!=='MThd')fail('不是标准 MIDI 文件');
   const data=new Midi(bytes),ppq=data.header.ppq;
   const tracks=data.tracks.filter(t=>t.notes.length&&!t.instrument.percussion);
   const [num,den]=data.header.timeSignatures[0]?.timeSignature||[4,4],span=4*num/den;
   if(data.header.timeSignatures.some(s=>s.timeSignature.join('/')!==num+'/'+den))fail('暂不支持变拍，请按拍号分段导出');
   if(!Number.isFinite(span)||span<=0||!ppq||tracks.length>16)fail('请先导出钢琴声部');
   const bpm=Math.max(20,Math.min(200,Math.round(data.header.tempos[0]?.bpm||90)));
   const avg=t=>t.notes.reduce((s,n)=>s+n.midi,0)/t.notes.length;
   const upper=tracks.length===2&&avg(tracks[0])<avg(tracks[1])?1:0;
   const events=[];let end=0;
   tracks.forEach((track,index)=>{
     for(const n of track.notes){
       const q=Math.round(n.ticks/ppq*12)/12,d=Math.max(1,Math.round(n.durationTicks/ppq*12))/12;
       const h=tracks.length===2?Number(index!==upper):Number(n.midi<60);
       events.push([pickup&&q<pickup?0:Math.floor((q-pickup)/span)+Number(!!pickup),round(q),round(d),n.midi,h]);
       end=Math.max(end,q+d)
     }
   });
   if(end/span>800)fail('MIDI 过长，请分段导入');
   const starts=Array.from({length:Math.ceil((end-pickup)/span-1e-7)+1},(_,i)=>round(pickup+i*span));
   if(pickup)starts.unshift(0);
   return {title:data.name,sheet:check({v:1,format:'MIDI',starts,events,bpm,meter:num+'/'+den})}
 }
 async function decode(file,pickup=0){
   if(file.size>6*1024*1024)fail('单个乐谱文件不能超过 6 MB');
   const bytes=new Uint8Array(await file.arrayBuffer());
   if(/\.midi?$/i.test(file.name))return midi(bytes,pickup);
   if(bytes[0]===80&&bytes[1]===75){
     let budget=12*1024*1024;
     const docs=fflate.unzipSync(bytes,{filter:f=>{
       if(!/\.(xml|musicxml)$/i.test(f.name))return false;
       if((budget-=f.originalSize)<0)fail('压缩谱展开后过大');
       return true
     }});
     const root=docs['META-INF/container.xml'];
     const path=root&&new DOMParser().parseFromString(fflate.strFromU8(root),'application/xml').querySelector('rootfile')?.getAttribute('full-path');
     const doc=docs[path]||Object.entries(docs).find(([k])=>!k.startsWith('META-INF/'))?.[1];
     if(!doc)fail('MXL 中未找到主谱文件');
     return xml(fflate.strFromU8(doc))
   }
   return xml(new TextDecoder().decode(bytes))
 }
 return {record,layout,decode,xml,midi}
})();
