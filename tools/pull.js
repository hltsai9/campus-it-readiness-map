// Brings a design file from the design canvas (project/Main.dc.html) into src/.
// Usage: npm run pull -- <path to the downloaded Main.dc.html> [--force]
// Compares it with the design that src/ makes now, and puts each changed line in the file it belongs to.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const src = require('./src.js');

const args = process.argv.slice(2);
const force = args.includes('--force');
const given = args.find((a) => a !== '--force');
if (!given) { console.error('Usage: npm run pull -- <Main.dc.html from the canvas> [--force]'); process.exit(1); }
const git = (a) => spawnSync('git', a, { cwd: src.SRC, encoding: 'utf8', maxBuffer: 1 << 28 });

if (!force && git(['status', '--porcelain', '--', '.']).stdout.trim()) {
  console.error('src/ has changes that are not committed. Commit them first, or add --force.');
  process.exit(1);
}

let next = fs.readFileSync(path.resolve(process.env.INIT_CWD || '.', given), 'utf8');
if (!next.endsWith('\n')) next += '\n';
const cur = src.joinLines();
const curText = src.join();
if (next === curText) { console.log('src/ already matches the canvas.'); process.exit(0); }

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pull-'));
fs.writeFileSync(path.join(tmp, 'a'), curText);
fs.writeFileSync(path.join(tmp, 'b'), next);
const d = git(['diff', '--no-index', '--no-ext-diff', '--no-textconv', '--no-color', '--text', '--histogram', '-U0', path.join(tmp, 'a'), path.join(tmp, 'b')]);
fs.rmSync(tmp, { recursive: true });
if (d.status !== 1) throw new Error('git diff failed: ' + d.stderr);

const files = src.order(), lines = {}, touched = new Set(), notes = [];
files.forEach((f) => { lines[f] = []; });
const nextLines = next.split('\n');
let at = 0;
const keepTo = (n) => { for (; at < n; at++) if (cur[at].file) lines[cur[at].file].push(cur[at].line); };
for (const m of d.stdout.matchAll(/^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@/gm)) {
  const nOld = m[2] === undefined ? 1 : +m[2], nNew = m[4] === undefined ? 1 : +m[4];
  const from = nOld ? +m[1] - 1 : +m[1];
  keepTo(from);
  const gone = cur.slice(from, from + nOld);
  if (gone.some((l) => !l.file)) throw new Error('The canvas changed the "class Component" line or its closing "}" (line ' + m[1] + '). Bring this change over by hand.');
  const owners = [...new Set(gone.map((l) => l.file))];
  // New lines between two files go to the end of the first one.
  const to = owners[0] || (cur[from - 1] && cur[from - 1].file) || (cur[from] && cur[from].file);
  if (!to) throw new Error('No file for the new lines at line ' + m[3]);
  if (nNew) lines[to].push(...nextLines.slice(+m[3] - 1, +m[3] - 1 + nNew));
  owners.concat(to).forEach((f) => touched.add(f));
  if (owners.length > 1) notes.push('One change covers ' + owners.join(', ') + '. Its new lines are at the end of ' + to + '; move them if they belong elsewhere.');
  else if (!nOld && cur[from] && cur[from].file !== to) notes.push(nNew + ' new line(s) between two files were put at the end of ' + to + '.');
  at = from + nOld;
}
keepTo(cur.length);

const before = {};
for (const f of touched) { before[f] = fs.readFileSync(path.join(src.SRC, f), 'utf8'); src.writeLines(f, lines[f]); }
if (src.join() !== next) {
  for (const f of touched) fs.writeFileSync(path.join(src.SRC, f), before[f]);
  throw new Error('The files would not join back into the same design. src/ was left as it was.');
}
console.log('Updated from the canvas:\n' + [...touched].map((f) => '  src/' + f).join('\n'));
notes.forEach((n) => console.log('Check: ' + n));
const problems = src.check();
if (problems.length) { console.log('Problems:\n' + problems.join('\n')); process.exit(1); }
console.log('Next: npm run build');
