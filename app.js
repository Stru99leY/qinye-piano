'use strict';
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const paths={
settings:'M4 7h6m4 0h6M4 17h10m4 0h2 M14 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M18 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
search:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0m-2 6 5 5',
heart:'M12 21S2 14 2 8.5A5.5 5.5 0 0 1 12 5.4a5.5 5.5 0 0 1 10 3.1C22 14 12 21 12 21Z',
lib:'M4 4v16M8 4v16m4-15 4-1 4 15-4 1z',folder:'M2 6q0-2 2-2h5l3 3h8q2 0 2 2v9q0 2-2 2H4q-2 0-2-2Z',sort:'M4 6h12M4 11h8M4 16h5M18 10v10m-3-3 3 3 3-3',
plus:'M5 12h14M12 5v14',minus:'M5 12h14',x:'M6 6l12 12M6 18 18 6',panel:'M5 3.5h14q2 0 2 2v13q0 2-2 2H5q-2 0-2-2v-13q0-2 2-2M9 4v16',
help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9c.3-4 6-4 6 0 0 2-3 2-3 5M12 17v.1',expand:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',collapse:'M9 4v5H4m16 0h-5V4m0 16v-5h5M4 15h5v5',
more:'M5 12h.2m6.8 0h.2m6.8 0h.2',play:'M6.5 4.5q0-1 1-.5l12 7.5q1 .5 0 1L7.5 20q-1 .5-1-.5Z',pause:'M7 5h3v14H7zM14 5h3v14h-3z',back:'M5 5v14M19 5 9 12l10 7Z',next:'M19 5v14M5 5l10 7-10 7Z',check:'M5 12l5 5L20 6',
piano:'M4 4h16q2 0 2 2v12q0 2-2 2H4q-2 0-2-2V6q0-2 2-2M9 4v16m6-16v16M8 5h2v8H8zm6 0h2v8h-2z',
note:'M10 17V5l10-2v12M10 17a3.5 2.7 0 1 1-7 0 3.5 2.7 0 1 1 7 0M20 15a3.5 2.7 0 1 1-7 0 3.5 2.7 0 1 1 7 0'};
function icon(name){return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="'+(['play','pause','back','next'].includes(name)?'currentColor':'none')+'" stroke="currentColor" stroke-width="'+(name=='more'?3.6:name=='check'?2.8:1.8)+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"/></svg>'}
$$('[data-i]').forEach(e=>{e.innerHTML=icon(e.dataset.i);if(e.title)e.setAttribute('aria-label',e.title)});
$$('.toggles i').forEach(e=>e.innerHTML=icon('check'));
const escapeText=x=>String(x??'').replace(/[&<>"']/g,s=>'&#'+s.charCodeAt(0)+';');
const reader=$('#view'),paper=$('article'),music=$('#music'),modal=$('dialog'),body=document.body;
let library=[],current,notes=[],lines=[],zoom=1,filter='all',sortMode=0,noticeTimer,db,loadToken=0,objectURL;
const compact=()=>innerWidth<=930;
function notice(s){$('#notice').textContent=s;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('#notice').textContent='',3200)}
function dialog(title,html){$('h2').textContent=title;$('#body').innerHTML=html;if(!modal.open)modal.showModal()}
function closeDialog(){modal.close()}
$('#close').onclick=closeDialog;modal.onclick=e=>{if(e.target===modal&&e.clientX<modal.getBoundingClientRect().left)closeDialog()};
function store(action,value){
 return new Promise((resolve,reject)=>{
 if(!db)return reject(Error('storage'));
 const tx=db.transaction('items',action=='getAll'?'readonly':'readwrite'),table=tx.objectStore('items');
 const req=action=='getAll'?table.getAll():table[action](value);
 tx.oncomplete=()=>resolve(req.result);tx.onabort=()=>reject(tx.error)
 })
}
async function save(item=current){try{await store('put',item)}catch{notice('浏览器未能保存更改，请导出备份。')}}
function cover(k){
 const palette=['d6dfc9 72988b 245c50 fff0bb','334764 687f99 16263f fff4cd','efd5b0 d39466 973e2a fdf1c9','c7dde2 648fa2 28546b f8eed7','ccc2d6 887699 504669 f5dcbb','ece1b8 b2ad65 696837 fff6d2','c0cdd0 627c82 2e494c f2c9a2','f0cfc4 ca8f84 844438 fff2db','b7c4df 6a83b2 2b4071 fce4ab','dbdfd8 9daf9f 536358 f2f2df'];
 const [bg,mid,fg,sun]=palette[k%palette.length].split(' ');
 let art='<rect width="64" height="80" fill="#'+bg+'"/><circle fill="#'+sun+'" cx="'+(k%2?39:25)+'" cy="24" r="12"/>';
 for(let j=0;j<3;j++)art+='<path fill="#'+(j?fg:mid)+'" opacity="'+(j==1?.56:1)+'" d="M0 '+(42+j*9)+' Q18 '+(18+j*15+k*2)+' 36 '+(40+j*9)+' T72 '+(30+j*8)+' V84H0Z"/>';
 for(let j=0;j<7;j++)art+='<path stroke="#'+sun+'" fill="none" opacity=".5" d="M-3 '+(46+j*4)+'Q20 '+(37+j*5)+' 34 '+(50+j*4)+'T70 '+(40+j*4)+'"/>';
 return '<svg viewBox="0 0 64 80" aria-hidden="true">'+art+'<path d="M4 0V80" stroke="#182722" opacity=".25" stroke-width="2"/></svg>'
}
function refresh(){
 const match=(s,k)=>k=='all'||(k=='fav'?s.liked:s.file||s.source||s.sheet);
 for(const b of $$('nav button')){b.setAttribute('aria-pressed',filter==b.id);b.querySelector('span').textContent=library.filter(s=>match(s,b.id)).length}
 const q=$('#search').value.trim().toLowerCase().replace(/\s/g,'');
 let list=library.filter(s=>match(s,filter)&&(!$('#stage').value||s.stage===$('#stage').value)&&[s.tags,s.stage,s.title,s.author,s.opus,s.en,s.key].join('').toLowerCase().replace(/\s/g,'').includes(q));
 if(sortMode)list.sort((a,b)=>sortMode==1?(b.last||0)-(a.last||0):a.author.localeCompare(b.author,'zh-CN'));
 $('#list').innerHTML=list.map(s=>'<button class="piece" data-key="'+s.id+'" aria-current="'+(s==current)+'">'+cover(s.file||s.source||s.sheet?9:catalog.findIndex(c=>c.id==s.id))+'<span><b>'+escapeText(s.title)+'</b><small>'+escapeText((s.stage?s.stage+' · ':'')+s.author+(s.opus?' · '+s.opus:''))+'</small></span>'+(s==current?'<i>'+icon('note')+'</i>':s.liked?'<i class="liked">'+icon('heart')+'</i>':'')+'</button>').join('')||'<div class="empty">'+(q?'本地没有匹配的曲谱<br><button id="findMore">去找谱 →</button>':filter=='fav'?'点击谱面右上角的心形按钮<br>把常练的曲子放在这里':'可导入 PDF、PNG、JPG 或 WebP<br>保留原文件版式')+'</div>';
 if(current){$('#heart').setAttribute('aria-pressed',!!current.liked);$('#heart').title=current.liked?'取消收藏':'加入收藏';$('#heart').setAttribute('aria-label',$('#heart').title)}
}
$('#list').onclick=e=>{if(e.target.id==='findMore')return searchScores($('#search').value);const b=e.target.closest('.piece');if(b)openScore(library.find(s=>s.id==b.dataset.key))};
$('#search').oninput=refresh;
$$('nav button').forEach(b=>b.onclick=()=>{filter=b.id;$('#search').value='';refresh()});
$('#stage').onchange=refresh;
$('#sort').onclick=()=>{sortMode=(sortMode+1)%3;$('#sort').innerHTML=['默认排序','最近打开','按作曲家'][sortMode]+icon('sort');refresh()};
$('#heart').onclick=()=>{current.liked=!current.liked;save();refresh()};
function sidebar(hide){body.classList.toggle('hideSide',hide)}
$('#library').onclick=()=>sidebar(!body.classList.contains('hideSide'));
$('#closeSide').onclick=$('#shade').onclick=()=>sidebar(true);
matchMedia('(max-width:930px)').onchange=()=>sidebar(compact());
$('#focus').onclick=async()=>{if(document.fullscreenElement)await document.exitFullscreen();else{sidebar(true);try{await document.documentElement.requestFullscreen()}catch{notice('已收起目录，可使用浏览器的全屏模式。')}}};
document.onfullscreenchange=()=>{$('#focus').innerHTML=icon(document.fullscreenElement?'collapse':'expand')};
function resize(f){
 zoom=Math.min(2.2,Math.max(.7,Math.round(f*10)/10));$('#zoom').textContent=Math.round(zoom*100)+'%';
 paper.style.width=zoom*100+'%';paper.style.maxWidth=1120*zoom+'px';paper.style.minWidth=current?.file?'0':Math.round(680*zoom)+'px';
 $('#smaller').disabled=zoom<=.7;$('#bigger').disabled=zoom>=2.2
}
$('#smaller').onclick=()=>resize(zoom-.1);$('#bigger').onclick=()=>resize(zoom+.1);$('#zoom').onclick=()=>resize(1);
const enabled=id=>$('#'+id).getAttribute('aria-pressed')=='true';
for(const [id,c] of [['numbers','noNum'],['staff','noStaff'],['fingers','noFinger']]){
 $('#'+id).onclick=()=>{
 if(enabled(id)&&((id=='numbers'&&!enabled('staff'))||(id=='staff'&&!enabled('numbers'))))return notice('简谱和五线谱至少保留一种');
 const show=!enabled(id);$('#'+id).setAttribute('aria-pressed',show);music.classList.toggle(c,!show);layout()
 }}
// Keep native noteheads intact. Place a second reading of each pitch beside
// the head and avoid covering other noteheads, stems or markings.
function nearNotes(line){
 const {el,data}=line;
 const ink=[];
 for(const e of el.querySelectorAll('.system .stem>path,.beam>polygon,.system .dots,.system .accid,.system .clef,.system .keySig,.system .meterSig,.system .flag,.system .artic,.system .dynam,.system .dir,.system .tupletNum,.system .tempo,.system .barLine,.system .tie,.system .slur')){
   const b=e.getBBox();
   if(!b.height&&!b.width)continue;
   const curve=e.matches('.slur,.tie');
   ink.push([b.x-14,b.y-13,b.x+b.width+14,b.y+b.height+13,curve?65:260]);
 }
 const cluster=data.filter(n=>n.p);
 const obstacles=data.map(n=>[n.x-143,n.y-101,n.x+143,n.y+101,25000]);
 const labels=[];
 let high=line.top,low=line.bottom;
 // Evaluate placements in the space between consecutive attacks first.
 for(const n of cluster){
   const oct=n.o+(movable()&&n.num>=6?1:0);
   const num=movable()?(n.num+1)%7+1:n.num;
   const acc=movable()?'':({'1':'♯','-1':'♭','2':'𝄪','-2':'𝄫'}[n.acc]||'');
   const right=120,left=acc?262:120;
   const above=148+Math.max(0,oct)*62,below=148+Math.max(0,-oct)*62;
   const near=obstacles.concat(ink).filter(b=>b[0]<n.x+1000&&b[2]>n.x-1000&&b[1]<n.y+1650&&b[3]>n.y-1650);
   const neighbors=cluster.filter(m=>m!==n&&Math.abs(m.x-n.x)<245&&m.h===n.h);
   const side=n.h?1:-1;
   let best;
   for(const scale of [1,.86,.73]){
     const l=left*scale,r=right*scale,t=above*scale,b=below*scale;
     const h=(n.d===1?160:132);
     const candidates=[[h+l+17,0,0],[-h-r-17,0,22],[0,-126-b,28],[0,126+t,28]];
     for(const sign of [side,-side]){
       for(const offset of [135,255,380,535,720,925,1150]){
         const dy=sign*offset;
         candidates.push([h+l+18,dy,67+offset*.29],[-h-r-18,dy,88+offset*.29]);
         if(offset>=380)candidates.push([0,dy,48+offset*.28]);
       }
     }
     for(const [dx,dy,preference] of candidates){
       const x=n.x+dx,y=n.y+dy;
       const box=[x-l,y-t,x+r,y+b,100000];
       let cost=preference+(1-scale)*740+(dy*side<0?18:0);
       if(box[0]<0||box[2]>14540)cost+=20000;
       for(const q of near){
         if(box[0]<q[2]&&box[2]>q[0]&&box[1]<q[3]&&box[3]>q[1])cost+=q[4];
       }
       for(const m of neighbors){
         if((n.y-m.y)*(y-(m.placedY??m.y))<0)cost+=1500;
       }
       if(!best||cost<best.cost)best={x,y,box,cost,scale};
       if(cost===0)break;
     }
     if(best.cost<100)break;
   }
   const {x,y,box,scale}=best;
   obstacles.push(box);
   n.placedY=y;
   high=Math.min(high,box[1]);low=Math.max(low,box[3]);
   let glyph=svgText(0,105,num);
   if(acc)glyph+=svgText(-168,78,acc,'acc');
   for(let k=0;k<Math.abs(oct);k++)glyph+='<circle cy="'+(-Math.sign(oct)*(182+62*k))+'" r="25"/>';
   labels.push('<g class="nearPitch'+(n.tie?' tied':'')+'" data-id="'+n.id+'" transform="translate('+x+' '+y+') scale('+scale+')">'+glyph+'</g>');
 }
 // Fingering stays outside the stave. Stack chord fingers high to low.
 const levels=[0,0];
 for(const n of cluster){
   const row=n.row;
   const f=current.edits?.[n.id]??n.f;
   if(!f||n.tie)continue;
   levels[n.h]=Math.max(levels[n.h],row+1);
   const fy=n.h?low+290+row*418:high-290-row*418;
   labels.push('<g class="nearHand" data-id="'+n.id+'" transform="translate('+n.x+' '+fy+') scale('+n.scale+' 1)"><g class="finger"><circle r="170"/>'+svgText(0,83,f)+'</g></g>');
 }
 line.nearTop=high-175;line.nearBottom=low+175;line.levels=levels;
 line.inlineMarkup='<g class="onNotes">'+labels.join('')+'</g>';
}
function placeAll(){
 for(const line of lines){
   line.data.forEach(n=>delete n.placedY);
   nearNotes(line)
 }
 for(const line of lines)line.el.insertAdjacentHTML('beforeend',line.inlineMarkup)
}
try{$('#inlineMode').setAttribute('aria-pressed',localStorage.getItem('qin-inline')!=='off')}catch{}
$('#inlineMode').onclick=()=>{
 const top=reader.getBoundingClientRect().top;
 const anchor=lines.find(l=>l.el.getBoundingClientRect().bottom>top+30)?.el;
 const old=anchor?.getBoundingClientRect();
 const on=!enabled('inlineMode');
 $('#inlineMode').setAttribute('aria-pressed',on);
 try{localStorage.setItem('qin-inline',on?'on':'off')}catch{}
 layout()
 if(old&&reader.scrollTop>0){
   const now=anchor.getBoundingClientRect();
   reader.scrollTop+=now.top-top-(old.top-top)*now.height/old.height;
 }
};
function layout(){
 const allow=enabled('numbers')&&enabled('staff');
 const inline=allow&&enabled('inlineMode');
 $('#inlineMode').disabled=!allow;
 const label=!allow?'同时显示简谱与五线谱后可切换排版':inline?'当前贴音符，点击切换到上下分行':'当前上下分行，点击切换到贴音符';
 $('#inlineMode').title=label;
 $('#inlineMode').setAttribute('aria-label',label);
 music.classList.toggle('onStaff',inline);
 if(inline&&lines.some(l=>!l.inlineMarkup))placeAll();
 for(const l of lines){
 let {top,bottom,up,down,el}=l;
 if(inline){
   up=Math.min(top-620,l.nearTop-(enabled('fingers')?l.levels[0]*418:0));
   down=l.nearBottom+(enabled('fingers')?l.levels[1]*418:0);
 }
 if(!enabled('numbers')&&!enabled('fingers')){up=top-260;down=bottom+260}
 const marker=el.querySelector('.marker');
 marker.setAttribute('y',up+75);marker.setAttribute('height',down-up-150);
 el.setAttribute('viewBox',[-510,up,15300,down-up].join(' '))
 }}
function svgText(x,y,val,c=''){return '<text class="'+c+'" x="'+x+'" y="'+y+'">'+val+'</text>'}
const inLove=()=>current?.id==='in-love';
const movable=()=>inLove()&&!current.fixed;
function digit(n,y,preview=false){
 const relative=!preview&&movable();
 const {x,id,d,dot}=n;
 const o=(n.o||0)+(relative&&n.num>=6?1:0);
 const number=relative&&n.num?(n.num+1)%7+1:n.num;
 const hold=n.tie&&!preview&&!inLove()&&!current.source&&!current.sheet;
 let num=svgText(x,y+120,hold?'–':number||0,n.p?'':'restnum');
 if(n.acc&&!hold&&!relative)num+=svgText(x-190,y+55,({'1':'♯','-1':'♭','2':'𝄪','-2':'𝄫'})[n.acc],'acc');
 const bars=Math.max(0,Math.round(Math.log2(d/4)));
 for(let i=0;i<bars;i++)num+='<path d="M'+(x-145)+' '+(y+178+i*45)+'h290" stroke="currentColor" stroke-width="23"/>';
 for(let i=0;i<Math.abs(o)&&!hold;i++)num+='<circle cx="'+x+'" cy="'+(y+Math.sign(-o)*(208+i*64+(o<0?bars*45:0)))+'" r="27"/>';
 if(n.tie&&(preview||inLove()||current.source||current.sheet))num='<g fill="#737976" color="#737976">'+num+'</g>';
 for(let i=0;i<(!preview&&inLove()&&d<=2?0:dot);i++)num+='<circle cx="'+(x+155+64*i)+'" cy="'+(y+65)+'" r="24"/>';
 const f=preview?n.f:current.edits?.[id]??n.f;
 const fy=y+(n.h?1:-1)*545;
 const finger=f&&!n.tie?'<g class="finger"><circle cx="'+x+'" cy="'+fy+'" r="173"/>'+svgText(x,fy+83,f)+'</g>':'';
 const scale=n.scale||1;
 return '<g class="anno" transform="translate('+x+' 0) scale('+scale+' 1) translate(-'+x+' 0)" data-id="'+id+'"><g class="jian">'+num+'</g>'+finger+'</g>'
}
function draw(score){
 music.innerHTML='<svg width="0" height="0" style="position:absolute"><defs>'+score.defs+'</defs></svg>'+score.systems.map(s=>'<svg class="line" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="-510 0 15300 6000">'+s.svg+'</svg>').join('');
 lines=$$('.line').map((el,i)=>{
 const box=el.querySelector('.system').getBBox();
 const data=score.systems[i].notes,top=Math.floor(box.y),bottom=Math.ceil(box.y+box.height);
 return {el,data,top,bottom,up:top-1450,down:bottom+1450}
 });
 notes=[];
 lines.forEach((line,i)=>{
 const {el,data,top,bottom}=line;
 let markup='',bars=new Map();
 const occupied=[[],[]];
 const sorted=data.slice().sort((a,b)=>a.h-b.h||((a.p||0)-(b.p||0))*(a.h?-1:1));
 for(const n of sorted){
 if(!bars.has(n.m)||bars.get(n.m)>n.x)bars.set(n.m,n.x);
 if(!n.p&&data.some(m=>m.h==n.h&&m.p&&Math.abs(m.x-n.x)<120))continue;
 const rows=occupied[n.h];let r=0;
 while(rows[r]?.some(x=>Math.abs(n.x-x)<270))r++;
 (rows[r]??=[]).push(n.x);
 const y=n.h?bottom+525+r*1220:top-525-r*1220;
 n.row=r;n.ay=y;
 if(n.p){n.line=i;notes.push(n)}
 }
 const measures=[...bars].sort((a,b)=>a[1]-b[1]);
 const barX=Array.from(el.querySelectorAll('.measure')).map(g=>g.querySelector('.staff>path')?.getAttribute('d').match(/L(-?\d+)/)?.[1]).map(Number);
 measures.forEach(([m,x],j)=>{
   const bx=j?barX[j-1]:-200;
   if(j&&Number.isFinite(bx))markup+='<path class="jian" stroke="#819c92" stroke-width="15" d="M'+bx+' '+(top-795)+'v540M'+bx+' '+(bottom+255)+'v540"/>';
   if(!j)markup+=svgText(bx,top-395,m==='0'?'弱起':m,'bar');
 });
 for(const n of data){
   if(n.ay==null)continue;
   const row=data.filter(a=>a!==n&&a.h==n.h&&a.row===n.row);
   const minGap=Math.min(480,...row.map(a=>Math.abs(n.x-a.x)));
   n.scale=Math.min(1,minGap/(n.acc?445:385));
   markup+=digit(n,n.ay);
   if(!n.p||n.d>2||n.tuplet)continue;
   const count=4/n.d*((inLove()||current.source)&&n.dot?1.5:1),edge=barX[measures.findIndex(([m])=>m===n.m)]||14480;
   for(let j=1;j<count;j++){
     const next=data.find(a=>a.m===n.m&&a.t!=null&&Math.abs(a.t-n.t-j)<.001);
     const dx=next?.x??n.x+(edge-n.x)*j/count;
     if(dx>n.x+330&&dx<edge-120&&!row.some(a=>Math.abs(a.x-dx)<370))markup+=svgText(dx,n.ay+90,'–','jian sustain');
   }
 }
 line.up-=Math.max(0,occupied[0].length-1)*1220;
 line.down+=Math.max(0,occupied[1].length-1)*1220;
 el.insertAdjacentHTML('afterbegin','<rect class="marker" width="460" rx="80" style="display:none" y="'+(line.up+110)+'" height="'+(line.down-line.up-220)+'"/>');
 el.insertAdjacentHTML('beforeend','<g class="separate">'+markup+'</g>');
 const bar=el.querySelector('.bar');if(bar)el.append(bar);
 });
 notes.sort((a,b)=>a.t-b.t||a.h-b.h);layout()
}
let scoreData;
function loveHeader(){
 $('#subtitle').textContent='沉浸在爱中 · 双手对照版';
 $('#meta').innerHTML='<button id="notation" title="切换首调与固定调">'+(movable()?'首调 1 = A♭':'固定调 1 = C')+' <span class="swap">⇄</span></button><b>4/4</b><span>♩ = 87 → 100</span><button id="original">查看原谱</button>';
 $('#notation').onclick=()=>{
   current.fixed=!current.fixed;save();loveHeader();
   if(!enabled('numbers'))$('#numbers').click();
   draw(scoreData);if(beat>0)mark(notes.findLast(n=>n.t<=beat),false)
 };
 const original='/*ORIGINAL*/';
 $('#original').hidden=!original;
 $('#original').onclick=()=>{
   if(!objectURL)objectURL=URL.createObjectURL(new Blob([Uint8Array.from(atob(original),c=>c.charCodeAt(0))],{type:'application/pdf'}));
   window.open(objectURL,'_blank','noopener')
 };
 $('#credit').textContent='原谱来自人人钢琴网 · 灰色数字延续前音 · 圈号为建议指法';
}
async function openScore(s){
 stop();const token=++loadToken;
 if(objectURL){URL.revokeObjectURL(objectURL);objectURL=null}
 current=s;s.last=Date.now();save();refresh();if(compact())sidebar(true);
 document.title=s.title+' · 琴页';$('h1').textContent=s.title;$('#subtitle').textContent=s.file?'':s.en+'  ·  '+s.opus;
 $('#author').textContent=s.author;body.classList.toggle('file',!!s.file);
 $('#meta').innerHTML=s.file?s.type.toUpperCase():'<b>1 = C</b><i></i><b>'+s.meter+'</b><i></i>'+s.tempo+'　 ♩ = '+s.bpm;
 $('#credit').textContent=s.file?'原文件 · 不含自动转谱':'固定唱名 1 = C4　 ·　 圈内为建议指法　 ·　 '+(s.id=='bach'?'Mutopia · CC0':'Craig Stuart Sapp'+(s.author=='莫扎特'?' · 改编依 CC BY-NC-SA 4.0 许可':''))+'　 ·　 Verovio';
 music.replaceChildren();notes=[];lines=[];rows=[];loop=null;resize(1);reader.scrollTo(0,0);
 if(s.file){
 objectURL=URL.createObjectURL(s.file);
 music.innerHTML=(s.type=='pdf'?'<iframe title="PDF 乐谱" src="'+objectURL+'"></iframe>':'<img alt="导入的乐谱" src="'+objectURL+'">')+'<p><a target="_blank" rel="noopener" href="'+objectURL+'">单独打开原文件</a></p>';return
 }
 if(s.sheet){
   await document.fonts.load('800px Leipzig');if(token!==loadToken)return;
   $('#credit').textContent=(s.origin?'Mutopia #'+s.origin+' · ':'')+s.sheet.format+' · 固定唱名 · 练习排版，节奏和指法请对照原谱';
   scoreData=Scores.layout(s.sheet);draw(scoreData);startPlayer();return
 }
 if(s.source){
   await document.fonts.load('800px Leipzig');if(token!==loadToken)return;
   $('#meta').textContent='1 = '+s.key+'　'+s.meter+'　♩ = '+s.bpm;
   $('#credit').textContent='校对版 · '+(s.source.left?'双手':'单旋律')+' · 绿色数字按输入调号显示 · 指法为建议';
   scoreData=numbered.compile(s.source).score;draw(scoreData);startPlayer();return
 }
 const binary=Uint8Array.from(atob(catalog.find(c=>c.id==s.id).data),c=>c.charCodeAt(0));
 const stream=new Blob([binary]).stream().pipeThrough(new DecompressionStream('gzip'));
 const value=await new Response(stream).json();if(token!=loadToken)return;
 scoreData=value;if(inLove())loveHeader();draw(value);startPlayer()
}

let player,beat=0,total=0,rate=60,hand=2,loopTimer,base,index=0,playing=false,shown,voices=new Set(),lastLine=-1;
function audio(){player??=new AudioContext();if(player.state=='suspended')player.resume();return player}
function tone(p,length,delay=0,level=.105){
 const ctx=audio(),at=ctx.currentTime+delay;
 const osc=ctx.createOscillator(),env=ctx.createGain();
 osc.frequency.value=440*2**((p-69)/12);
 osc.setPeriodicWave(ctx.createPeriodicWave(new Float32Array(7),new Float32Array([0,1,.45,.21,.09,.05,.025])));
 env.gain.setValueAtTime(.0001,at);env.gain.exponentialRampToValueAtTime(level,at+.009);env.gain.exponentialRampToValueAtTime(level*.45,at+.09);
 const end=at+Math.max(.11,length);
 env.gain.exponentialRampToValueAtTime(Math.max(.0005,level*.43*Math.exp(-length*1.5)),end);
 env.gain.exponentialRampToValueAtTime(.0001,end+.19);
 osc.connect(env).connect(ctx.destination);osc.start(at);osc.stop(end+.2);voices.add(osc);osc.onended=()=>voices.delete(osc)
}
function clearMark(){$$('.active').forEach(e=>e.classList.remove('active'));if(shown)shown.style.display='none';shown=null}
function mark(n,follow=true){
 clearMark();if(!n)return;
 const line=lines[n.line].el;
 shown=line.querySelector('.marker');shown.setAttribute('x',n.x-230);shown.style.display='';
 for(const a of notes.filter(a=>a.t==n.t&&a.line==n.line&&(hand==2||a.h==hand)))line.querySelectorAll('[data-id="'+a.id+'"]').forEach(e=>e.classList.add('active'));
 if(follow){
 const r=reader.getBoundingClientRect(),l=line.getBoundingClientRect(),m=shown.getBoundingClientRect();
 if(n.line!=lastLine&&(l.bottom>r.bottom-5||l.top<r.top))reader.scrollTop+=l.top-r.top-15;
 if(m.left<r.left||m.right>r.right-15)reader.scrollLeft+=m.left-r.left-80;
 lastLine=n.line
 }}
// After bar 32 scale the original tempo change by the selected practice speed.
function elapsed(q){return (inLove()&&q>128?128+(q-128)*.87:q)*60/rate}
function atSeconds(s){const q=s*rate/60;return inLove()&&q>128?128+(q-128)/.87:q}
function clock(q){const sec=Math.round(elapsed(q));return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0')}
function progress(){
 $('#elapsed').textContent=clock(beat);$('#duration').textContent=clock(total);
 $('#seek').value=beat;$('#seek').style.setProperty('--pct',100*beat/total+'%');
 $('#speed').textContent='♩ = '+(inLove()&&beat>=128?Math.round(rate/.87):rate)
}
let rows=[], loop=null, countIn=false, countdown=0, lastSaved=-1;
const handNames=['右手','左手','双手'];
const bounds=()=>loop ? [rows[loop.first].start,rows[loop.last].end] : [0,total];
function checkpoint(force=false){
 if(!rows.length || !current || current.file || !notes.length)return;
 const pos=practice.locate(rows,beat);
 if(!force && pos===lastSaved)return;
 lastSaved=pos;
 current.practice=practice.write(rows,beat,hand,loop,countIn);
 save()
}
function sectionLabel(){
 const text=loop ? rows[loop.first].label+(loop.first===loop.last?'':'–'+rows[loop.last].label) : '选段';
 $('#section span').textContent=text;
 $('#section').setAttribute('aria-pressed',String(!!loop));
 $('#section').title=loop?'循环 '+text+' 小节，点击修改':'定位或循环播放小节';
 $('#section').setAttribute('aria-label',$('#section').title);
 $('#restart').title=loop?'回到选段开头':'回到开头';
 $('#restart').setAttribute('aria-label',$('#restart').title)
}
function startPlayer(){
 total=current.duration;rate=current.rate||current.bpm;
 rows=current.sheet?current.sheet.starts.slice(0,-1).map((start,i)=>({start,end:current.sheet.starts[i+1],id:String(i+1),label:String(i+1)})):practice.measures(notes,total);
 ({beat,hand,loop,countIn}=practice.read(current.practice,rows));
 $('#seek').max=total;lastLine=-1;lastSaved=-1;
 $('#hands span').textContent=handNames[hand];sectionLabel();progress();
 if(beat>0 || loop)mark(notes.findLast(n=>n.t<=beat));
}
function mute(){
 voices.forEach(v=>{try{v.stop()}catch{}});voices.clear();
}
function stop(){
 clearInterval(loopTimer);if(playing)checkpoint(true);
 playing=false;mute();countdown=0;
 $('#play').innerHTML=icon('play');$('#play').title='播放';$('#play').setAttribute('aria-label','播放')
}
function play(prepare=true){
 if(current.file||!notes.length)return;
 if(playing){stop();return}
 const [a,b]=bounds();
 if(beat<a||beat>=b-.001)beat=a;
 const context=audio();
 const secondsPerBeat=60/rate*(inLove()&&beat>=128 ? .87 : 1);
 const lead=countIn&&prepare?4*secondsPerBeat:0;
 const start=context.currentTime+lead;
 if(lead)for(let i=0;i<4;i++)tone(i?76:83,.11,i*secondsPerBeat,.08);
 base=start-elapsed(beat);
 let last=-1;
 const reset=()=>{
   index=notes.findIndex(n=>n.t>=Math.max(a,beat-.025));
   if(index<0)index=notes.length;
   last=-1;lastLine=-1;
 };
 reset();
 const tick=()=>{
   const now=context.currentTime;
   if(now<start){
     countdown=Math.min(4,Math.ceil((start-now)/secondsPerBeat));
     $('#play').textContent=countdown;
     return
   }
   if(countdown){countdown=0;$('#play').innerHTML=icon('pause')}
   let time=now-base;
   if(time>=elapsed(b)){
     if(!loop){beat=total;progress();stop();clearMark();return}
     const period=elapsed(b)-elapsed(a);
     time=elapsed(a)+(time-elapsed(b))%period;
     base=now-time;beat=a;mute();reset()
   }
   beat=Math.max(a,atSeconds(time));
   while(index<notes.length&&notes[index].t<b&&elapsed(notes[index].t)<=time+.1){
     const n=notes[index++];
     if((!n.tie||n.t===a)&&(hand==2||n.h==hand))
       tone(n.p,elapsed(Math.min(b,n.end))-elapsed(n.t),Math.max(0,elapsed(n.t)-time),n.h?.075:.105)
   }
   const n=notes.findLast(n=>n.t>=a&&n.t<b&&n.t<=beat+.003&&(hand==2||n.h==hand));
   if(n&&n.t!==last){mark(n);last=n.t}
   progress();checkpoint()
 };
 playing=true;$('#play').innerHTML=icon('pause');$('#play').setAttribute('aria-label','暂停');$('#play').title='暂停';loopTimer=setInterval(tick,28);tick()
}
function seek(q){
 const resume=playing;stop();beat=Math.min(total,Math.max(0,q));lastLine=-1;
 const [a,b]=bounds();
 if(loop&&(beat<a||beat>=b)){loop=null;sectionLabel()}
 mark(notes.findLast(n=>n.t<=beat));progress();checkpoint(true);if(resume)play(false)
}
$('#play').onclick=()=>play();
$('#restart').onclick=()=>{seek(bounds()[0]);if(!loop)reader.scrollTo(0,0)};
$('#next').onclick=()=>{
 const next=practice.locate(rows,beat)+1;
 seek(next>=(loop?loop.last+1:rows.length)?bounds()[0]:rows[next].start)
};
$('#seek').oninput=e=>seek(+e.target.value);
$('#section').onclick=()=>{
 if(!rows.length)return;
 stop();
 const pos=practice.locate(rows,beat);
 const options=rows.map((r,i)=>'<option value="'+i+'">'+r.label+'</option>').join('');
 dialog('小节练习','<p>当前位置 · '+rows[pos].label+'　共 '+rows.length+' 段</p>'+
 '<div class="row measures"><label>开始小节<select id="beginBar">'+options+'</select></label><span>至</span><label>结束小节<select id="endBar">'+options+'</select></label></div>'+
 '<label class="lead"><input type="checkbox" id="countIn">播放前预备四拍</label>'+
 '<p>包含结束小节。重新打开时会记住进度和声部。</p>'+
 '<div class="row"><button id="gotoBar">仅定位</button><button class="primary" id="applyLoop">循环播放</button></div>'+
 (loop?'<button id="removeLoop">退出循环</button>':''));
 const first=$('#beginBar'),last=$('#endBar'),lead=$('#countIn');
 first.value=loop?.first??pos;
 last.value=loop?.last??Math.min(pos+3,rows.length-1);
 lead.checked=countIn;
 first.onchange=()=>{if(+first.value>+last.value)last.value=first.value};
 last.onchange=()=>{if(+last.value<+first.value)first.value=last.value};
 lead.onchange=()=>{countIn=lead.checked;checkpoint(true)};
 function apply(range,q){
   loop=range;sectionLabel();closeDialog();seek(q);
 }
 $('#gotoBar').onclick=()=>apply(null,rows[first.value].start);
 $('#applyLoop').onclick=()=>{
   apply({first:+first.value,last:+last.value},rows[first.value].start);play()
 };
 if(loop)$('#removeLoop').onclick=()=>apply(null,beat)
};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)stop()});
window.addEventListener('pagehide',()=>{if(playing)stop()});
$('#hands').onclick=()=>{
 dialog('试听声部','<p>按上、下谱表分手试听。跨谱表乐句以谱面为准。</p>'+['右手','左手','双手'].map((s,i)=>'<button class="'+(i==hand?'primary':'')+'">'+s+'</button>').join(''));
 $$('#body button').forEach((b,i)=>b.onclick=()=>{hand=i;$('#hands span').textContent=b.textContent;closeDialog();seek(beat)})
};
$('#speed').onclick=()=>{
 dialog('练习速度','<label>每分钟 <b id="bpm">'+rate+'</b> 个四分音符<input id="tempo" type="range" min="20" step="0.5" max="200" value="'+rate+'"></label><div class="row"><button>半速</button><button>原速</button><button class="primary">确定</button></div>');
 if(inLove())$('#body').insertAdjacentHTML('afterbegin','<p>设置开头速度。第 33 小节起按 87 → 100 的比例加速。</p>');
 const el=$('#tempo');el.oninput=()=>$('#bpm').textContent=el.value;
 const [half,reset,ok]=$$('#body button');half.onclick=()=>{el.value=current.bpm/2;el.oninput()};reset.onclick=()=>{el.value=current.bpm;el.oninput()};ok.onclick=()=>{rate=current.rate=+el.value;save();closeDialog();seek(beat)}
};
music.onclick=e=>{
 const id=e.target.closest('[data-id]')?.dataset.id,n=notes.find(a=>a.id==id);
 if(!n)return;
 stop();seek(n.t);tone(n.p,.85);
 const f=current.edits?.[id]??n.f;
 const name=current.source?['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'][n.p%12]+(Math.floor(n.p/12)-1):['C','D','E','F','G','A','B'][n.num-1]+({'0':'','1':'♯','-1':'♭','2':'𝄪','-2':'𝄫'})[n.acc]+(n.o+4);
 dialog((n.m=='0'?'弱起':'第 '+n.m+' 小节')+' · '+(n.h?'左手':'右手')+' · '+name,
 (n.tie?'<p>延音线后的音，保持按键即可。</p>':'<p>建议指法，可按手型修改。1 为拇指，5 为小指。</p><div class="row">'+[1,2,3,4,5].map(k=>'<button class="'+(f==k?'primary':'')+'">'+k+'</button>').join('')+'</div><button id="undo">恢复建议指法</button>')+'<button id="from" class="primary">从这里播放</button>');
 $('#from').onclick=()=>{closeDialog();mute();play()};
 function edit(k){current.edits??={};if(k)current.edits[id]=k;else delete current.edits[id];save();closeDialog();draw(scoreData);mark(n,false)}
 $$('#body .row button').forEach(b=>b.onclick=()=>edit(+b.textContent));if($('#undo'))$('#undo').onclick=()=>edit()
};
document.addEventListener('keydown',e=>{
 if(modal.open||['INPUT','TEXTAREA'].includes(e.target.tagName))return;
 if(e.code=='Space'&&!current.file&&e.target.tagName!='BUTTON'){e.preventDefault();play()}
 if(e.key=='Escape'&&compact())sidebar(true)
});
$('#info').onclick=()=>dialog('怎样读这张谱',current.file?'<p>导入的 PDF 和图片按原样显示。可通过右上角的更多菜单修改曲名、记录练习笔记或删除文件。</p>':
 (current.source?'<p>这首练习谱来自校订后的数字。每手只支持一条旋律，简谱按你输入的调号显示。可从更多菜单重新编辑数字。</p>':inLove()?'<p>首调与原谱一致，无点的 1 是 A♭3。切到固定调后，1 是中央 C，音高不变。灰色数字延续前音，无需重复按键。第 33 小节起加速。</p>':'')+
 '<p><b style="color:var(--green)">绿色简谱</b> '+(movable()?'按首调读，1 是降 A。':'按固定唱名读，1 是中央 C。')+'上下点表示升降八度，♯ 和 ♭ 分别升降半音。上下两组数字对应上、下谱表，竖排的音同时弹。</p>'+
 '<p>开启“贴音符”时，绿色数字跟着符头，灰色数字延续前音，时值看五线谱。关闭后简谱上下分行，0 为休止，下划线表示八分、十六分等时值，右侧圆点为附点，短横线表示延长。复杂节奏以五线谱为准。</p>'+
 '<p><b style="color:var(--rust)">橙色圈号</b> 是按音程和手型估算的练习指法，部分乐句已单独编配，未逐音人工审校。点击音符即可试听、修改或从这里练。</p>'+
 '<p>试听使用合成音，按谱面顺序播放一次，不展开反复，不模拟踏板或表情。速度可调。</p><p>'+current.key+(current.sheet?' · '+current.sheet.format+(current.origin?' · <a target="_blank" rel="noreferrer" href="'+mutopiaLink(current.origin)+'">Mutopia 底谱及许可 ↗</a>':''):current.source?' · 自录练习谱':(' · <a href="'+current.url+'" target="_blank" rel="noopener">查看电子底谱</a><br>'+(inLove()?'据你提供的人人钢琴网双手简谱转录':current.id=='bach'?'Mutopia · S. Rojansky 等，CC0':'Humdrum · Craig Stuart Sapp')))+(current.sheet?' · 练习版，时值按常见音符近似显示':current.source?' · 琴页简谱排版':' · Verovio 排版')+'</p>');
$('#more').onclick=()=>{
 const s=current;
 dialog('曲谱与笔记',(s.file||s.sheet?'<label>曲名<input maxlength="80" id="rename" value="'+escapeText(s.title)+'"></label><label>作曲家<input maxlength="40" id="writer" value="'+escapeText(s.author)+'"></label>':'<p>'+escapeText(s.title)+' · '+escapeText(s.author)+'</p>')+'<label>练习笔记<textarea rows="4" id="memo" placeholder="下次从哪一小节开始练？">'+escapeText(s.memo)+'</textarea></label><button class="primary" id="save">保存</button>'+(s.file?'<button id="remove" class="danger">删除这份曲谱</button>':'<button id="print">打印或另存为 PDF</button>'));
 $('#memo').parentElement.insertAdjacentHTML('beforebegin','<div class="row"><label>进度<select id="progressStage"><option value="">未分类</option><option>想练</option><option>练习中</option><option>已掌握</option></select></label><label>标签<input id="tags" maxlength="100" placeholder="例如 夜曲、慢练"></label></div>');
 $('#tags').value=s.tags||'';$('#progressStage').value=s.stage||'';
 $('#body').insertAdjacentHTML('beforeend','<button id="exportOne">导出单曲及已保存的笔记</button><button id="sendOne">云端传谱</button>'+(s.sheet?'<button id="remove" class="danger">删除这份曲谱</button>':''));
 $('#exportOne').onclick=()=>exportItems([s],s.title);
 $('#sendOne').onclick=cloudMenu;
 $('#save').onclick=()=>{s.tags=$('#tags').value;s.stage=$('#progressStage').value;if(s.file||s.sheet){s.title=$('#rename').value.trim()||s.title;s.author=$('#writer').value.trim()||'未知作者';$('h1').textContent=s.title;$('#author').textContent=s.author} s.memo=$('#memo').value;save();refresh();closeDialog()};
 if(s.source){
   $('#body').insertAdjacentHTML('beforeend','<button id="correct">校订数字简谱</button><button id="remove" class="danger">删除这份曲谱</button>');
   $('#correct').onclick=()=>editNumbers(null,s)
 }
 if(!s.file)$('#print').onclick=()=>{stop();clearMark();closeDialog();window.print()};
 if(s.file||s.source||s.sheet)$('#remove').onclick=()=>{dialog('移除曲谱','<p>从本地谱库删除《'+escapeText(s.title)+'》及笔记？原始文件不会受到影响。</p><button class="danger">确认删除</button>');$('#body button').onclick=async()=>{try{stop();await store('delete',s.id);library=library.filter(x=>x!=s);closeDialog();openScore(library[0])}catch{notice('删除失败，请重试')}}};

};
const types={'image/png':'png','image/jpeg':'jpg','image/webp':'webp','application/pdf':'pdf'};
$('#upload').onclick=importMenu;
$('#discover').onclick=()=>searchScores($('#search').value);
$('#scoreFile').onchange=e=>{
 const file=e.target.files[0];e.target.value='';
 if(file)loadScore(()=>file)
};
$('#scanFile').onchange=e=>{
 const file=e.target.files[0];e.target.value='';
 if(file)editNumbers(file)
};
$('#files').onchange=async e=>{
 const added=[];
 for(const file of e.target.files){
 if(!types[file.type])continue;
 const s={id:(crypto.randomUUID?.()||Array.from(crypto.getRandomValues(new Uint8Array(18)),b=>b.toString(16).padStart(2,'0')).join('')),type:types[file.type],title:file.name.replace(/\.[^.]+$/,''),author:'未知作者',file};
 try{await store('put',s);library.push(s);added.push(s)}catch{notice('导入失败，请检查本地存储空间。');break}
 }
 e.target.value='';if(added.length){$('#stage').value='';filter='mine';$('#search').value='';openScore(added[0]);notice('已导入 '+added.length+' 份曲谱')}else notice('没有导入文件，请检查格式和浏览器存储权限。')
};
function dataURL(blob){return new Promise((ok,fail)=>{const f=new FileReader();f.onload=()=>ok(f.result);f.onerror=fail;f.readAsDataURL(blob)})}
$('#manage').onclick=()=>{
 dialog('谱库设置','<p>收藏、笔记、指法和导入的乐谱仅保存在当前浏览器。在换设备、移动网页或清除浏览器数据前，请先导出备份。</p><button class="primary" id="backup">导出完整备份</button><button id="load">导入单曲或完整备份</button><button id="cloud">云端传谱</button><p>在另一台设备打开同一份琴页网页后，导入备份即可迁移。相同曲目的本地记录将被备份覆盖。</p>');
 $('#cloud').onclick=cloudMenu;
 $('#load').onclick=()=>$('#restore').click();
 $('#backup').onclick=()=>exportItems(library,'琴页备份')
};
async function exportItems(list,name){
 try{
 const items=await Promise.all(list.map(async s=>({...s,file:s.file?await dataURL(s.file):undefined})));
 const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([JSON.stringify({version:'qin-1',items})],{type:'application/json'}));link.download=name+'-'+Date.now()+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);closeDialog()
 }catch{closeDialog();notice('导出失败，请检查可用空间。')}
}
$('#restore').onchange=async e=>{
 try{restoreRecords(JSON.parse(await e.target.files[0].text()))}
 catch{closeDialog();notice('无法读取文件，请选择琴页导出的 JSON 备份。')}finally{e.target.value=''}
};
function restoreRecords(data){
 if(data.version!='qin-1'||!Array.isArray(data.items)||!data.items.length||data.items.some(s=>typeof s?.id!=='string'))throw Error();
 const restored=data.items.map(s=>{
 const base=catalog.find(c=>c.id===s.id);let r;
 if(base){const {data,...meta}=base;r=meta}
 else if(s.sheet){
   r=Scores.record(s.id,s.title,s.author,s.sheet);
   if(discovery.some(d=>d.id===s.origin))r.origin=s.origin
 }
 else if(s.source)r=importedScore(s.id,s.title,s.source);
 else{
 const match=/^data:(image\/png|image\/jpeg|image\/webp|application\/pdf);base64,/.exec(s.file);
 if(!match||!/^[a-f0-9-]{36}$/.test(s.id))throw Error();
 const file=new Blob([Uint8Array.from(atob(s.file.slice(match[0].length)),c=>c.charCodeAt(0))],{type:match[1]});
 r={id:s.id,title:String(s.title),author:String(s.author),file,type:types[file.type]}
 }
 r.fixed=!!s.fixed;r.memo=String(s.memo||'');r.liked=!!s.liked;r.rate=Number.isInteger(s.rate*2)&&typeof s.rate=='number'&&s.rate>=20&&s.rate<=200?s.rate:r.bpm;
 r.tags=String(s.tags||'').slice(0,100);r.stage=['想练','练习中','已掌握'].includes(s.stage)?s.stage:'';
 if((base||r.source||r.sheet)&&s.practice?.version===1){
  const {measure,offset,hand,from,to,countIn}=s.practice;
  r.practice={version:1,measure,offset,hand,from,to,countIn}
 }
 r.edits=Object.fromEntries(Object.entries(s.edits||{}).filter(([k,v])=>/^note-[\w-]+$/.test(k)&&[1,2,3,4,5].includes(v)));return r
 });
 const collisions=restored.filter(r=>library.some(s=>s.id===r.id));
 dialog('合并备份','<p>'+escapeText(restored.length===1?restored[0].title:'')+'</p><p>将导入 '+restored.length+' 份记录，其中 '+collisions.length+' 份会覆盖同一编号的本地记录，包括笔记、指法和练习进度。其他曲谱保留。</p><button class="primary">确认合并</button>');
 $('#body button').onclick=async()=>{try{
 await new Promise((ok,fail)=>{const tx=db.transaction('items','readwrite');restored.forEach(r=>tx.objectStore('items').put(r));tx.oncomplete=ok;tx.onabort=fail});if(restored.length===1)history.replaceState(null,'','#'+restored[0].id);location.reload()
 }catch{closeDialog();notice('未能导入备份，请检查存储空间。')}}
}
async function init(){
 sidebar(compact());
 let records=[];
 try{
 db=await new Promise((ok,fail)=>{const req=indexedDB.open('QinYe1',1);req.onupgradeneeded=()=>req.result.createObjectStore('items',{keyPath:'id'});req.onsuccess=()=>ok(req.result);req.onerror=fail});
 records=await store('getAll')
 }catch{notice('当前浏览器未开启本地存储，只能临时阅谱。')}
 library=catalog.map(({data,...s})=>({...records.find(r=>r.id==s.id),...s})).concat(records.filter(r=>r.file||r.source||r.sheet));
 const linked=()=>library.find(s=>s.id===location.hash.slice(1));
 window.onhashchange=()=>{if(linked())openScore(linked())};
 await openScore(linked()||library.slice().sort((a,b)=>(b.last||0)-(a.last||0))[0]);
 if(inLove())$('.piece[aria-current=true]')?.scrollIntoView({block:'nearest'})
}
init().catch(e=>{console.error(e);music.textContent='乐谱加载失败，请使用新版 Edge、Chrome 或 Safari 打开，也可直接阅读 PDF 文件。'});
