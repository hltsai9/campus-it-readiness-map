// One plain set of line icons, and the labels that show when the pointer, the keyboard or a held finger is on one.
var ICONS = {
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16.2 16.2l4.3 4.3', bell: 'M6 16v-5.5a6 6 0 0 1 12 0V16l1.5 2h-15zM10 21h4', grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  map: 'M9 4L3.5 6.5v13L9 17l6 3 5.5-2.5v-13L15 7zM9 4v13M15 7v13', sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4', moon: 'M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z',
  prev: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', pause: 'M8.5 5v14M15.5 5v14', play: 'M8 5l11 7-11 7z', sliders: 'M4 7h7M15 7h5M13 5v4M4 17h3M11 17h9M9 15v4', lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3',
  full: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5', small: 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5', copy: 'M9 9h11v11H9zM5 15H4V4h11v1', check: 'M5 12.5l4.5 4.5L19 7.5',
  door: 'M6 21V3.5h11V21M3.5 21h17M13.6 12h.01', rack: 'M5 3.5h14v17H5zM5 9.2h14M5 14.8h14M8 6.4h.01M8 12h.01M8 17.7h.01', network: 'M9.5 3.5h5v5h-5zM3.5 15.5h5v5h-5zM15.5 15.5h5v5h-5zM12 8.5V12M6 15.5V12h12v3.5', bolt: 'M13 2.5L5 13.5h6l-1 8 8-11h-6z', cold: 'M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9',
  hash: 'M9.5 4l-2 16M16.5 4l-2 16M4.5 9h16M3.5 15h16',
  camera: 'M3.5 7.5h12v9h-12zM15.5 11l5-3v8l-5-3', camoff: 'M3.5 7.5h12v9h-12zM15.5 11l5-3v8l-5-3M3.5 3.5l17 17', walk: 'M13 3a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM12.5 8.5l-1.4 6 3 2.5 1 4.5M11.1 14.5L8 21M12.5 8.5l-4 2V13M12.5 8.5l2 3 3 1',
  person: 'M12 4a3.7 3.7 0 1 0 0 7.4A3.7 3.7 0 0 0 12 4zM5 20.5c0-4 3-6.3 7-6.3s7 2.3 7 6.3', people: 'M9 5a3.4 3.4 0 1 0 0 6.8A3.4 3.4 0 0 0 9 5zM3 19.5c0-3.6 2.6-5.6 6-5.6s6 2 6 5.6M15.5 5.3a3.3 3.3 0 0 1 0 6.3M17.5 14.4c2.2.7 3.5 2.5 3.5 5.1', left: 'M14 4H5.5v16H14M10.5 12h10M17 8.5l3.5 3.5-3.5 3.5', went: 'M10 4h8.5v16H10M3.5 12h10M10 8.5l3.5 3.5-3.5 3.5', no: 'M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM6 6l12 12',
  wrench: 'M20 6.5l-3 3-2.5-2.5 3-3a5 5 0 0 0-6.3 6.3L4 17.5 6.5 20l7.2-7.2A5 5 0 0 0 20 6.5z', critical: 'M8.3 3.5h7.4l4.8 4.8v7.4l-4.8 4.8H8.3l-4.8-4.8V8.3zM12 7.8v5M12 16.2h.01', major: 'M12 4l9 16H3zM12 10v4.5M12 17.2h.01', minor: 'M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM12 11v5M12 8h.01',
  past: 'M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM12 7.5V12l3 2', live: 'M5 5l9 7-9 7zM18.5 5v14', sensor: 'M12 12h.01M8.5 15.5a5 5 0 0 1 0-7M15.5 8.5a5 5 0 0 1 0 7M5.7 18.3a9 9 0 0 1 0-12.6M18.3 5.7a9 9 0 0 1 0 12.6', test: 'M9.5 3.5h5M10.5 3.5v6L5 20h14l-5.5-10.5v-6', list: 'M8 6.5h12M8 12h12M8 17.5h12M4 6.5h.01M4 12h.01M4 17.5h.01', send: 'M4 12h14M12.5 6l6 6-6 6', dot: 'M12 10.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z'
};
function ic(n) { return '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="' + (ICONS[n] || ICONS.dot) + '"/></svg>'; }
// Gives a button its icon and its name. The name is what a screen reader says and what the label shows.
function iconOn(el, n, name) { if (el.dataset.now !== n) { fill(el, ic(n)); el.dataset.now = n; } if (name) { el.setAttribute('aria-label', name); el.dataset.tip = name; } }
document.querySelectorAll('[data-i]').forEach(function (e) { iconOn(e, e.dataset.i, e.getAttribute('aria-label')); });
(function () {
  var tip = document.createElement('div'), at = null, wait = 0, held = 0, SEL = '[data-tip],.rail button,.backbtn'; tip.id = 'tip'; tip.hidden = true; tip.setAttribute('aria-hidden', 'true'); document.body.append(tip);
  var hide = function () { clearTimeout(wait); at = null; tip.hidden = true; };
  var show = function (e) {
    var t = e.dataset.tip || e.textContent.trim(); if (!t || !e.isConnected) return hide(); at = e; tip.textContent = t; tip.hidden = false;
    var r = e.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight, y = r.bottom + 7, x = r.left + r.width / 2 - w / 2; if (e.closest('.rail')) { x = r.right + 8; y = r.top + r.height / 2 - h / 2; } else if (y + h > innerHeight - 4) y = r.top - h - 7;
    tip.style.left = Math.round(Math.max(6, Math.min(x, innerWidth - w - 6))) + 'px'; tip.style.top = Math.round(Math.max(4, y)) + 'px';
  };
  var of = function (e) { return e.target && e.target.closest ? e.target.closest(SEL) : null; };
  document.addEventListener('pointerover', function (e) { if (e.pointerType === 'touch') return; var b = of(e); if (b === at) return; hide(); if (b) { at = b; wait = setTimeout(show, 180, b); } });
  document.addEventListener('focusin', function (e) { var b = of(e), k = true; try { k = e.target.matches(':focus-visible'); } catch (x) { k = true; } if (b && k) show(b); else hide(); });
  document.addEventListener('focusout', hide);
  // On a touch screen: hold an icon to read its label. Letting go then does nothing else.
  document.addEventListener('pointerdown', function (e) { var b = of(e); held = 0; if (e.pointerType !== 'touch') return hide(); if (b) wait = setTimeout(function () { held = 1; show(b); }, 450); });
  ['pointerup', 'pointercancel'].forEach(function (n) { document.addEventListener(n, function (e) { if (e.pointerType !== 'touch') return; clearTimeout(wait); if (held) setTimeout(hide, 1600); }); });
  document.addEventListener('click', function (e) { if (held) { held = 0; if (of(e)) { e.preventDefault(); e.stopPropagation(); } } else { var b = of(e); if (b && b.hasAttribute('data-read')) show(b); else if (at) hide(); } }, true);
  document.addEventListener('contextmenu', function (e) { if (held && of(e)) e.preventDefault(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') hide(); }); addEventListener('scroll', hide, true);
  self.showTip = show; self.hideTip = hide;
})();
