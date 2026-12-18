const http = require('http');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '../build');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.ico': 'image/x-icon' };
const port = Number(process.env.PORT || 3000);

http.createServer((req, res) => {
  let url;
  try { url = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); }
  catch { res.writeHead(400).end(); return; }
  if (url.startsWith('/api/')) { res.writeHead(404).end(); return; }
  let target = path.resolve(root, `.${url}`);
  if (!target.startsWith(root + path.sep) && target !== root) { res.writeHead(403).end(); return; }
  if (!fs.existsSync(target) || fs.statSync(target).isDirectory()) {
    if (url.includes('.') && url !== '/') { res.writeHead(404).end(); return; }
    target = path.join(root, 'index.html');
  }
  res.setHeader('Content-Type', types[path.extname(target)] || 'application/octet-stream');
  res.setHeader('Cache-Control', path.basename(target) === 'sw.js' || path.basename(target) === 'index.html' ? 'no-cache' : 'public, max-age=3600');
  const compressible = /\.(js|css|html|json)$/.test(target);
  if (compressible) res.setHeader('Vary','Accept-Encoding');
  const stream = fs.createReadStream(target);
  if (compressible && /\bgzip\b/.test(req.headers['accept-encoding'] || '')) {
    res.setHeader('Content-Encoding','gzip');
    stream.pipe(require('node:zlib').createGzip()).pipe(res);
  } else stream.pipe(res);
}).listen(port, () => console.log(`MahaFort production preview at http://localhost:${port}`));
