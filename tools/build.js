// Builds the standalone index.html from the files in src/. Usage: npm run build
// It also writes build/Main.dc.html, the same design as one file, for the design canvas.
// npm run check only looks for problems, and says if index.html is behind src/.
const fs = require('fs');
const path = require('path');
const src = require('./src.js');

const checkOnly = process.argv.includes('--check');
const out = path.join(__dirname, '../index.html');
const designOut = path.join(__dirname, '../build/Main.dc.html');
const problems = src.check();
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
const html = src.join();

const helmet = html.match(/<helmet>([\s\S]*?)<\/helmet>/)[1];
const body = html.match(/<\/helmet>([\s\S]*?)<\/x-dc>/)[1];
const scriptM = html.match(/<script type="text\/x-dc" data-dc-script data-props="([^"]*)">([\s\S]*?)<\/script>/);
const decode = (s) => s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos|nbsp|#39);/gi, (m, e) => {
  const map = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
  if (map[e.toLowerCase()]) return map[e.toLowerCase()];
  if (e[0] === '#') return String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
  return m;
});
const propsSpec = JSON.parse(decode(scriptM[1]));
const logic = scriptM[2];
const defaults = {};
for (const k of Object.keys(propsSpec)) if (k[0] !== '$' && 'default' in propsSpec[k]) defaults[k] = propsSpec[k].default;

// Tiny case-preserving HTML tokenizer -> tree [tag, attrs, children] | "text"
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
function parse(s) {
  const root = { tag: '#root', attrs: {}, children: [] };
  const stack = [root];
  let i = 0;
  const top = () => stack[stack.length - 1];
  while (i < s.length) {
    if (s.startsWith('<!--', i)) { i = s.indexOf('-->', i) + 3; continue; }
    if (s[i] === '<' && s[i + 1] === '/') {
      const j = s.indexOf('>', i);
      const name = s.slice(i + 2, j).trim();
      while (stack.length > 1 && top().tag !== name) stack.pop();
      if (stack.length > 1) stack.pop();
      i = j + 1; continue;
    }
    if (s[i] === '<' && /[a-zA-Z]/.test(s[i + 1])) {
      let j = i + 1;
      while (/[^\s>\/]/.test(s[j])) j++;
      const tag = s.slice(i + 1, j);
      const attrs = {};
      for (;;) {
        while (/\s/.test(s[j])) j++;
        if (s[j] === '>') { j++; break; }
        if (s[j] === '/' && s[j + 1] === '>') { j += 2; attrs.__selfClose = true; break; }
        let k = j;
        while (/[^\s=>\/]/.test(s[k])) k++;
        const name = s.slice(j, k);
        j = k;
        while (/\s/.test(s[j])) j++;
        if (s[j] === '=') {
          j++;
          while (/\s/.test(s[j])) j++;
          let val;
          if (s[j] === '"' || s[j] === "'") { const q = s[j]; const e = s.indexOf(q, j + 1); val = s.slice(j + 1, e); j = e + 1; }
          else { let e = j; while (/[^\s>]/.test(s[e])) e++; val = s.slice(j, e); j = e; }
          attrs[name] = decode(val);
        } else if (name) attrs[name] = '';
        else j++;
      }
      const self = attrs.__selfClose; delete attrs.__selfClose;
      const node = { tag, attrs, children: [] };
      top().children.push(node);
      if (!self && !VOID.has(tag)) stack.push(node);
      i = j; continue;
    }
    let j = s.indexOf('<', i + 1);
    if (j < 0) j = s.length;
    const text = decode(s.slice(i, j)).replace(/\s+/g, ' ');
    if (text) top().children.push(text);
    i = j;
  }
  return root.children;
}
const compact = (n) => typeof n === 'string' ? n : [n.tag, n.attrs, n.children.map(compact)];
const tree = parse(body).map(compact);

const preact = fs.readFileSync(path.join(__dirname, 'node_modules/preact/dist/preact.min.umd.js'), 'utf8');
const runtime = fs.readFileSync(path.join(__dirname, 'runtime.js'), 'utf8');
const title = (html.match(/<title>([^<]*)<\/title>/) || [])[1] || 'Map';

// Libraries the design loads in <head> by asset url (three.js for the Realistic 3D look).
// They are mapped to files in tools/vendor and inlined, so index.html works offline and on file://.
const vendorMap = JSON.parse(fs.readFileSync(path.join(__dirname, 'vendor/vendor.json'), 'utf8'));
const headHtml = (html.match(/<head>([\s\S]*?)<\/head>/) || [])[1] || '';
const vendor = [];
for (const m of headHtml.matchAll(/<script src="([^"]+)"><\/script>/g)) {
  if (/support\.js$/.test(m[1])) continue;
  const file = vendorMap[m[1]];
  if (!file) throw new Error('No vendor file for head script ' + m[1] + ' (add it to tools/vendor/vendor.json)');
  vendor.push('<script>\n' + fs.readFileSync(path.join(__dirname, 'vendor', file), 'utf8').replace(/<\/script/gi, '<\\/script') + '\n</script>');
}

// Copies of the pictures in demologo/, so the logo picker also works when index.html is opened from disk.
// Served from a web server, the page reads the folder itself and these are replaced.
const logoDir = path.join(__dirname, '../demologo');
const LOGO_TYPES = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', gif: 'image/gif', svg: 'image/svg+xml' };
const logos = [];
for (const it of JSON.parse(fs.readFileSync(path.join(logoDir, 'index.json'), 'utf8'))) {
  const file = typeof it === 'string' ? it : it.file;
  const type = LOGO_TYPES[path.extname(file).slice(1).toLowerCase()];
  if (!type || !fs.existsSync(path.join(logoDir, file))) { console.warn('skipped logo', file); continue; }
  const base = path.basename(file, path.extname(file)).replace(/[-_]+/g, ' ').trim();
  logos.push({ file, name: it.name || base.charAt(0).toUpperCase() + base.slice(1),
    url: 'data:' + type + ';base64,' + fs.readFileSync(path.join(logoDir, file)).toString('base64') });
}

const page = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
${helmet.trim()}
${vendor.join('\n')}
</head>
<body>
<div id="app"></div>
<script>/* Preact 10 (MIT License, https://preactjs.com) */
${preact}</script>
<script>
var DC_TEMPLATE = ${JSON.stringify(tree)};
var DC_PROPS = ${JSON.stringify(defaults)};
var DC_PROP_SPEC = ${JSON.stringify(propsSpec)};
var DC_DEMO_LOGOS = ${JSON.stringify(logos)};
${runtime}
${logic.replace(/<\/script/gi, '<\\/script')}
dcMount(Component);
</script>
</body>
</html>
`;
if (checkOnly) {
  if (!fs.existsSync(out) || fs.readFileSync(out, 'utf8') !== page) { console.error('index.html is not up to date. Run: npm run build'); process.exit(1); }
  console.log('src/ is fine and index.html is up to date.');
} else {
  fs.writeFileSync(out, page);
  fs.mkdirSync(path.dirname(designOut), { recursive: true });
  fs.writeFileSync(designOut, html);
  console.log('wrote index.html and build/Main.dc.html');
}
