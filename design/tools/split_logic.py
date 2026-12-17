"""One-time splitter: the design's <script type="text/x-dc"> logic -> TypeScript modules.

It was used once to start frontend/src from the frozen design and is kept as a record.
Usage: python3 split_logic.py <Main.dc.html> <frontend/src>
"""
import re, sys, os

src, out = sys.argv[1], sys.argv[2]
html = open(src, encoding='utf8').read()
m = re.search(r'<script type="text/x-dc" data-dc-script data-props="[^"]*">\n?(.*?)</script>', html, re.S)
lines = m.group(1).split('\n')
# logic.js numbering in the notes below starts at 2 (line 1 was the <script> tag)
L = lambda a, b: lines[a - 2:b - 1]

HELPERS = [
    ('domain/constants.ts', [(2, 6), (28, 59), (69, 81)]),
    ('storage/builtinMaps.ts', [(7, 27)]),
    ('domain/budget.ts', [(60, 68), (82, 136)]),
    ('domain/format.ts', [(137, 146), (176, 210)]),
    ('domain/sop.ts', [(147, 175)]),
    ('domain/sampleData.ts', [(211, 347)]),
    ('domain/normalize.ts', [(348, 464)]),
    ('domain/poCsv.ts', [(465, 533)]),
    ('domain/logos.ts', [(534, 577)]),
    ('map/realistic.ts', [(578, 1314)]),
    ('domain/greens.ts', [(1315, 1349)]),
    ('domain/traffic.ts', [(1350, 1428)]),
    ('domain/roads.ts', [(1429, 1724)]),
    ('domain/geometry.ts', [(1725, 1764)]),
]
MIXINS = [
    ('store/actions/mapView.ts', 'MapViewActions', [(1864, 1977)]),
    ('store/actions/logos.ts', 'LogoActions', [(1978, 2055)]),
    ('store/actions/camera.ts', 'CameraActions', [(2067, 2170)]),
    ('store/actions/data.ts', 'DataActions', [(2171, 2234)]),
    ('store/actions/selection.ts', 'SelectionActions', [(2235, 2476)]),
    ('store/actions/layoutEdit.ts', 'LayoutEditActions', [(2477, 2665)]),
    ('store/actions/sop.ts', 'SopActions', [(2666, 2744)]),
    ('store/actions/maps.ts', 'MapActions', [(2745, 2794)]),
    ('store/actions/traffic.ts', 'TrafficActions', [(2795, 3022)]),
    ('store/actions/pointer.ts', 'PointerActions', [(3023, 3189)]),
    ('store/actions/budget.ts', 'BudgetActions', [(3190, 3465)]),
    ('store/viewModel.ts', 'ViewModel', [(3466, 4510)]),
]
CORE = [(1765, 1863), (2056, 2066)]

def body(ranges):
    out = []
    for a, b in ranges:
        out += L(a, b)
    return out

exports = {}
mod_text = {}
for f, rs in HELPERS:
    txt = body(rs)
    names = []
    new = []
    for ln in txt:
        mm = re.match(r'^(function|var|const|let|class) ([A-Za-z_$][\w$]*)', ln)
        if mm:
            names.append(mm.group(2))
            ln = 'export ' + ln
        new.append(ln)
    exports[f] = names
    mod_text[f] = new

def rel(a, b):
    r = os.path.relpath(b, os.path.dirname(a))
    if not r.startswith('.'):
        r = './' + r
    return r[:-3] if r.endswith('.ts') or r.endswith('.tsx') else r

def strip_strings(code):
    code = re.sub(r"//[^\n]*", '', code)
    return re.sub(r"'(?:[^'\\\n]|\\.)*'|\"(?:[^\"\\\n]|\\.)*\"", "''", code)

def imports_for(f, text):
    code = strip_strings('\n'.join(text))
    out = []
    for g, names in exports.items():
        if g == f:
            continue
        used = [n for n in names if re.search(r'(?<![.\w$])' + re.escape(n) + r'\b', code)]
        if used:
            out.append('import { %s } from \'%s\';' % (', '.join(sorted(used)), rel(f, g)))
    return out

HEAD = '// @ts-nocheck\n// Ported from the frozen design (Main.dc.html) by design/tools/split_logic.py.\n// Typing this file is follow-up work; new code around it is strictly typed.\n'
for f, rs in HELPERS:
    text = mod_text[f]
    imp = imports_for(f, text)
    path = os.path.join(out, f)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    open(path, 'w', encoding='utf8').write(HEAD + '\n'.join(imp) + ('\n\n' if imp else '\n') + '\n'.join(text).rstrip() + '\n')

for f, cls, rs in MIXINS:
    text = body(rs)
    imp = imports_for(f, text)
    path = os.path.join(out, f)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    code = HEAD + '\n'.join(imp) + '\n\n' + 'export class %s {\n' % cls + '\n'.join(text).rstrip() + '\n}\n'
    open(path, 'w', encoding='utf8').write(code)

core = body(CORE)
imp = imports_for('store/Controller.tsx', core)
mix = '\n'.join("import { %s } from '%s';" % (c, rel('store/Controller.tsx', f)) for f, c, _ in MIXINS)
open(os.path.join(out, 'store/controller.core.txt'), 'w').write('\n'.join(imp) + '\n' + mix + '\n\n' + '\n'.join(core) + '\n')
print('ok')
