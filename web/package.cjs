const fs = require('node:fs');
const assert = require('node:assert/strict');
const reader = fs.readFileSync('reader.html');
assert(reader.includes("const original='';") && !reader.includes('JVBERi0'), 'Private PDF detected');
const handler = fs.readFileSync('web/handler.cjs','utf8');
const out = 'deploy-output';
fs.mkdirSync(out+'/api',{recursive:true});
fs.writeFileSync(out+'/api/index.js',handler.replace('__READER_BASE64__',reader.toString('base64')));
fs.writeFileSync(out+'/vercel.json',JSON.stringify({
  rewrites:[{source:'/',destination:'/api/index'}],
  git:{deploymentEnabled:{production:true}}
},null,2)+'\n');
for (const [dir,allowed] of [[out,['.vercel','.gitignore','api','vercel.json']], [out+'/api',['index.js']]]) {
  for(const entry of fs.readdirSync(dir))assert(allowed.includes(entry),'Unexpected deployment file: '+entry);
}
const serve = require('../deploy-output/api/index.js');
function test(input, status) {
  const headers={};
  const response={statusCode:200,setHeader:(name,value)=>headers[name]=value,end(body){
    assert.equal(this.statusCode,status);
    assert.equal(headers['Cache-Control'],'private, no-store');
    if(status===200)assert.deepEqual(body,reader);
    else assert(!String(body).includes('catalog'));
  }};
  serve({method:'GET',headers:{authorization:'Basic '+Buffer.from('piano:'+input).toString('base64')}},response);
}
delete process.env.QINYE_PASSWORD;
test('',503);
process.env.QINYE_PASSWORD='test-only';
test('incorrect',401);
test('test-only',200);
console.log('Protected Vercel bundle OK');
