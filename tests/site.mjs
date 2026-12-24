import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import puppeteer from 'puppeteer-core';
const root = path.resolve('../_site'), P = '/campus-it-readiness-map', T = { '.html': 'text/html', '.json': 'application/json', '.svg': 'image/svg+xml', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' };
const srv = http.createServer((q, r) => { let u = decodeURIComponent(new URL(q.url, 'http://x').pathname); if (!u.startsWith(P + '/')) { r.writeHead(404); return r.end(); } let f = path.join(root, u.slice(P.length)); if (f.endsWith('/') || f === root) f = path.join(f, 'index.html'); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
await new Promise((ok) => srv.listen(0, ok)); const base = `http://127.0.0.1:${srv.address().port}${P}/`;
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage(); await p.setViewport({ width: 1100, height: 760 }); const errs = []; p.on('pageerror', (e) => errs.push(String(e))); const miss = []; p.on('response', (r) => { if (r.status() >= 400) miss.push(r.url().replace(base, '')); });
await p.goto(base); fs.mkdirSync('shots', { recursive: true }); await p.screenshot({ path: 'shots/front.webp', type: 'webp' });
const links = await p.$$eval('a', (a) => a.map((x) => x.getAttribute('href'))); console.log('LINKS', links.join(' '));
const keys = () => p.evaluate(() => Object.keys(localStorage).sort());
for (const l of links) {
  await p.goto(base + l); await new Promise((r) => setTimeout(r, 5000));
  const tabs = await p.evaluate(() => [...document.querySelectorAll('[role=tab]')].map((x) => x.textContent.trim()).join(' | ')), n = await p.evaluate(() => document.querySelectorAll('.bld, canvas').length);
  await p.evaluate((l) => { for (const k of Object.keys(localStorage)) if (k.includes('@' + l.replace('/', '') + ':v1')) localStorage.setItem('test:' + l, '1'); }, l);
  console.log('PAGE', l, 'tabs:', tabs, 'drawn:', n, 'errors:', errs.splice(0).join(' / ') || 'none', 'missing:', miss.splice(0).join(' ') || 'none');
  await p.screenshot({ path: `shots/${l.replace('/', '')}.webp`, type: 'webp' });
}
const all = await keys(); console.log('KEYS WITHOUT A BRANCH', all.filter((k) => !/@/.test(k) && !k.startsWith('test:')).join(' ') || 'none'); console.log('BRANCHES WITH KEYS', [...new Set(all.map((k) => (k.match(/@([^:]+):/) || [])[1]).filter(Boolean))].join(' '));
await b.close(); srv.close();
