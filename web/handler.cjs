// This file is rendered to a single server function. No score is served as a static asset.
const {timingSafeEqual} = require('node:crypto');
const html = Buffer.from('__READER_BASE64__', 'base64');

module.exports = function reader(req, res) {
  res.setHeader('Cache-Control','private, no-store');
  res.setHeader('X-Robots-Tag','noindex, nofollow, noarchive');
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','no-referrer');
  res.setHeader('Content-Security-Policy',"frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
  const password = process.env.QINYE_PASSWORD;
  if (!password) {
    res.statusCode = 503;
    return res.end('Reader unavailable');
  }
  const expected = Buffer.from('Basic ' + Buffer.from('piano:' + password).toString('base64'));
  const supplied = Buffer.from(req.headers.authorization || '');
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) {
    res.statusCode = 401;
    res.setHeader('WWW-Authenticate','Basic realm="QinYe", charset="UTF-8"');
    return res.end('Sign in to QinYe');
  }
  if (!['GET','HEAD'].includes(req.method)) {
    res.statusCode = 405;
    return res.end();
  }
  const query = new URL(req.url || '/', 'https://qinye.invalid').searchParams;
  if(query.has('cloud')){
    const url = process.env.QINYE_SUPABASE_URL;
    const key = process.env.QINYE_SUPABASE_PUBLIC_KEY;
    if(!/^https:\/\/[a-z0-9]+\.supabase\.co\/?$/.test(url)||!key?.startsWith('sb_publishable_')){
      res.statusCode=503;
      return res.end();
    }
    res.setHeader('Content-Type','application/json');
    return res.end(req.method==='HEAD'?undefined:JSON.stringify({url:url.replace(/\/$/,''),key}));
  }
  if(query.has('midi')){
    const paths=/*MAP*/{};
    const id=query.get('midi');
    if(!Object.hasOwn(paths,id)){
      res.statusCode=404;
      return res.end();
    }
    return fetch('https://www.mutopiaproject.org/ftp/'+paths[id],{
      redirect:'error',signal:AbortSignal.timeout(12000)
    }).then(async upstream=>{
      if(!upstream.ok)throw Error();
      const body=Buffer.from(await upstream.arrayBuffer());
      if(body.length>6*1024*1024||body.toString('ascii',0,4)!=='MThd')throw Error();
      res.setHeader('Content-Type','audio/midi');
      res.end(req.method==='HEAD'?undefined:body);
    }).catch(()=>{res.statusCode=502;res.end()});
  }
  res.setHeader('Content-Type','text/html; charset=utf-8');
  res.end(req.method === 'HEAD' ? undefined : html);
};
