// Joins the files in src/ into one design file (the text of project/Main.dc.html on the design canvas).
// src/order.json lists the files in the order they are joined. Nothing is added or changed on the way,
// except that the files in js/app/ are parts of one class: each has its own `class … {` first line and `}` last
// line, so it is valid JavaScript on its own, and those lines are replaced by one pair around all the parts.
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const SRC = path.join(__dirname, '../src');
const APP = 'js/app/';
const CLASS_OPEN = 'class Component extends DCLogic {';
const PART_OPEN = CLASS_OPEN + ' // one part of the app class, see src/README.md';

function order() { return JSON.parse(fs.readFileSync(path.join(SRC, 'order.json'), 'utf8')); }

function listFiles(dir, base) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const rel = base ? base + '/' + e.name : e.name;
    return e.isDirectory() ? listFiles(path.join(dir, e.name), rel) : [rel];
  });
}

// The lines a file adds to the design. A missing line break at the end of a file is added.
function readLines(file) {
  let text = fs.readFileSync(path.join(SRC, file), 'utf8');
  if (text && !text.endsWith('\n')) text += '\n';
  const lines = text.split('\n');
  lines.pop();
  if (!file.startsWith(APP)) return lines;
  while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
  if (!lines[0] || !lines[0].startsWith(CLASS_OPEN) || lines[lines.length - 1] !== '}') {
    throw new Error('src/' + file + ' must start with "' + CLASS_OPEN + '" and end with "}" on a line of its own');
  }
  return lines.slice(1, -1);
}

function writeLines(file, lines) {
  let text = lines.map((l) => l + '\n').join('');
  if (file.startsWith(APP)) text = PART_OPEN + '\n' + text + '}\n';
  fs.writeFileSync(path.join(SRC, file), text);
}

// [{ file, line }] for the whole design. file is null for the two lines around the class.
function joinLines() {
  const files = order(), out = [];
  files.forEach((file, i) => {
    const inApp = file.startsWith(APP);
    if (inApp && !(i && files[i - 1].startsWith(APP))) out.push({ file: null, line: CLASS_OPEN });
    for (const line of readLines(file)) out.push({ file, line });
    if (inApp && !(files[i + 1] || '').startsWith(APP)) out.push({ file: null, line: '}' });
  });
  return out;
}

function join() { return joinLines().map((l) => l.line + '\n').join(''); }

// Problems that are easier to understand here than in the browser: files not in order.json, and syntax errors.
function check() {
  const files = order(), problems = [];
  for (const f of listFiles(SRC, '')) {
    if (/\.(js|css|html)$/.test(f) && !files.includes(f)) problems.push('src/' + f + ' is not listed in src/order.json, so it is not used');
  }
  for (const f of files) {
    if (files.indexOf(f) !== files.lastIndexOf(f)) problems.push('src/' + f + ' is listed twice in src/order.json');
    if (!fs.existsSync(path.join(SRC, f))) { problems.push('src/' + f + ' is listed in src/order.json but does not exist'); continue; }
    if (!f.endsWith('.js')) continue;
    try { new vm.Script(fs.readFileSync(path.join(SRC, f), 'utf8'), { filename: 'src/' + f }); }
    catch (e) { problems.push(String(e.stack).split('\n    at ')[0].trim()); }
  }
  // Two parts with a method of the same name: the later one would silently win.
  const seen = Object.create(null);
  for (const f of files.filter((x) => x.startsWith(APP) && fs.existsSync(path.join(SRC, x)))) {
    for (const m of fs.readFileSync(path.join(SRC, f), 'utf8').matchAll(/^  (?:async )?([A-Za-z_$][\w$]*)\(.*\{/gm)) {
      if (seen[m[1]]) problems.push('src/' + f + ': ' + m[1] + '() is already in src/' + seen[m[1]]);
      else seen[m[1]] = f;
    }
  }
  return problems;
}

module.exports = { SRC, order, joinLines, join, writeLines, check };
