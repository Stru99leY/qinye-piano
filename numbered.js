// Validated numeric notation, expressed in quarter-note beats. No uploaded markup enters SVG.
const numbered=(()=>{
 const keys={'C':60,'D♭':61,'D':62,'E♭':63,'E':64,'F':65,'G♭':66,'G':67,'A♭':56,'A':57,'B♭':58,'B':59};
 const steps=[0,2,4,5,7,9,11];
 const meters={'4/4':4,'3/4':3,'2/4':2,'6/8':3};
 function parse(text,hand,len,root){
   const name=hand?'左手':'右手';
   if(typeof text!=='string'||text.length>10000)throw Error(name+'输入过长，请分段练习。');
   const clean=text.replace(/[｜丨]/g,'|').replace(/[’′]/g,"'").replace(/，/g,',').replace(/♯/g,'#').replace(/♭/g,'b').replace(/[—–]/g,'-').trim().replace(/^\|+|\|+$/g,'');
   if(!clean)return [];
   const bars=[];
   let previous,attack;
   for(const part of clean.split('|')){
     let q=0,bar=[];
     const commit=()=>{
       if(q!==len)throw Error(name+'第 '+(bars.length+1)+' 小节为 '+q+' 拍，需要 '+len+' 拍（按四分音符计）。请核对横线、附点和小节线。');
       bars.push(bar);q=0;bar=[]
     };
     let rest=part.replace(/\s+/g,'');
     while(rest){
       if(!clean.includes('|')&&q===len)commit();
       const tied=rest.startsWith('~');
       if(tied)rest=rest.slice(1);
       const match=/^([#b]?)([0-7])('{1,2}|,{1,2})?(\/{1,2})?(\.)?(-{1,3})?/.exec(rest);
       if(!match)throw Error(name+'第 '+(bars.length+1)+' 小节无法识别 “'+rest.slice(0,8)+'”。');
       const [,sign,value,oct='',flags='',dot,hold='']=match;
       if((hold&&(dot||flags))||(value==='0'&&(oct||sign)))throw Error('请检查 '+match[0]+' 的时值和音高符号。');
       const dur=(dot?1.5:1)/2**flags.length+hold.length;
       const t=bars.length*len+q;
       const n={m:String(bars.length+1),h:hand,t,end:t+dur,d:dur>=4?1:dur>=2?2:4*2**flags.length,dot:!!dot||dur===3,
         id:'note-j'+hand+'-'+bars.length+'-'+bar.length};
       if(value!=='0'){
         const o=oct.length*(oct.includes(',')?-1:1),acc=sign==='#'?1:sign==='b'?-1:0;
         const p=root+steps[value-1]+o*12+acc;
         if(p<21||p>108)throw Error(match[0]+' 超出钢琴音域。');
         Object.assign(n,{num:+value,o,acc,p});
       }
       if(tied){
         if(!n.p||previous?.p!==n.p)throw Error(name+'第 '+n.m+' 小节的 ~ 只能延续前一个同音。');
         n.tie=true;attack.end=n.end
       }else attack=n;
       previous=n;
       bar.push(n);q+=dur;rest=rest.slice(match[0].length)
     }
     commit()
   }
   return bars
 }
 // Minimize changes of hand position, preferring the thumb for a crossing.
 function fingers(list,hand){
   let pairs=[{cost:0,f:0}],last;
   for(const n of list.filter(n=>n.p&&!n.tie)){
     const delta=last?(n.p-last.p)*(hand?-1:1):0;
     const prev=pairs;
     pairs=[1,2,3,4,5].map(f=>{
       const best=prev.map(a=>{
         const diff=f-a.f;
         const change=!last?0:!delta?(diff?3:0):Math.abs(delta)>10?1:
           !diff?7:diff*delta>0?Math.abs(delta-diff*1.9)*.6:
           ((delta>0?f:a.f)===1?2.4:8);
         return {cost:a.cost+change+.12*Math.abs(f-3),f,n,prev:a}
       }).sort((a,b)=>a.cost-b.cost)[0];
       return best
     });
     last=n
   }
   for(let a=pairs.sort((a,b)=>a.cost-b.cost)[0];a.n;a=a.prev)a.n.f=a.f
 }
 function compile(source){
   if(typeof source!=='object'||!source||!Object.hasOwn(keys,source.key)||!Object.hasOwn(meters,source.meter))throw Error('请选择调号和拍号。');
   const {key,meter}=source,root=keys[key],len=meters[meter];
   const bpm=Number(source.bpm);
   if(!Number.isInteger(bpm)||bpm<20||bpm>200)throw Error('速度应为 20 到 200 的整数。');
   const hands=[source.right,source.left].map((s,i)=>parse(s,i,len,root));
   if(!hands[0].length)throw Error('请填写右手旋律。');
   if(hands[1].length&&hands[1].length!==hands[0].length)throw Error('两手小节数不一致，请补齐休止符或留空左手。');
   if(hands[0].length>160)throw Error('请分段导入，每次不超过 160 小节。');
   hands.forEach((bars,i)=>fingers(bars.flat(),i));
   const bars=hands[0].map((right,i)=>right.concat(hands[1][i]||[]));
   if(bars.some(b=>!b.some(n=>n.p)))throw Error('暂不支持整小节双手休止，请分段录入。');
   if(bars.flat().length>2400)throw Error('音符过多，请分段导入。');
   const systems=[];
   for(let i=0;i<bars.length;){
     let end=i,weight=0;
     while(end<bars.length&&end<i+4){
       const next=new Set(bars[end].map(n=>n.t)).size+1;
       if(end>i&&weight+next>21)break;
       end++;weight+=next
     }
     systems.push(engrave(bars.slice(i,end),meter,!!hands[1].length,key));
     i=end
   }
   return {score:{systems,defs:''},meta:{key,meter,bpm,duration:bars.length*len,author:'简谱导入',en:'数字简谱',opus:bars.length+' 小节',tempo:'练习速度'}}
 }
 const glyph=(x,y,num,size=800)=>'<text x="'+x+'" y="'+y+'" style="font: '+size+'px Leipzig">&#x'+num+';</text>';
 const path=(x,y,end,z,stroke=14)=>'<path d="M'+x+' '+y+' L'+end+' '+z+'" stroke-width="'+stroke+'" fill="none"/>';
 function engrave(bars,meter,both,key){
   let svg='<g class="system">',notes=[],x=1530;
   const slots=bars.map(bar=>[...new Set(bar.map(n=>n.t))].sort((a,b)=>a-b));
   const unit=12750/slots.reduce((sum,s)=>sum+s.length+1,0);
   const bases=both?[1100,3240]:[1100];
   for(const [i,base] of bases.entries()){
     svg+='<g class="clef">'+glyph(70,base-(i?600:200),i?'E062':'E050')+'</g>';
     svg+='<g class="meterSig">'+meter.split('/').map((v,i)=>[...v].map((d,j)=>glyph(900+(j-(v.length-1)/2)*345,base-400+i*400,'E08'+d)).join('')).join('')+'</g>'
   }
   svg+=path(0,300,0,bases.at(-1),26);
   bars.forEach((bar,i)=>{
     const edge=Math.round(x+unit*(slots[i].length+1));
     svg+='<g class="measure">';
     for(const [hand,base] of bases.entries()){
       const written=new Map();
       svg+='<g class="staff">';
       for(let j=0;j<5;j++)svg+=path(i?Math.round(x):0,base-j*200,edge,base-j*200,16);
       for(const n of bar.filter(n=>n.h===hand)){
         const px=n.x=Math.round(x+unit*(slots[i].indexOf(n.t)+.52));
         notes.push(n);
         if(!n.p){
           n.y=base-400;
           svg+=glyph(px-115,n.y,{1:'E4E3',2:'E4E4',4:'E4E5',8:'E4E6',16:'E4E7'}[n.d]);
           if(n.dot)svg+='<circle cx="'+(px+210)+'" cy="'+(n.y-100)+'" r="35"/>';
           continue
         }
         const pc=n.p%12,flat=key.includes('♭')||key==='F'||n.acc===-1;
         const di=flat?steps.findIndex(v=>v>=pc):steps.findLastIndex(v=>v<=pc);
         const step=(Math.floor(n.p/12)-5)*7+di,acc=pc-steps[di];
         const y=n.y=base-100*(step-(hand?-10:2));
         const down=y<=base-400;
         svg+='<g class="note" data-id="'+n.id+'">';
         if((written.get(step)||0)!==acc)svg+='<g class="accid">'+glyph(px-360,y,acc===1?'E262':acc===-1?'E260':'E261',690)+'</g>';
         written.set(step,acc);
         for(let ly=base+200;ly<=y;ly+=200)svg+=path(px-184,ly,px+184,ly,20);
         for(let ly=base-1000;ly>=y;ly-=200)svg+=path(px-184,ly,px+184,ly,20);
         svg+=glyph(px-121,y,n.d===1?'E0A2':n.d===2?'E0A3':'E0A4');
         if(n.d>1){
           const sx=px+(down?-112:112),sy=y+(down?700:-700);
           svg+='<g class="stem">'+path(sx,y,sx,sy,24)+'</g>';
           if(n.d>=8)svg+='<g class="flag">'+glyph(sx,sy,n.d===8?(down?'E241':'E240'):(down?'E243':'E242'))+'</g>'
         }
         if(n.dot)svg+='<g class="dots"><circle cx="'+(px+(n.d>=8&&!down?410:220))+'" cy="'+(y%200===base%200?y-100:y)+'" r="34"/></g>';
         svg+='</g>'
       }
       svg+='</g>'
     }
     svg+='<g class="barLine">'+path(edge,300,edge,bases.at(-1),22)+'</g></g>';
     x=edge
   });
   return {notes,svg:svg+'</g>'}
 }
 return {compile,keys,meters,engrave,fingers};
})();
