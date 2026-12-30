// Turns the page's own markup into elements one by one, without handing any markup to the browser. Only the tags and attributes listed here are made. Anything else,
// such as a script, an event handler or a link to another place, is left out, and all text goes in as plain text.
var DOM_TAGS = {}, DOM_ATTRS = {}, DOM_VOID = { br: 1, input: 1 };
'b br button canvas div em h2 h3 i input label optgroup option p section select small span textarea svg g path circle rect text title use symbol defs'.split(' ').forEach(function (t) { DOM_TAGS[t] = 1; });
'class id role hidden style title type value for width height viewBox preserveAspectRatio fill stroke opacity d x y cx cy r rx transform tabindex disabled checked selected placeholder maxlength min max step rows readonly spellcheck accept label text-anchor font-size font-family font-weight stroke-width stroke-linecap stroke-linejoin stroke-dasharray'.split(' ').forEach(function (a) { DOM_ATTRS[a] = 1; });
function domText(s) { return s.indexOf('&') < 0 ? s : s.replace(/&#(\d+);/g, function (m, n) { return String.fromCodePoint(Number(n)); }).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&'); }
function domFrom(markup, inSvg) { // inSvg: the elements go inside a drawing
  var out = document.createDocumentFragment(), at = out, svg = inSvg ? 1 : 0, last = 0, m, a, el;
  var tag = /<(\/?)([a-z][a-z0-9]*)((?:\s+[A-Za-z][\w:.-]*(?:="[^"]*")?)*)\s*(\/?)>/g, attr = /([A-Za-z][\w:.-]*)(?:="([^"]*)")?/g;
  var text = function (s) { if (s) at.appendChild(document.createTextNode(domText(s))); };
  markup = String(markup);
  while ((m = tag.exec(markup))) {
    text(markup.slice(last, m.index)); last = tag.lastIndex;
    if (m[1]) { if (at !== out && at.localName === m[2]) { if (m[2] === 'svg') svg--; at = at.parentNode; } continue; }
    if (!DOM_TAGS[m[2]]) continue;
    if (m[2] === 'svg') svg++;
    el = svg ? document.createElementNS('http://www.w3.org/2000/svg', m[2]) : document.createElement(m[2]);
    attr.lastIndex = 0;
    while ((a = attr.exec(m[3]))) {
      var v = domText(a[2] || '');
      if (DOM_ATTRS[a[1]] || /^(data|aria)-[a-z0-9-]+$/.test(a[1]) || (a[1] === 'href' && m[2] === 'use' && v.charAt(0) === '#')) el.setAttribute(a[1], v);
    }
    at.appendChild(el);
    if (m[4] || DOM_VOID[m[2]]) { if (m[2] === 'svg') svg--; } else at = el;
  }
  text(markup.slice(last));
  return out;
}
function fill(el, markup) { el.replaceChildren(domFrom(markup, el.namespaceURI === 'http://www.w3.org/2000/svg')); }
