let pdfModule;
async function openPDF(file){
 if(!pdfModule)pdfModule=(async()=>{
   async function script(encoded){
     const gz=new Blob([Uint8Array.from(atob(encoded),c=>c.charCodeAt(0))]);
     const data=await new Response(gz.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
     return URL.createObjectURL(new Blob([data],{type:'text/javascript'}))
   }
   const lib=await import(await script('/*PDF_MODULE*/'));
   lib.GlobalWorkerOptions.workerSrc=await script('/*PDF_WORKER*/');
   return lib
 })();
 const lib=await pdfModule;
 return lib.getDocument({data:await file.arrayBuffer(),isEvalSupported:false,enableXfa:false,useWasm:false,maxImageSize:30000000}).promise
}
const newScoreId=()=>crypto.randomUUID?.()||Array.from(crypto.getRandomValues(new Uint8Array(18)),b=>b.toString(16).padStart(2,'0')).join('');
function importedScore(id,title,source){
 if(!/^[a-f0-9-]{36}$/.test(id))throw Error('曲谱编号无效');
 const {meta}=numbered.compile(source);
 const {key,meter,bpm,right,left}=source;
 return {id,title:String(title||'我的练习曲').slice(0,80),...meta,source:{key,meter,bpm:+bpm,right,left}}
}
function importMenu(){
 dialog('导入曲谱','<button class="primary" id="scanOpen">识别截图或 PDF 中的简谱</button>'+
 '<button id="typeOpen">粘贴或输入数字简谱</button><button id="originalOpen">直接收藏 PDF 或图片</button>'+
 '<p>识别在当前设备完成。原件收藏会保留文件，三合一谱只保存校对过的数字。</p>'+
 '<button id="findScores">找曲谱 ↗</button>');
 $('#originalOpen').onclick=()=>{closeDialog();$('#files').click()};
 $('#typeOpen').onclick=()=>editNumbers();
 $('#scanOpen').onclick=()=>$('#scanFile').click();
 $('#findScores').onclick=searchScores
}
function searchScores(){
 dialog('找曲谱','<label>曲名或作者<input id="querySong" maxlength="90" placeholder="例如 July In Love"></label>'+
 '<div id="songLinks"></div><p>输入曲名后点链接，在新窗口搜索。找原调、双手、完整版本，核对调号和首行旋律。请遵守来源网站的使用条件。</p><button id="backImport">回到导入</button>');
 const show=()=>{
   const q=$('#querySong').value.trim();
   const choices=[
     ['人人钢琴网','双手简谱 / 流行钢琴','everyonepiano.cn','https://www.everyonepiano.cn/Music-2178.html','双手简谱'],
     ['IMSLP','古典原谱 / 多版本对照','imslp.org','https://imslp.org/wiki/Category:Composers','piano'],
     ['Mutopia','古典排印谱 / MIDI','mutopiaproject.org','https://www.mutopiaproject.org/','piano']
   ];
   $('#songLinks').innerHTML=choices.map(([name,tag,site,home,term])=>'<a target="_blank" rel="noreferrer" href="'+(q?'https://www.bing.com/search?q='+encodeURIComponent('site:'+site+' '+q+' '+term):home)+'"><b>'+name+' ↗</b><br>'+tag+'</a>').join('')
 };
 show();$('#querySong').oninput=show;$('#backImport').onclick=importMenu
}
async function editNumbers(file,existing){
 const s=existing?.source;
 const opts=(list,pick)=>Object.keys(list).map(v=>'<option'+(v===pick?' selected':'')+'>'+v+'</option>').join('');
 dialog(existing?'校订数字简谱':'简谱转三合一 · 试用',
 '<div class="scoreFields"><label>曲名<input id="jTitle" maxlength="80" placeholder="我的练习曲"></label>'+
 '<label>1 =<select id="jKey">'+opts(numbered.keys,s?.key)+'</select></label><label>拍号<select id="jMeter">'+opts(numbered.meters,s?.meter)+'</select></label>'+
 '<label>速度<input id="jSpeed" type="number" min="20" max="200" value="'+(s?.bpm||80)+'"></label></div>'+
 '<div id="scanArea" hidden><div class="row"><label id="pageField">页码<select id="pageNo" aria-label="选择 PDF 页"></select></label>'+
 '<button id="assignHands">上下行分手</button><button id="skipAll">全部忽略</button><button id="appendRows" class="primary">追加所选谱行</button></div>'+
 '<p id="scanMsg" role="status"></p><div id="scanLines"></div></div>'+
 '<p class="syntax">1–7 音高　0 休止　1\' 高八度　1, 低八度　#1 升　b3 降<br>1 一拍　1/ 半拍　1// 四分之一拍　1. 附点　- 延一拍　~1 延续同音　| 小节</p>'+
 '<label>右手 · 旋律<textarea id="jRight" rows="2" placeholder="1 1 5 5 | 6 6 5 -"></textarea></label>'+
 '<label>左手 · 可留空<textarea id="jLeft" rows="2" placeholder="1, 5, 3 5, | 4, 1 5, -"></textarea></label>'+
 '<p id="jError" role="alert"></p><div class="row"><button id="jExample">填入示例</button><button class="primary" id="jSave">'+(existing?'保存校订':'生成练习谱')+'</button></div>'+
 '<p>每手一条旋律。请核对升降、八度、节奏及连线，指法仅为建议。'+(existing?'修改旋律会重置本曲指法修改和练习位置。':'')+'</p>');
 const container=$('#body'),right=$('#jRight'),left=$('#jLeft');
 $('#jTitle').value=existing?.title||file?.name.replace(/\.[^.]+$/,'')||'';
 right.value=s?.right||'';left.value=s?.left||'';
 $('#jExample').onclick=()=>{
   if((right.value||left.value)&&!confirm('用示例替换编辑框中的两行数字？'))return;
   $('#jKey').value='C';$('#jMeter').value='4/4';
   right.value='1 1 5 5 | 6 6 5 - | 4 4 3 3 | 2 2 1 -';
   left.value='1, 5, 3 5, | 4, 1 5, - | 4, 1 3, 5, | 5, 7, 1 -';
   if(!$('#jTitle').value)$('#jTitle').value='小星星 · 练习片段'
 };
 $('#jSave').onclick=async()=>{
   const err=$('#jError');err.textContent='';
   try{
     const source={key:$('#jKey').value,meter:$('#jMeter').value,bpm:+$('#jSpeed').value,right:right.value,left:left.value};
     const item=importedScore(existing?.id||newScoreId(),$('#jTitle').value.trim(),source);
     if(existing){
       item.memo=existing.memo;item.liked=existing.liked;
       if(['key','meter','right','left'].every(k=>source[k]===s[k])){item.edits=existing.edits;item.practice=existing.practice}
       stop()
     }
     $('#jSave').disabled=true;
     await store('put',item);
     if(existing)library[library.indexOf(existing)]=item;else library.push(item);
     closeDialog();filter='mine';$('#search').value='';await openScore(item)
   }catch(e){err.textContent=e.message||'请检查谱面和存储空间';err.scrollIntoView({block:'nearest'});if($('#jSave'))$('#jSave').disabled=false}
 };
 if(!file)return;
 const area=$('#scanArea'),msg=$('#scanMsg'),lines=$('#scanLines'),page=$('#pageNo');
 area.hidden=false;msg.textContent='在本机读取谱面…';
 let pdf,img,serial=0;
 const active=()=>modal.open&&container.contains(area);
 modal.addEventListener('close',()=>{pdf?.destroy();img?.close()},{once:true});
 const append=()=>{
   for(const row of lines.children){
     const target=[right,left][row.querySelector('select').value];
     if(!target)continue;
     const text=row.querySelector('textarea').value.trim();
     if(text)target.value+=(target.value.trim()?' |\n':'')+text;
     row.querySelector('select').value='skip'
   }
   right.scrollIntoView({block:'nearest'})
 };
 $('#appendRows').onclick=append;
 $('#assignHands').onclick=()=>Array.from(lines.children).forEach((row,i)=>row.querySelector('select').value=i%2);
 $('#skipAll').onclick=()=>Array.from(lines.children).forEach(row=>row.querySelector('select').value='skip');
 async function render(){
   const job=++serial;
   lines.replaceChildren();msg.textContent='正在识别数字、上下点和时值线…';
   try{
     const p=pdf?await pdf.getPage(+page.value):null;
     if(!active()||job!==serial)return;
     const {width,height}=p?p.getViewport({scale:1}):img;
     const scale=Math.min(2000/width,3400/height,p?6:2);
     const c=document.createElement('canvas');c.width=Math.ceil(width*scale);c.height=Math.ceil(height*scale);
     const g=c.getContext('2d',{willReadFrequently:true});
     g.fillStyle='white';g.fillRect(0,0,c.width,c.height);
     if(p)await p.render({canvasContext:g,viewport:p.getViewport({scale})}).promise;
     else g.drawImage(img,0,0,c.width,c.height);
     if(!active()||job!==serial)return;
     const found=scanDigits(c);
     msg.textContent=found.length?'识别到 '+found.length+' 行。对照原图校订，双手谱可点「上下行分手」。换页前先追加，调号和速度需手动选。':'未找到清晰的数字行。请选择有简谱的页，或裁出一行清晰的白底简谱后重试。';
     for(const [i,r] of found.entries()){
       const line=document.createElement('div');
       line.innerHTML='<canvas></canvas><div class="row"><select aria-label="第 '+(i+1)+' 行手别"><option value="0">右手</option><option value="1">左手</option><option value="skip">忽略</option></select><textarea rows="2" aria-label="第 '+(i+1)+' 行识别草稿"></textarea></div>';
       const strip=line.querySelector('canvas');strip.width=c.width;strip.height=r.bottom-r.top;
       strip.getContext('2d').drawImage(c,0,-r.top);
       line.querySelector('textarea').value=r.text;
       const check=document.createElement('small');
       const input=line.querySelector('textarea');
       line.append(check);
       const validate=()=>{
         try{
           const {meta}=numbered.compile({key:$('#jKey').value,meter:$('#jMeter').value,bpm:80,right:input.value,left:''});
           check.textContent=meta.opus+' · 拍数正确，请核对音高';
           check.style.color='var(--green)'
         }catch(e){
           check.textContent=e.message.replace(/^右手/,'本行');
           check.style.color='var(--rust)'
         }
       };
       input.oninput=validate;validate();
       lines.append(line)
     }
     $('#jMeter').onchange=$('#jKey').onchange=()=>lines.querySelectorAll('textarea').forEach(el=>el.oninput());
   }catch(e){msg.textContent='读取失败，请换页或使用谱行截图。';console.warn(e.message)}
 }
 try{
   if(file.size>32*1024*1024)throw Error('文件过大，请截取部分页面。');
   if(file.type==='application/pdf'||/\.pdf$/i.test(file.name)){
     pdf=await openPDF(file);if(!active()){pdf.destroy();return}
     for(let i=1;i<=Math.min(pdf.numPages,1000);i++)page.add(new Option(i+' / '+pdf.numPages,i));
     page.onchange=render
   }else{
     $('#pageField').hidden=true;
     img=await createImageBitmap(file);if(!active()){img.close();return}
   }
   await render()
 }catch(e){msg.textContent='无法打开，请试用清晰的 PNG 或 JPG 截图。';console.warn(e.message)}
}
