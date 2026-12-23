// Sessions stay in memory. Every upload is a new personal snapshot.
let cloudConfig,session;
const rest='/rest/v1/qinye_scores';
async function cloudRequest(path,method='GET',data){
 const headers={apikey:cloudConfig.key};
 if(session)headers.Authorization='Bearer '+session.access_token;
 if(data)headers['Content-Type']=data instanceof Blob?data.type:'application/json';
 const r=await fetch(cloudConfig.url+path,{headers,method,body:data instanceof Blob?data:JSON.stringify(data),
   credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(60000)});
 if(!r.ok){
   if(r.status===401)session=null;
   const msg=(await r.json().catch(()=>({}))).message;
   throw Error(r.status===401?'登录已过期，请重新打开云端传谱。':r.status===429?'尝试过于频繁，请稍后再试。':msg||'请检查邮箱、密码及网络连接。')
 }
 return r
}
async function cloudMenu(){
 stop();
 if(location.protocol!=='https:'){
   dialog('云端传谱','<p>云端传谱需要配置好的 HTTPS 站点。离线版和局域网版可以用单曲文件传到平板，再从「导入曲谱」打开。</p><button id="offlineOne">导出当前曲谱</button>');
   $('#offlineOne').onclick=()=>exportItems([current],current.title);return
 }
 dialog('云端传谱','<p id="connecting">正在连接个人谱库…</p>');
 const pending=$('#connecting');
 try{
   if(!cloudConfig){
     const cfg=await (await fetch('/api/index?cloud=1',{cache:'no-store'})).json();
     if(!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(cfg.url)||!cfg.key?.startsWith('sb_publishable_'))throw Error();
     cloudConfig=cfg
   }
 }catch{pending.textContent='云端暂不可用，请从曲谱菜单导出单曲备份。';return}
 if(!pending.isConnected||!modal.open)return;
 const status='<p role="status" id="cloudStatus"></p>';
 function task(button,fn){
   const msg=$('#cloudStatus');
   button.onclick=async()=>{
     const buttons=$$('#body button');buttons.forEach(b=>b.disabled=true);msg.textContent='处理中…';
     try{await fn(msg)}catch(e){msg.textContent=e.message||'操作失败，请重试'}
     finally{buttons.forEach(b=>b.disabled=false)}
   }
 }
 if(!session){
   dialog('云端传谱','<p>用个人邮箱注册。此账号独立于网站阅谱密码。只有点上传的曲目才会存入 Supabase 新加坡项目。刷新页面后需重新登录。</p>'+
   '<label>邮箱<input type="email" id="cloudEmail" autocomplete="email"></label><label>个人密码<input type="password" id="cloudPass" autocomplete="current-password" minlength="8" placeholder="至少 8 位，请勿使用阅谱密码"></label>'+
   status+'<div class="row"><button id="signup">注册</button><button id="signin" class="primary">登录</button></div>');
   for(const id of ['signup','signin'])task($('#'+id),async msg=>{
     const email=$('#cloudEmail'),pass=$('#cloudPass');
     if(!email.value||!email.checkValidity()||pass.value.length<8)throw Error('请输入正确邮箱和至少 8 位密码。');
     const endpoint=id==='signup'?'signup':'token?grant_type=password';
     const data=await (await cloudRequest('/auth/v1/'+endpoint,'POST',{email:email.value.trim(),password:pass.value})).json();
     pass.value='';
     if(!data.access_token){msg.textContent='请在邮箱中确认注册，再回到此页登录。';return}
     session={access_token:data.access_token,id:data.user.id,email:data.user.email};
     if(msg.isConnected&&modal.open)await cloudMenu()
   });
   return
 }
 const song=current;
 dialog('云端传谱','<small>'+escapeText(session.email)+'</small><p>上传《'+escapeText(song.title)+'》的独立副本，包含已保存的笔记、指法、练习位置'+(song.file?'和原文件':'')+'。在平板登录同一账号后选择取回。</p>'+
 '<button class="primary" id="uploadOne">上传当前曲谱</button>'+status+'<div id="copies"></div><button id="signout">退出账号</button>');
 const msg=$('#cloudStatus'),copies=$('#copies');
 const folder='/qinye-files/'+session.id+'/';
 async function removeFile(id){
   await cloudRequest('/storage/v1/object/qinye-files','DELETE',{prefixes:[session.id+'/'+id]})
 }
 task($('#signout'),async()=>{
   try{await cloudRequest('/auth/v1/logout?scope=local','POST')}finally{session=null;closeDialog()}
 });
 task($('#uploadOne'),async()=>{
   const id=crypto.randomUUID(),{file,...payload}=song;
   if(file&&file.size>32*1024*1024)throw Error('原件超过 32 MB，请用单曲文件传输。');
   if(file)await cloudRequest('/storage/v1/object'+folder+id,'POST',file);
   try{
     await cloudRequest(rest,'POST',{id,title:song.title.slice(0,150),payload,has_file:!!file})
   }catch(e){if(file&&session)await removeFile(id);throw e}
   if(msg.isConnected&&modal.open)await cloudMenu()
 });
 try{
   const list=await (await cloudRequest(rest+'?select=id,title,created_at,has_file&order=created_at.desc')).json();
   if(!msg.isConnected||!modal.open)return;
   msg.textContent=list.length?'个人副本 · '+list.length+' 份':'还没有上传过曲谱。';
   for(const entry of list){
     const row=document.createElement('div');row.className='result';
     row.innerHTML='<div>'+escapeText(entry.title)+'<small>'+escapeText(new Date(entry.created_at).toLocaleString())+'</small></div><div><button>取回</button><button class="danger">删除</button></div>';
     copies.append(row);
     const [pull,del]=row.querySelectorAll('button'),id=encodeURIComponent(entry.id);
     task(pull,async()=>{
       const [{payload}]=await (await cloudRequest(rest+'?select=payload&id=eq.'+id)).json();
       if(entry.has_file)payload.file=await dataURL(await (await cloudRequest('/storage/v1/object/authenticated'+folder+id)).blob());
       if(msg.isConnected&&modal.open)restoreRecords({version:'qin-1',items:[payload]})
     });
     task(del,async()=>{
       if(!confirm('删除这份云端副本？本机谱库不受影响。')){msg.textContent='已取消';return}
       if(entry.has_file)await removeFile(id);
       await cloudRequest(rest+'?id=eq.'+id,'DELETE');
       if(msg.isConnected&&modal.open)await cloudMenu()
     })
   }
 }catch(e){msg.textContent=e.message}
}
