// One-time converter: the design canvas template (Main.dc.html) -> React TSX screen files.
// It was used once to start frontend/src from the frozen design. It is kept as a record of
// how the screens were derived; the TSX files are now edited by hand.
// Usage: node dc2tsx.js <Main.dc.html> <frontend/src>
const fs = require('fs');
const path = require('path');
const [src, outDir] = process.argv.slice(2);
const html = fs.readFileSync(src, 'utf8');
const start = html.indexOf('</helmet>') + '</helmet>'.length;
const end = html.indexOf('</x-dc>');
const body = html.slice(start, end);
const baseLine = html.slice(0, start).split('\n').length;

const decode = (s) => s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos|nbsp|#39);/gi, (m, e) => {
  const map = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' };
  if (map[e.toLowerCase()]) return map[e.toLowerCase()];
  if (e[0] === '#') return String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10));
  return m;
});
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
function parse(s) {
  const root = { tag: '#root', attrs: {}, children: [] };
  const stack = [root];
  let i = 0, line = baseLine, li = 0;
  const lineAt = (p) => { while (li < p) { if (s[li] === '\n') line++; li++; } return line; };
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
      const ln = lineAt(i);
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
      const node = { tag, attrs, children: [], line: ln };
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

// Where the template is cut into components: line of the opening tag -> [name, file]
const SPLITS = {
  536: ['AppView', 'screens/AppView.tsx'],
  538: ['Header', 'screens/Header.tsx'],
  570: ['MapTabs', 'screens/MapTabs.tsx'],
  581: ['MapViewport', 'map/MapViewport.tsx'],
  584: ['CssScene', 'map/CssScene.tsx'],
  779: ['KpiCard', 'screens/overlays/KpiCard.tsx'],
  814: ['BackButton', 'screens/overlays/BackButton.tsx'],
  820: ['EditHint', 'screens/overlays/EditHint.tsx'],
  826: ['AttentionCard', 'screens/overlays/AttentionCard.tsx'],
  854: ['ViewSwitcher', 'screens/overlays/ViewSwitcher.tsx'],
  893: ['TrafficCard', 'screens/overlays/TrafficCard.tsx'],
  920: ['MapControls', 'screens/overlays/MapControls.tsx'],
  939: ['SidePanel', 'screens/SidePanel.tsx'],
  943: ['TrackingLists', 'screens/tracking/TrackingLists.tsx'],
  949: ['BuildingsList', 'screens/tracking/BuildingsList.tsx'],
  975: ['UnpaidList', 'screens/tracking/UnpaidList.tsx'],
  1011: ['PhasesList', 'screens/tracking/PhasesList.tsx'],
  1160: ['CompareView', 'screens/presentation/CompareView.tsx'],
  1254: ['BuildingDetail', 'screens/tracking/BuildingDetail.tsx'],
  1558: ['EditPanel', 'screens/edit/EditPanel.tsx'],
  1567: ['TrafficEditor', 'screens/edit/TrafficEditor.tsx'],
  1658: ['LayoutEditor', 'screens/edit/LayoutEditor.tsx'],
  2101: ['TemplateEditor', 'screens/edit/TemplateEditor.tsx'],
  2185: ['Modal', 'screens/Modal.tsx'],
};

const ATTR = { onDblClick: 'onDoubleClick', class: 'className', for: 'htmlFor', tabindex: 'tabIndex', readonly: 'readOnly', maxlength: 'maxLength', colspan: 'colSpan', rowspan: 'rowSpan', autocomplete: 'autoComplete', autofocus: 'autoFocus', spellcheck: 'spellCheck', 'xlink:href': 'xlinkHref', 'xml:space': 'xmlSpace', enctype: 'encType', crossorigin: 'crossOrigin', contenteditable: 'contentEditable', srcset: 'srcSet', novalidate: 'noValidate' };
const camel = (k) => k.replace(/[-:]([a-z])/g, (_, c) => c.toUpperCase());
const attrName = (k) => ATTR[k] || ATTR[k.toLowerCase()] || (/^(data|aria)-/.test(k) ? k : (k.includes('-') || k.includes(':') ? camel(k) : k));

const WHOLE = /^\{\{\s*([^}]+?)\s*\}\}$/;
const PART = /\{\{\s*([^}]+?)\s*\}\}/g;
function ref(p, scope) {
  const parts = p.trim().split('.');
  const headIn = scope.includes(parts[0]);
  const head = headIn ? parts[0] : 'v.' + parts[0];
  return parts.slice(1).reduce((a, x) => a + '?.' + x, head);
}
const jsStr = (s) => JSON.stringify(s);
function tpl(str, scope) {
  // mixed text with bindings -> template literal
  let out = '`', last = 0;
  str.replace(PART, (m, p, off) => {
    out += str.slice(last, off).replace(/[`\\]/g, '\\$&').replace(/\$\{/g, '\\${');
    out += '${s(' + ref(p, scope) + ')}';
    last = off + m.length;
    return m;
  });
  out += str.slice(last).replace(/[`\\]/g, '\\$&').replace(/\$\{/g, '\\${') + '`';
  return out;
}
function cssStatic(str) {
  const o = {};
  str.split(';').forEach((decl) => {
    const i = decl.indexOf(':');
    if (i < 0) return;
    const k = decl.slice(0, i).trim(), v = decl.slice(i + 1).trim();
    if (!k) return;
    o[k.startsWith('--') ? k : camel(k)] = v;
  });
  return o;
}
const warnings = [];
const components = [];
let needs = new Set();

function emitAttrs(n, scope) {
  const a = n.attrs, out = [];
  const hasChange = Object.keys(a).some((k) => /^on(Change|Input)$/.test(k));
  for (const k of Object.keys(a)) {
    if (k.startsWith('hint-')) continue;
    const val = a[k];
    let name = attrName(k);
    if (k === 'style') {
      if (val.includes('{{')) { needs.add('css'); needs.add('s'); out.push('style={css(' + (WHOLE.test(val) ? ref(WHOLE.exec(val)[1], scope) : tpl(val, scope)) + ')}'); }
      else out.push('style={' + JSON.stringify(cssStatic(val)) + '}');
      continue;
    }
    if (/^on[A-Z]/.test(k)) {
      needs.add('ev');
      const m = WHOLE.exec(val);
      if (!m) { warnings.push(`line ${n.line}: non-binding handler ${k}`); continue; }
      out.push(`${name}={ev(${ref(m[1], scope)})}`);
      continue;
    }
    if ((k === 'value' || k === 'checked') && !hasChange && /^(input|textarea|select)$/.test(n.tag)) {
      name = k === 'value' ? 'defaultValue' : 'defaultChecked';
      warnings.push(`line ${n.line}: <${n.tag}> ${k} without onChange -> ${name}`);
    }
    if (k === 'selected' && n.tag === 'option') warnings.push(`line ${n.line}: <option selected>`);
    if (val === '' && !/^(value|alt|placeholder|title)$/.test(k)) { out.push(name); continue; }
    if (val.includes('{{')) {
      if (WHOLE.test(val)) out.push(`${name}={${ref(WHOLE.exec(val)[1], scope)}}`);
      else { needs.add('s'); out.push(`${name}={${tpl(val, scope)}}`); }
    } else if (/^(tabIndex|rows|cols|colSpan|rowSpan|maxLength|size)$/.test(name) && /^-?\d+$/.test(val)) out.push(`${name}={${val}}`);
    else out.push(`${name}=${jsStr(val)}`);
  }
  return out;
}

function emitText(t, scope) {
  if (!t.includes('{{')) return '{' + jsStr(t) + '}';
  if (WHOLE.test(t.trim()) && t.trim() === t) { needs.add('tx'); return '{tx(' + ref(WHOLE.exec(t)[1], scope) + ')}'; }
  // split into literal and binding parts
  let out = '', last = 0;
  t.replace(PART, (m, p, off) => {
    if (off > last) out += '{' + jsStr(t.slice(last, off)) + '}';
    needs.add('tx'); out += '{tx(' + ref(p, scope) + ')}';
    last = off + m.length; return m;
  });
  if (last < t.length) out += '{' + jsStr(t.slice(last)) + '}';
  return out;
}

function emitNodes(list, scope, ind, top) {
  // Leading and trailing blank text collapses away in HTML layout, so it is dropped here.
  const ws = (n) => typeof n === 'string' && !n.trim();
  let a = 0, b = list.length;
  while (a < b && ws(list[a])) a++;
  while (b > a && ws(list[b - 1])) b--;
  return list.slice(a, b).map((n) => emitNode(n, scope, ind, top)).join('\n');
}
function emitNode(n, scope, ind, top) {
  const pad = '  '.repeat(ind);
  if (typeof n === 'string') return pad + emitText(n, scope);
  if (!top && SPLITS[n.line]) {
    const [name, file] = SPLITS[n.line];
    makeComponent(n, name, file, scope);
    const props = ['v={v}'].concat(scope.map((x) => `${x}={${x}}`)).join(' ');
    return `${pad}<${name} ${props} />`;
  }
  if (n.tag === 'sc-if') {
    const m = WHOLE.exec(n.attrs.value);
    return `${pad}{${ref(m[1], scope)} ? (\n${pad}  <>\n${emitNodes(n.children, scope, ind + 2)}\n${pad}  </>\n${pad}) : null}`;
  }
  if (n.tag === 'sc-for') {
    const m = WHOLE.exec(n.attrs.list);
    const as = n.attrs.as;
    const sc = scope.concat([as]);
    needs.add('Fragment');
    return `${pad}{((${ref(m[1], scope)}) || []).map((${as}: any, i${ind}: number) => (\n${pad}  <Fragment key={i${ind}}>\n${emitNodes(n.children, sc, ind + 2)}\n${pad}  </Fragment>\n${pad}))}`;
  }
  const attrs = emitAttrs(n, scope);
  const open = `<${n.tag}${attrs.length ? ' ' + attrs.join(' ') : ''}`;
  if (!n.children.length) return `${pad}${open} />`;
  return `${pad}${open}>\n${emitNodes(n.children, scope, ind + 1)}\n${pad}</${n.tag}>`;
}
function makeComponent(n, name, file, scope) {
  const saved = needs; needs = new Set();
  const subs = [];
  const prev = components.length;
  let jsx = emitNode(n, scope, 3, true);
  jsx = /^\s*\{/.test(jsx) ? '    <>\n' + jsx + '\n    </>' : emitNode(n, scope, 2, true);
  const kids = components.slice(prev).map((c) => c);
  const imports = [];
  const helpers = [...needs].filter((x) => x !== 'Fragment');
  if (needs.has('Fragment')) imports.push("import { Fragment } from 'react';");
  if (helpers.length) imports.push(`import { ${helpers.sort().join(', ')} } from '${rel(file, 'view/jsx')}';`);
  imports.push(`import type { VM } from '${rel(file, 'view/types')}';`);
  components.push({ name, file, jsx, imports, scope, childNames: [] });
  needs = saved;
}
function rel(from, to) {
  let r = path.relative(path.dirname(from), to);
  if (!r.startsWith('.')) r = './' + r;
  return r;
}
const tree = parse(body);
const rootNodes = tree.filter((n) => typeof n !== 'string');
// root: the .app div and the modal are siblings at top level? collect all top-level nodes into AppView
const rootEl = { tag: '#frag', attrs: {}, children: tree, line: 0 };
needs = new Set();
const appJsx = emitNodes(tree, [], 2);
const appNeeds = needs;

// resolve child component imports by scanning jsx for <Name
const byName = Object.fromEntries(components.map((c) => [c.name, c]));
function childImports(c) {
  return Object.keys(byName).filter((nm) => nm !== c.name && new RegExp('<' + nm + ' ').test(c.jsx)).map((nm) => `import { ${nm} } from '${rel(c.file, byName[nm].file.replace(/\.tsx$/, ''))}';`);
}
const header = '// Ported from the frozen design (Main.dc.html) by design/tools/dc2tsx.js.\n';
for (const c of components) {
  const props = ['v'].concat(c.scope);
  const ptype = '{ ' + props.map((p) => p + (p === 'v' ? ': VM' : ': any')).join('; ') + ' }';
  const code = `${header}${c.imports.concat(childImports(c)).join('\n')}\n\nexport function ${c.name}({ ${props.join(', ')} }: ${ptype}) {\n  return (\n${c.jsx}\n  );\n}\n`;
  const fp = path.join(outDir, c.file);
  fs.mkdirSync(path.dirname(fp), { recursive: true });
  fs.writeFileSync(fp, code);
}
// The root file: all top-level nodes
const appImports = Object.keys(byName).filter((nm) => new RegExp('<' + nm + ' ').test(appJsx)).map((nm) => `import { ${nm} } from './${byName[nm].file.replace(/\.tsx$/, '')}';`);
const ah = [...appNeeds].filter((x) => x !== 'Fragment');
fs.writeFileSync(path.join(outDir, 'Root.tsx'), `${header}${ah.length ? `import { ${ah.sort().join(', ')} } from './view/jsx';\n` : ''}import type { VM } from './view/types';\n${appImports.join('\n')}\n\nexport function Root({ v }: { v: VM }) {\n  return (\n    <>\n${appJsx}\n    </>\n  );\n}\n`);
console.log(components.length, 'components');
warnings.forEach((w) => console.log('warn', w));
