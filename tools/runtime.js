// Minimal runtime for the design template: {{ path }} bindings, <sc-if>, <sc-for>.
var DCLogic = preact.Component;

function dcGet(scope, p) {
  var parts = p.split('.'), v = scope;
  for (var i = 0; i < parts.length; i++) {
    if (v == null) return undefined;
    v = v[parts[i]];
  }
  return v;
}
var DC_WHOLE = /^\{\{\s*([^}]+?)\s*\}\}$/;
var DC_PART = /\{\{\s*([^}]+?)\s*\}\}/g;
function dcVal(str, scope) {
  var m = DC_WHOLE.exec(str);
  if (m) return dcGet(scope, m[1]);
  if (str.indexOf('{{') < 0) return str;
  return str.replace(DC_PART, function (_, p) { var v = dcGet(scope, p); return v == null || v === false ? '' : String(v); });
}
function dcChildren(list, scope, out) {
  for (var i = 0; i < list.length; i++) {
    var n = list[i];
    if (typeof n === 'string') { var t = dcVal(n, scope); if (t != null && t !== false && t !== '') out.push(String(t)); continue; }
    var tag = n[0], attrs = n[1], kids = n[2];
    if (tag === 'sc-if') {
      if (dcVal(attrs.value, scope)) dcChildren(kids, scope, out);
      continue;
    }
    if (tag === 'sc-for') {
      var arr = dcVal(attrs.list, scope) || [];
      for (var j = 0; j < arr.length; j++) {
        var sub = Object.create(scope);
        sub[attrs.as] = arr[j];
        dcChildren(kids, sub, out);
      }
      continue;
    }
    var props = {};
    for (var k in attrs) {
      if (k.indexOf('hint-') === 0) continue;
      var v = dcVal(attrs[k], scope);
      var name = k;
      if (k === 'onChange') name = 'onInput';
      if (name.slice(0, 2) === 'on' && typeof v !== 'function') continue;
      props[name] = v;
    }
    var c = [];
    dcChildren(kids, scope, c);
    out.push(preact.h.apply(null, [tag, props].concat(c)));
  }
  return out;
}
function dcMount(Comp) {
  Comp.prototype.render = function () {
    var vals = this.renderVals();
    var out = dcChildren(DC_TEMPLATE, vals, []);
    return preact.h(preact.Fragment, null, out);
  };
  dcLoadDemo(function () {
    preact.render(preact.h(Comp, DC_PROPS), document.getElementById('app'));
  });
}

// Standalone-only: start from demomap/<name>.json (default "map", or ?map=<name>)
// in place of the built-in sample data. The file uses the same JSON as Export/Import.
// Edits saved in this browser still take priority, as before.
function dcLoadDemo(done) {
  var name = 'map';
  try { name = new URLSearchParams(location.search).get('map') || 'map'; } catch (e) {}
  name = String(name).replace(/[^A-Za-z0-9_-]/g, '') || 'map';
  var finished = false;
  var finish = function () { if (!finished) { finished = true; done(); } };
  if (typeof fetch !== 'function' || location.protocol === 'file:') { finish(); return; }
  setTimeout(finish, 4000);
  fetch('demomap/' + name + '.json', { cache: 'no-cache' })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (json) {
      if (json && typeof normalize === 'function' && normalize(json)) {
        var text = JSON.stringify(json);
        sampleData = function () { var d = normalize(JSON.parse(text)); d.sample = false; return d; };
        if (typeof LS_KEY === 'string' && name !== 'map') LS_KEY = LS_KEY + ':' + name;
      } else if (json) {
        console.warn('demomap/' + name + '.json is not map data exported from this page; using the built-in sample.');
      }
    })
    .catch(function () {})
    .then(finish);
}
