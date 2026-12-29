// The small web server that shows the page to the tests.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const root = path.resolve(here, '..');
export const out = path.join(here, 'out');
fs.mkdirSync(path.join(out, 'guide'), { recursive: true });
const TYPES = { '.html': 'text/html', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.js': 'text/javascript' };
const server = http.createServer((q, r) => {
  const p = path.normalize(path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)));
  const f = p.endsWith(path.sep) || p === root ? path.join(p, 'index.html') : p;
  if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
export const WEB = `http://127.0.0.1:${server.address().port}/${process.env.PAGE || 'index.html'}`; // PAGE: another build of the page, to compare with
export const DISK = pathToFileURL(path.join(root, 'index.html')).href;
export const close = () => server.close();
