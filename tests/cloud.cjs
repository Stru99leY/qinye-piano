const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'msedge'});
 try{
   const url='https://qinye.invalid/',server='https://demo.supabase.co';
   const snapshots=[],errors=[];
   for(const device of ['desktop','tablet']){
     const p=await browser.newPage({viewport:{width:device==='desktop'?1300:810,height:960}});
     p.setDefaultTimeout(10000);
     p.on('pageerror',e=>errors.push(e.message));
     await p.route('**/*',async route=>{
       const r=route.request(),u=r.url();
       if(u===url)return route.fulfill({path:'reader.html',contentType:'text/html'});
       if(u===url+'api/index?cloud=1')return route.fulfill({json:{key:'sb_publishable_test',url:server}});
       if(!u.startsWith(server))return route.abort();
       const headers={'access-control-allow-origin':'*'};
       if(u.includes('/auth/v1/token'))return route.fulfill({headers,json:{access_token:'session',user:{id:'own',email:'demo@example.invalid'}}});
       assert.equal(r.headers().authorization,'Bearer session');
       if(r.method()==='POST'){
         snapshots.push(r.postDataJSON());
         return route.fulfill({status:201,headers,body:''})
       }
       return route.fulfill({headers,json:snapshots});
     });
     await p.goto(url);await p.waitForSelector('.nearPitch');
     if(device==='desktop'){
       await p.click('#more');await p.fill('#memo','分手练习');await p.click('#save')
     }
     await p.click('#more');await p.click('#sendOne');await p.fill('#cloudEmail','demo@example.invalid');
     await p.fill('#cloudPass','dummy-password');await p.click('#signin');
     if(device==='desktop'){
       await p.click('#uploadOne');await p.waitForSelector('#copies button');
       assert.equal(snapshots[0].payload.memo,'分手练习');
       assert(!JSON.stringify(snapshots).includes('dummy-password'))
     }else{
       await p.locator('#copies button').first().click();await p.waitForSelector('#body button.primary');
       await p.click('#body button.primary');
       await p.waitForFunction(()=>current?.memo==='分手练习')
     }
     await p.close()
   }
   assert.deepEqual(errors,[]);
   console.log('Two isolated browsers, opt-in upload and restore with a simulated cloud OK')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
