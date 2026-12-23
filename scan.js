// A small offline recognizer for clean, horizontal lines of numbered notation.
// Keep the source and every proposed token visible for human review.
const scanDigits=(()=>{
 const S=16,T=24;
 let templates;
 function bitmap(c){
   const {width:w,height:h}=c;
   const data=c.getContext('2d',{willReadFrequently:true}).getImageData(0,0,w,h).data;
   const mask=new Uint8Array(w*h);
   for(let i=0;i<mask.length;i++)mask[i]=data[4*i+3]>100&&data[i*4]+data[i*4+1]+data[i*4+2]<517?1:0;
   return mask
 }
 function parts(mask,w,h){
   const seen=mask.slice(), out=[], q=new Int32Array(mask.length);
   for(let i=0;i<seen.length;i++){
     if(!seen[i])continue;
     let x=w,y=h,r=0,b=0,a=0,n=1;q[0]=i;seen[i]=0;
     while(a<n){
       const k=q[a++],u=k%w,v=(k/w)|0;
       x=Math.min(x,u);r=Math.max(r,u);y=Math.min(y,v);b=Math.max(b,v);
       for(let j=-1;j<=1;j++)for(let z=-1;z<=1;z++){
         const t=k+w*j+z;
         if(seen[t]&&u+z>=0&&u+z<w){seen[t]=0;q[n++]=t}
       }
     }
     if(n>1)out.push({x,y,r,b,w:r-x+1,h:b-y+1,cx:(x+r)/2,cy:(y+b)/2,n});
     if(out.length>30000)throw Error('图像噪点过多，请裁出清晰的白底谱行。')
   }
   return out
 }
 function shape(mask,w,b){
   const vec=new Float32Array(S*T);
   for(let j=0;j<T;j++)for(let i=0;i<S;i++){
     let n=0;
     for(const v of [.25,.75])for(const u of [.25,.75])
       n+=mask[(b.y+Math.floor((j+v)*b.h/T))*w+b.x+Math.floor((i+u)*b.w/S)];
     vec[j*S+i]=n/4
   }
   return vec
 }
 function train(){
   const c=document.createElement('canvas');c.width=80;c.height=80;
   const g=c.getContext('2d',{willReadFrequently:true}), list=[];
   for(const font of ['Arial','Times New Roman','Georgia','Verdana','Microsoft YaHei','Courier New','serif','sans-serif'])
   for(const weight of [400,700])for(let i=0;i<=7;i++){
     g.clearRect(0,0,80,80);g.font=weight+' 46px "'+font+'"';g.fillText(i,12,56);
     const mask=bitmap(c),b=parts(mask,80,80).sort((a,b)=>b.n-a.n)[0];
     if(b)list.push({i,ratio:b.w/b.h,data:shape(mask,80,b)})
   }
   return list
 }
 function match(mask,w,b){
   const vec=shape(mask,w,b), losses=Array(8).fill(1);
   for(const t of templates){
     let loss=0;
     for(let i=0;i<vec.length;i++)loss+=(vec[i]-t.data[i])**2;
     loss=loss/vec.length+.4*(b.w/b.h-t.ratio)**2;
     losses[t.i]=Math.min(losses[t.i],loss)
   }
   const best=Math.min(...losses),digit=losses.indexOf(best);
   losses[digit]=1;
   return {digit,best,uncertain:best>.12||Math.min(...losses)-best<.016}
 }
 const median=a=>a.sort((x,y)=>x-y)[Math.floor(a.length/2)];
 return canvas=>{
   templates??=train();
   const w=canvas.width,h=canvas.height,mask=bitmap(canvas),all=parts(mask,w,h);
   const pixels=canvas.getContext('2d').getImageData(0,0,w,h).data;
   const candidates=all.filter(b=>b.h>=9&&b.h<=Math.min(300,h*.85)&&b.w>=.2*b.h&&b.w<=b.h*.99&&b.n>=b.h*b.w*.15);
   if(candidates.length>4500)throw Error('一页内容太多，请分段截图。');
   const bands=[];
   for(const b of candidates){
     const row=bands.find(r=>Math.abs(r.cy-b.cy)<.33*r.h && Math.abs(r.h-b.h)<.32*r.h);
     if(row)row.boxes.push(b);else bands.push({cy:b.cy,h:b.h,boxes:[b]})
   }
   const lines=[];
   for(const band of bands){
     if(band.boxes.length<2)continue;
     const boxes=band.boxes.map(b=>({...b,...match(mask,w,b)})).filter(b=>b.best<.205);
     if(boxes.length<2||boxes.length<band.boxes.length*.48)continue;
     const H=median(boxes.map(b=>b.h)),cy=median(boxes.map(b=>b.cy));
     const near=all.filter(b=>Math.abs(b.cy-cy)<H*1.35);
     const dots=near.filter(b=>b.h>=.07*H&&b.h<=.33*H&&b.w>=.065*H&&b.w<=.34*H);
     const tokens=[];
     for(const b of boxes){
       const under=near.filter(l=>l.y>b.b&&l.y-b.b<=H*.68&&l.h<=H*.24&&l.x<=b.cx&&l.r>=b.cx&&l.w>H*.47);
       const points=dots.filter(d=>Math.abs(d.cx-b.cx)<H*.27&&Math.abs(d.cy-cy)>H*.54);
       const octave=points.filter(p=>p.cy<cy).length-points.filter(p=>p.cy>cy).length;
       const dotted=dots.some(d=>d.x>b.r&&d.x-b.r<.58*H&&Math.abs(d.cy-cy)<.29*H);
       const token=b.digit+(b.digit?(octave>0?"'":",").repeat(Math.min(2,Math.abs(octave))):'')+'/'.repeat(Math.min(2,under.length))+(dotted?'.':'');
       let darkest=255;
       for(let y=b.y;y<=b.b;y++)for(let x=b.x;x<=b.r;x++)
         darkest=Math.min(darkest,pixels[4*(y*w+x)]);
       tokens.push({x:b.cx,token,gray:darkest>=75})
     }
     for(const b of near){
       if(Math.abs(b.cy-cy)<.26*H&&b.w>.42*H&&b.w<2*H&&b.h<.26*H)tokens.push({x:b.cx,token:'-'});
       if(b.h>1.28*H&&b.h<4*H&&b.w<.28*H&&b.y<cy&&b.b>cy)tokens.push({x:b.cx,token:'|'})
     }
     tokens.sort((a,b)=>a.x-b.x);
     let previous;
     for(const t of tokens){
       if(t.token==='-'||t.token==='|')continue;
       const pitch=t.token.replace(/[/.]/g,'');
       if(t.gray&&pitch===previous&&pitch!=='0')t.token='~'+t.token;
       previous=pitch
     }
     const str=tokens.map(t=>t.token).join(' ').replace(/^[| ]+|[| ]+$/g,'').replace(/\|[ |]+\|/g,'|');
     const top=Math.max(0,Math.floor(cy-H*1.55)), bottom=Math.min(h,Math.ceil(cy+H*1.55));
     lines.push({top,bottom,cy,H,count:boxes.length,text:str,uncertain:boxes.filter(b=>b.uncertain).length})
   }
   const ruled=lines.filter(l=>l.text.includes('|')&&l.count>=4);
   const main=ruled.length?median(ruled.map(l=>l.H)):0;
   return lines.filter(l=>!main||Math.abs(l.H-main)<main*.18&&
     (l.text.includes('|')||l.count>=4&&l.uncertain<l.count*.7)).sort((a,b)=>a.cy-b.cy).slice(0,80)
 }
})();
