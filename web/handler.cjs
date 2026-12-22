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
  res.setHeader('Content-Type','text/html; charset=utf-8');
  res.end(req.method === 'HEAD' ? undefined : html);
};
