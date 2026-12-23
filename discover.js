const discovery=/*DISCOVERY*/;
const mutopiaLink=id=>'https://www.mutopiaproject.org/cgibin/piece-info.cgi?id='+id;
const midiLink=s=>'https://www.mutopiaproject.org/ftp/'+s.path;
const works=[
 [2178,'In Love','July'],[5560,'雨的印记 · Kiss the Rain','Yiruma 李闰珉'],
 [5150,'你的心河 · River Flows in You','Yiruma 李闰珉'],[9266,'你离开的真相 · The Truth That You Leave','Pianoboy'],
 [1500,'花舞 · Flower Dance','DJ Okawari'],[370,'情书 · Luv Letter','DJ Okawari'],
 [5538,'梦中的婚礼 · 改编版','理查德·克莱德曼'],[450,'秋日私语 · A Comme Amour','理查德·克莱德曼'],
 [45,'水边的阿狄丽娜 · Ballade for Adeline','理查德·克莱德曼'],[31,'卡农 · Canon','帕赫贝尔'],
 [1436,'千与千寻 · One Summer’s Day','久石让'],[10392,'菊次郎的夏天 · Summer','久石让'],
 [9396,'天空之城','久石让'],[12488,'圣诞快乐劳伦斯先生 · Merry Christmas Mr Lawrence','坂本龙一'],
 [83,'千与千寻 · Always with Me','木村弓']
];
const norm=s=>String(s).normalize('NFD').toLowerCase().replace(/[^\p{Letter}\p{Number}]/gu,'');
function searchScores(query='',scope='all'){
 dialog('找谱','<input id="querySong" aria-label="曲名、作曲家或网址" placeholder="搜曲名、作曲家，或粘贴乐谱直链" maxlength="1800">'+
 '<div class="row" id="kinds"><button data-kind="all">全部</button><button data-kind="direct">直接加入</button><button data-kind="scan">需取谱</button><button data-kind="mine">谱库中</button></div>'+
 '<div id="hits"></div><p>继续在站外找谱</p><div id="songLinks"></div><p>请按来源许可获取曲谱。拿到文件后，可导入 MusicXML、MXL、MIDI，或识别简谱图片和 PDF。</p><button id="backImport">回到导入</button>');
 const input=$('#querySong');input.value=query;
 const show=()=>{
   const q=input.value.trim(),words=q.split(/\s+/).map(norm);
   const sources=[['人人钢琴网','everyonepiano.cn','双手简谱'],['IMSLP','imslp.org','piano'],['Mutopia','mutopiaproject.org','piano']];
   $('#songLinks').innerHTML=/^https?:/i.test(q)?'':sources.map(([name,site,term])=>'<a target="_blank" rel="noreferrer" href="'+(q?'https://www.bing.com/search?q='+encodeURIComponent('site:'+site+' '+q+' '+term):'https://'+(site==='imslp.org'?'':'www.')+site+'/')+'">'+name+' ↗</a>').join('');
   $$('#kinds button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.kind===scope));
   const actions=[];
   function action(label,fn){
     return '<button data-run="'+(actions.push(fn)-1)+'">'+label+'</button>'
   }
   const hits=[];
   function row(kind,title,sub,buttons,extra='',url=''){
     const s=norm(title+' '+sub+' '+extra);
     if((scope==='all'||scope===kind)&&(words.every(w=>s.includes(w))||q&&url.split(' ').includes(q))){
       hits.push('<div class="result"><div><b>'+escapeText(title)+'</b><small>'+escapeText(sub)+'</small></div><div>'+buttons()+'</div></div>')
     }
   }
   if(q||scope==='mine')for(const item of library)row('mine',item.title,item.author+' · 已在谱库',()=>action('打开',()=>{closeDialog();openScore(item)}),[item.en,item.tags].join(' '));
   for(const s of discovery){
     const online=location.protocol==='https:',ready=s.data||online;
     const title=s.cn||s.name;
     row(ready?'direct':'scan',title,s.writer+' · '+s.opus+' · '+s.bars+' 小节 · '+(s.data?'离线可用':online?'联网 MIDI':'需下载 MIDI'),()=>{
       const item=library.find(v=>v.origin===s.id);
       if(item)return action('已加入 · 打开',()=>{closeDialog();openScore(item)});
       return ready?action('预览',()=>openEdition(s,q,scope)):'<a href="'+midiLink(s)+'" target="_blank" rel="noreferrer">下载 ↗</a>'+action('导入',()=>$('#scoreFile').click())
     },s.name+' '+s.author+' Mutopia '+s.id,mutopiaLink(s.id)+' '+midiLink(s))
   }
   for(const [id,name,author] of works){
     const url='https://www.everyonepiano.cn/Music-'+id+'.html';
     row('scan',name,author+' · 人人钢琴网 · 需自备截图或 PDF',()=>'<a target="_blank" rel="noreferrer" href="'+url+'">看谱 ↗</a>'+action('识别',()=>$('#scanFile').click()),'',url)
   }
   const direct=/^https:\/\/.+\.(?:mid|midi|xml|musicxml|mxl)(?:[?#].*)?$/i.test(q);
   $('#hits').innerHTML=(direct?action('读取直链并预览',()=>openURL(q)):'')+(hits.join('')||'<p>目录里暂时没找到。可用下方站点搜索，或直接选择本地文件。</p>')+'<button id="pickOther">选择本地曲谱</button>';
   $('#pickOther').onclick=importMenu;
   $('#hits').onclick=e=>{const b=e.target.closest('[data-run]');if(b)actions[b.dataset.run]()};
   $('#hits').scrollTop=0
 };
 input.oninput=show;$('#backImport').onclick=importMenu;
 $$('#kinds button').forEach(b=>b.onclick=()=>{scope=b.dataset.kind;show()});show()
}
async function loadScore(getFile,song,back=importMenu){
 dialog('读取曲谱','<p id="pending">正在解析乐谱…</p>');
 const el=$('#pending');
 try{
   const file=await getFile(),result=await Scores.decode(file,song?.pickup);
   if(!modal.open||!el.isConnected)return;
   const item=Scores.record(newScoreId(),song?.cn||song?.name||result.title||file.name.replace(/\.[^.]*$/,''),song?.writer||result.author,result.sheet);
   if(song)item.origin=song.id;
   previewScore(item,back,song)
 }catch(e){
   if(!modal.open||!el.isConnected)return;
   dialog('暂时无法导入','<p role="alert">'+escapeText(e.message)+'</p><p>可以先下载文件，再从本机导入。</p>'+(song?'<a href="'+midiLink(song)+'" target="_blank" rel="noreferrer">下载 MIDI ↗</a>':'')+'<button id="retryFile">选择文件</button><button id="goBack">返回</button>');
   $('#goBack').onclick=back;$('#retryFile').onclick=()=>$('#scoreFile').click()
 }
}
async function downloadScore(url,name,external=false){
 let res;
 try{res=await fetch(url,{signal:AbortSignal.timeout(18000),redirect:'error',credentials:external?'omit':'same-origin',referrerPolicy:'no-referrer'})}catch{}
 if(!res?.ok)throw Error('网站没有允许直接读取，或网络暂不可用。');
 const reader=res.body.getReader(),parts=[];let size=0;
 while(true){
   const {done,value}=await reader.read();if(done)break;
   if((size+=value.length)>6*1024*1024){await reader.cancel();throw Error('文件超过 6 MB')}
   parts.push(value)
 }
 return new File(parts,name)
}
function openURL(q){
 loadScore(()=>{
   const u=new URL(q);if(u.username||u.password)throw Error('请使用不含密码的链接');
   return downloadScore(u.href,decodeURIComponent(u.pathname.split('/').pop()),true)
 },null,()=>searchScores(q))
}
function openEdition(song,q,scope){
 const name=song.id+'.mid';
 loadScore(()=>song.data?new File([Uint8Array.from(atob(song.data),v=>v.charCodeAt(0))],name):downloadScore('/api/index?midi='+song.id,name),song,()=>searchScores(q,scope))
}
function previewScore(item,back,song){
 stop();
 const s=item.sheet,old=library.find(v=>v.sheet&&(norm(v.title)===norm(item.title)||JSON.stringify(v.sheet.events)===JSON.stringify(s.events)));
 const sys=Scores.layout(s).systems[0];
 dialog('预览练习谱','<div class="row"><label>曲名<input id="workName" maxlength="100"></label><label>作曲家<input id="workAuthor" maxlength="80"></label></div>'+
 '<small>'+s.format+'　'+(s.starts.length-1)+' 小节　'+s.meter+'　♩ = '+s.bpm+'</small>'+
 '<div id="excerpt"><svg></svg></div><p>'+(s.format==='MIDI'?'按音轨或音高估算左右手，首个速度贯穿全曲。':'保留音高、谱表与单指指法，省略装饰音。')+'复杂节奏近似显示，指法请按手型校对。</p>'+
 (song?'<small><a target="_blank" rel="noreferrer" href="'+mutopiaLink(song.id)+'">Mutopia 原谱 ↗</a> · '+escapeText(song.license)+'</small>':'')+
 (old?'<p>已有同名或相同谱面《'+escapeText(old.title)+'》，另存不会覆盖笔记。</p><button id="oldScore">打开已有版本</button>':'')+
 '<p role="alert" id="addError"></p><div class="row"><button id="goBack">返回</button><button id="audition">试听开头</button><button class="primary" id="keep">'+(old?'另存新版':'加入谱库')+'</button></div>');
 $('#workName').value=item.title;$('#workAuthor').value=item.author;
 const svg=$('#excerpt svg');svg.innerHTML=sys.svg;
 const box=svg.querySelector('.system').getBBox(),stacks=new Map();
 let a=box.y-200,b=box.y+box.height+200,marks='';
 for(const n of sys.notes){
   const key=n.h+'_'+n.x,i=stacks.get(key)||0;stacks.set(key,i+1);
   const y=n.h?box.y+box.height+520+i*1220:box.y-520-i*1220;
   a=Math.min(a,y-840);b=Math.max(b,y+840);marks+=digit(n,y,true)
 }
 svg.insertAdjacentHTML('beforeend',marks);svg.setAttribute('viewBox','-100 '+a+' 14700 '+(b-a));
 const leave=()=>{mute();modal.removeEventListener('close',leave)};
 modal.addEventListener('close',leave);
 $('#goBack').onclick=()=>{leave();back()};
 if(old)$('#oldScore').onclick=()=>{closeDialog();openScore(old)};
 $('#audition').onclick=()=>{
   mute();const first=s.events.find(e=>e[3])[1];
   for(const [,t,d,p,h,,tie] of s.events){
     const delay=(t-first)*60/s.bpm;if(delay>=7)break;
     if(p&&!tie)tone(p,Math.min(7-delay,d*60/s.bpm),delay,h?.075:.105)
   }
 };
 const keep=$('#keep');
 keep.onclick=async()=>{
   keep.disabled=true;leave();
   item.title=$('#workName').value.trim()||item.title;item.author=$('#workAuthor').value.trim()||item.author;
   try{await store('put',item)}catch{keep.disabled=false;$('#addError').textContent='保存失败，请检查本地空间。';return}
   library.push(item);closeDialog();filter='mine';$('#stage').value='';$('#search').value='';await openScore(item)
 }
}
